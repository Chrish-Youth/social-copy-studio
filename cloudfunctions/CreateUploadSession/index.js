const crypto = require("crypto");
const cloud = require("wx-server-sdk");

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const SESSION_COLLECTION = process.env.UPLOAD_SESSION_COLLECTION || "generation_upload_sessions";
const SESSION_TTL_HOURS = Math.min(Math.max(Number(process.env.UPLOAD_SESSION_TTL_HOURS) || 6, 1), 24);

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext && wxContext.OPENID ? wxContext.OPENID : "";

  if (!openid) {
    return {
      ok: false,
      code: "UNAUTHORIZED",
      message: "无法确认当前用户，请重新进入小程序"
    };
  }

  try {
    const action = event && event.action === "register" ? "register" : "create";
    const ownerId = hashOpenid(openid);

    if (action === "register") {
      return await registerFiles(event || {}, ownerId);
    }

    return await createSession(ownerId);
  } catch (error) {
    return {
      ok: false,
      code: error.code || "UPLOAD_SESSION_FAILED",
      message: publicErrorMessage(error)
    };
  }
};

async function createSession(ownerId) {
  const sessionId = crypto.randomBytes(16).toString("hex");
  const uploadPrefix = `generation-inputs/${ownerId}/${sessionId}`;

  await db.collection(SESSION_COLLECTION).doc(sessionId).set({
    data: {
      ownerId,
      uploadPrefix,
      fileIDs: [],
      status: "active",
      createdAt: db.serverDate(),
      updatedAt: db.serverDate(),
      expiresAt: new Date(Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000)
    }
  });

  return {
    ok: true,
    sessionId,
    uploadPrefix,
    expiresAt: Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000
  };
}

async function registerFiles(event, ownerId) {
  const sessionId = cleanText(event.sessionId, 40);

  if (!/^[a-f0-9]{32}$/.test(sessionId)) {
    const error = new Error("上传会话无效，请重新选择图片");
    error.code = "INVALID_UPLOAD_SESSION";
    throw error;
  }

  const response = await db.collection(SESSION_COLLECTION).doc(sessionId).get();
  const session = response && response.data ? response.data : null;

  const expiresAt = session && session.expiresAt ? new Date(session.expiresAt).getTime() : 0;

  if (
    !session
    || session.ownerId !== ownerId
    || session.status !== "active"
    || !expiresAt
    || expiresAt <= Date.now()
  ) {
    const error = new Error("上传会话已失效，请重新选择图片");
    error.code = "UPLOAD_SESSION_EXPIRED";
    throw error;
  }

  const fileIDs = normalizeFileIDs(event.fileIDs, session.uploadPrefix);

  await db.collection(SESSION_COLLECTION).doc(sessionId).update({
    data: {
      fileIDs,
      updatedAt: db.serverDate()
    }
  });

  return {
    ok: true,
    registered: fileIDs.length
  };
}

function normalizeFileIDs(value, uploadPrefix) {
  const source = Array.isArray(value) ? value : [];
  const filtered = source.map((item) => cleanText(item, 400)).filter((fileID) => {
    return fileID.indexOf(`/${uploadPrefix}/`) > -1;
  });

  return Array.from(new Set(filtered)).slice(0, 9);
}

function hashOpenid(openid) {
  return crypto.createHash("sha256").update(String(openid)).digest("hex").slice(0, 24);
}

function cleanText(value, maxLength) {
  return String(value || "").trim().slice(0, maxLength);
}

function publicErrorMessage(error) {
  if (error && /^UPLOAD_|^INVALID_|^UNAUTHORIZED/.test(error.code || "")) {
    return error.message;
  }

  return "上传会话创建失败，请稍后重试";
}
