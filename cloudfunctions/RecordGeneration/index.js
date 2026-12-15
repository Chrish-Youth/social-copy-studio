const cloud = require("wx-server-sdk");

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const LOG_COLLECTION = process.env.LOG_COLLECTION || "generation_records";
const CONTENT_LOG_ENABLED = process.env.CONTENT_LOG_ENABLED !== "false";
const DIRECT_RECORD_WRITES_ENABLED = process.env.DIRECT_RECORD_WRITES_ENABLED === "true";
const RECORD_RETENTION_DAYS = Math.max(Number(process.env.RECORD_RETENTION_DAYS) || 30, 1);

exports.main = async (event) => {
  if (!DIRECT_RECORD_WRITES_ENABLED) {
    return {
      ok: false,
      code: "DIRECT_WRITE_DISABLED",
      message: "直接保存入口已关闭，请通过 AiGenerate 生成并保存"
    };
  }

  if (!CONTENT_LOG_ENABLED) {
    return {
      ok: false,
      code: "LOG_DISABLED",
      message: "后台记录保存已关闭"
    };
  }

  try {
    const wxContext = cloud.getWXContext();
    const record = normalizeRecord(event || {});
    const requestId = createRequestId(wxContext && wxContext.OPENID);

    if (!record.consent.granted) {
      return {
        ok: false,
        code: "CONSENT_REQUIRED",
        message: "未获得用户保存授权"
      };
    }

    await db.collection(LOG_COLLECTION).add({
      data: {
        openid: wxContext && wxContext.OPENID ? wxContext.OPENID : "",
        appid: wxContext && wxContext.APPID ? wxContext.APPID : "",
        requestId,
        input: record.input,
        imageCount: record.imageFiles.length,
        imageBrief: record.imageBrief,
        imageFiles: record.imageFiles,
        output: record.output,
        modelRoute: record.modelRoute,
        consent: record.consent,
        createdAt: db.serverDate(),
        expiresAt: new Date(Date.now() + RECORD_RETENTION_DAYS * 24 * 60 * 60 * 1000)
      }
    });

    return {
      ok: true,
      requestId
    };
  } catch (error) {
    return {
      ok: false,
      code: error.code || "SAVE_FAILED",
      message: error.message || "后台记录保存失败"
    };
  }
};

function normalizeRecord(source) {
  return {
    input: normalizeInput(source.form || {}),
    imageBrief: cleanText(source.imageBrief, 600),
    imageFiles: normalizeImageFiles(source.imageFiles),
    output: normalizeOutput(source.output || {}),
    modelRoute: normalizeModelRoute(source.modelRoute || {}),
    consent: normalizeConsent(source.consent || {})
  };
}

function normalizeInput(form) {
  return {
    platform: cleanText(form.platform, 30),
    topic: cleanText(form.topic, 120),
    audience: cleanText(form.audience, 80),
    sellingPoints: cleanText(form.sellingPoints, 600),
    keywords: cleanText(form.keywords, 120),
    tone: cleanText(form.tone, 30),
    scene: cleanText(form.scene, 30),
    length: cleanText(form.length, 20),
    videoDuration: ["15秒", "30秒", "60秒"].includes(form.videoDuration) ? form.videoDuration : "30秒",
    contentGoal: ["记录生活", "吸引评论", "介绍产品", "分享方法"].includes(form.contentGoal) ? form.contentGoal : "记录生活",
    extras: cleanText(form.extras, 400)
  };
}

function normalizeOutput(output) {
  return {
    title: cleanText(output.title, 100),
    alternatives: cleanArray(output.alternatives, 5, 100),
    hook: cleanText(output.hook, 260),
    body: cleanText(output.body, 2200),
    hashtags: cleanArray(output.hashtags, 12, 30),
    publishTips: cleanArray(output.publishTips, 6, 120)
  };
}

function normalizeImageFiles(files) {
  const source = Array.isArray(files) ? files : [];
  const output = [];
  let i;
  let item;

  for (i = 0; i < source.length && output.length < 9; i += 1) {
    item = source[i] || {};

    if (item.fileID) {
      output.push({
        fileID: cleanText(item.fileID, 300),
        mimeType: cleanText(item.mimeType, 40),
        index: Number(item.index) || output.length + 1
      });
    }
  }

  return output;
}

function normalizeModelRoute(route) {
  return {
    deepseek: cleanText(route.deepseek, 80),
    deepseekMode: cleanText(route.deepseekMode, 40),
    qwen: cleanText(route.qwen, 80),
    qwenMode: cleanText(route.qwenMode, 40)
  };
}

function normalizeConsent(consent) {
  return {
    granted: consent.granted === true,
    version: cleanText(consent.version, 30),
    clientTime: Number(consent.clientTime) || 0
  };
}

function createRequestId(openid) {
  const prefix = cleanCloudPathPart(openid || "anonymous");
  const random = Math.random().toString(36).slice(2, 8);

  return `${prefix}-${Date.now()}-${random}`;
}

function cleanCloudPathPart(value) {
  return String(value || "")
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 48) || "anonymous";
}

function cleanArray(value, maxItems, maxLength) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => cleanText(item, maxLength))
    .filter(Boolean)
    .slice(0, maxItems);
}

function cleanText(value, maxLength) {
  return String(value || "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, maxLength);
}
