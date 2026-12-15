const crypto = require("crypto");
const cloud = require("wx-server-sdk");

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const command = db.command;
const RECORD_COLLECTION = process.env.LOG_COLLECTION || "generation_records";
const SESSION_COLLECTION = process.env.UPLOAD_SESSION_COLLECTION || "generation_upload_sessions";
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 30;

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext && wxContext.OPENID ? wxContext.OPENID : "";

  if (!openid) {
    return failure("UNAUTHORIZED", "无法确认当前用户，请重新进入小程序");
  }

  const userId = hashOpenid(openid);
  const action = event && event.action === "delete" ? "delete" : "list";

  try {
    if (action === "delete") {
      return await deleteRecord(event || {}, userId);
    }

    return await listRecords(event || {}, userId);
  } catch (error) {
    if (error.code === "RECORD_NOT_FOUND" || error.code === "INVALID_RECORD_ID") {
      return failure(error.code, error.message);
    }

    return failure("RECORD_ACTION_FAILED", action === "delete"
      ? "删除失败，请稍后重试"
      : "记录加载失败，请稍后重试");
  }
};

async function listRecords(event, userId) {
  const limit = Math.min(Math.max(Number(event.limit) || DEFAULT_PAGE_SIZE, 1), MAX_PAGE_SIZE);
  const response = await db.collection(RECORD_COLLECTION)
    .where({ userId })
    .orderBy("createdAt", "desc")
    .limit(limit)
    .get();
  const rows = response && Array.isArray(response.data) ? response.data : [];

  return {
    ok: true,
    data: rows.map(normalizeRecordForClient)
  };
}

async function deleteRecord(event, userId) {
  const recordId = cleanText(event.recordId, 80);

  if (!/^[a-zA-Z0-9_-]{8,80}$/.test(recordId)) {
    const error = new Error("记录编号无效");
    error.code = "INVALID_RECORD_ID";
    throw error;
  }

  const collection = db.collection(RECORD_COLLECTION);
  let response;

  try {
    response = await collection.doc(recordId).get();
  } catch (error) {
    const notFound = new Error("这条记录不存在或已经删除");
    notFound.code = "RECORD_NOT_FOUND";
    throw notFound;
  }

  const record = response && response.data ? response.data : null;

  if (!record || record.userId !== userId) {
    const error = new Error("这条记录不存在或已经删除");
    error.code = "RECORD_NOT_FOUND";
    throw error;
  }

  await collection.doc(recordId).remove();

  const sessionIds = normalizeSessionIds(record.sessionIds);
  const cleanupResults = await Promise.allSettled(sessionIds.map((sessionId) => {
    return cleanupUnusedSession(sessionId, userId);
  }));
  const cleanupPending = cleanupResults.some((item) => item.status === "rejected");

  return {
    ok: true,
    deleted: true,
    cleanupPending,
    message: cleanupPending ? "记录已删除，图片将在后台继续清理" : "记录已删除"
  };
}

async function cleanupUnusedSession(sessionId, userId) {
  const remaining = await db.collection(RECORD_COLLECTION).where({
    userId,
    sessionIds: command.all([sessionId])
  }).limit(1).get();

  if (remaining && Array.isArray(remaining.data) && remaining.data.length) {
    return;
  }

  const sessionCollection = db.collection(SESSION_COLLECTION);
  let sessionResponse;

  try {
    sessionResponse = await sessionCollection.doc(sessionId).get();
  } catch (error) {
    return;
  }

  const session = sessionResponse && sessionResponse.data ? sessionResponse.data : null;

  if (!session || session.ownerId !== userId) {
    return;
  }

  const fileIDs = Array.isArray(session.fileIDs) ? Array.from(new Set(session.fileIDs.filter(Boolean))) : [];

  try {
    if (fileIDs.length) {
      const deleted = await cloud.deleteFile({ fileList: fileIDs });
      const failed = (deleted.fileList || []).some((item) => Number(item.status) !== 0);

      if (failed) {
        throw new Error("部分图片删除失败");
      }
    }

    await sessionCollection.doc(sessionId).remove();
  } catch (error) {
    await sessionCollection.doc(sessionId).update({
      data: {
        status: "cleanup-pending",
        expiresAt: new Date(),
        updatedAt: db.serverDate()
      }
    });
    throw error;
  }
}

function normalizeRecordForClient(record) {
  const input = record && record.input ? record.input : {};
  const output = record && record.output ? record.output : {};

  return {
    id: cleanText(record && record._id, 80),
    platform: cleanText(input.platform, 30) || "rednote",
    createdAt: toTimestamp(record && record.createdAt),
    expiresAt: toTimestamp(record && record.expiresAt),
    revision: normalizeRevisionForClient(record && record.revision),
    input: {
      platform: cleanText(input.platform, 30) || "rednote",
      topic: cleanText(input.topic, 120),
      audience: cleanText(input.audience, 80),
      sellingPoints: cleanText(input.sellingPoints, 600),
      keywords: cleanText(input.keywords, 120),
      tone: cleanText(input.tone, 30),
      scene: cleanText(input.scene, 30),
      length: cleanText(input.length, 20),
      videoDuration: ["15秒", "30秒", "60秒"].includes(input.videoDuration) ? input.videoDuration : "30秒",
      contentGoal: ["记录生活", "吸引评论", "介绍产品", "分享方法"].includes(input.contentGoal) ? input.contentGoal : "记录生活",
      extras: cleanText(input.extras, 400)
    },
    imageBrief: cleanText(record && record.imageBrief, 600),
    images: normalizeImages(record && record.imageFiles),
    output: {
      title: cleanText(output.title, 100),
      alternatives: cleanArray(output.alternatives, 5, 100),
      hook: cleanText(output.hook, 260),
      body: cleanText(output.body, 2200),
      hashtags: cleanArray(output.hashtags, 12, 30),
      publishTips: cleanArray(output.publishTips, 6, 120)
    }
  };
}

function normalizeRevisionForClient(revision) {
  if (!revision || !revision.source || !revision.instruction) return null;
  const source = revision.source;
  return {
    instruction: cleanText(revision.instruction, 400),
    source: {
      title: cleanText(source.title, 80),
      alternatives: cleanArray(source.alternatives, 3, 80),
      hook: cleanText(source.hook, 220),
      body: cleanText(source.body, 1800),
      hashtags: cleanArray(source.hashtags, 10, 24),
      publishTips: cleanArray(source.publishTips, 4, 80)
    }
  };
}

function normalizeImages(images) {
  const source = Array.isArray(images) ? images : [];

  return source.slice(0, 9).map((image) => ({
    fileID: cleanText(image && image.fileID, 400),
    mimeType: cleanText(image && image.mimeType, 40) || "image/jpeg"
  })).filter((image) => image.fileID);
}

function normalizeSessionIds(value) {
  const source = Array.isArray(value) ? value : [];

  return Array.from(new Set(source.map((item) => cleanText(item, 40)).filter((item) => {
    return /^[a-f0-9]{32}$/.test(item);
  })));
}

function cleanArray(value, maxItems, maxLength) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((item) => cleanText(item, maxLength)).filter(Boolean).slice(0, maxItems);
}

function toTimestamp(value) {
  const timestamp = value ? new Date(value).getTime() : 0;
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function hashOpenid(openid) {
  return crypto.createHash("sha256").update(String(openid)).digest("hex").slice(0, 24);
}

function cleanText(value, maxLength) {
  return String(value || "").replace(/\r\n/g, "\n").trim().slice(0, maxLength);
}

function failure(code, message) {
  return { ok: false, code, message };
}

if (process.env.NODE_ENV === "test") {
  exports.__test = {
    hashOpenid,
    normalizeRecordForClient,
    normalizeSessionIds
  };
}
