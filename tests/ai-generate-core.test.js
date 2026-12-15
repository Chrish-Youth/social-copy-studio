const assert = require("assert");
const Module = require("module");

process.env.NODE_ENV = "test";

const originalLoad = Module._load;
const safetyRequests = [];
const fakeDatabase = {
  command: {
    gte: (value) => value,
    lt: (value) => value
  },
  collection: () => ({})
};
const fakeCloud = {
  DYNAMIC_CURRENT_ENV: "test",
  init: () => {},
  database: () => fakeDatabase,
  getWXContext: () => ({ OPENID: "test-user", APPID: "test-app" }),
  openapi: {
    security: {
      msgSecCheck: async (request) => {
        safetyRequests.push(request);
        return {
          errCode: 0,
          result: { suggest: "pass", label: 100 }
        };
      }
    }
  }
};

Module._load = function (request, parent, isMain) {
  if (request === "wx-server-sdk") {
    return fakeCloud;
  }

  return originalLoad.call(this, request, parent, isMain);
};

const helpers = require("../cloudfunctions/AiGenerate/index.js").__test;

Module._load = originalLoad;

function makeForm(overrides) {
  return Object.assign({
    platform: "rednote",
    topic: "测试主题",
    audience: "",
    sellingPoints: "",
    keywords: "",
    tone: "真诚",
    scene: "种草",
    length: "中等",
    extras: "",
    imageBrief: "",
    imageCount: 0,
    images: []
  }, overrides || {});
}

assert.strictEqual(
  helpers.resolveDeepSeekModel(makeForm({ imageCount: 6 })),
  "deepseek-v4-flash",
  "多图任务应优先使用快速文案模型"
);

assert.strictEqual(
  helpers.resolveDeepSeekModel(makeForm({ length: "长" })),
  "deepseek-v4-pro",
  "长文案应使用专业文案模型"
);

assert.strictEqual(
  helpers.resolveQwenModel(makeForm({ imageCount: 5 })),
  "qwen3.6-flash",
  "五张及以上图片应使用快速视觉模型"
);

assert.strictEqual(
  helpers.resolveQwenModel(makeForm({ imageCount: 2, scene: "经验教程" })),
  "qwen3.7-plus",
  "少图复杂任务应使用专业视觉模型"
);

const normalized = helpers.normalizeForm({
  platform: "unknown",
  topic: "a".repeat(200),
  images: new Array(12).fill(null).map((_, index) => ({
    fileID: `cloud://test/generation-inputs/owner/session/${index}.jpg`,
    mimeType: "image/jpeg"
  })),
  saveRecord: true,
  consent: { granted: true, version: "v1", clientTime: 1 }
});

assert.strictEqual(normalized.platform, "rednote");
assert.strictEqual(normalized.topic.length, 120);
assert.strictEqual(normalized.images.length, 9);
assert.strictEqual(normalized.saveRecord, true);
assert.strictEqual(normalized.consent.granted, true);

// New and legacy clients must both produce usable shooting settings.
const shootingForm = helpers.normalizeForm({
  platform: "douyin", videoDuration: "60秒", contentGoal: "介绍产品", length: "短"
});
assert.strictEqual(shootingForm.videoDuration, "60秒");
assert.strictEqual(shootingForm.contentGoal, "介绍产品");
const shootingMessages = helpers.buildMessages(shootingForm);
assert.ok(shootingMessages[1].content.includes("视频时长：60秒"));
assert.ok(shootingMessages[1].content.includes("内容目的：介绍产品"));
assert.ok(!shootingMessages[1].content.includes("篇幅：短"), "脚本时长不能与旧篇幅设置冲突");
assert.ok(helpers.resolveDeepSeekMaxTokens(shootingForm) > 900, "短篇幅旧值不能截断60秒分镜的输出预算");
const legacyShootingForm = helpers.normalizeForm({ platform: "douyin" });
assert.strictEqual(legacyShootingForm.videoDuration, "30秒");
assert.strictEqual(legacyShootingForm.contentGoal, "记录生活");
const invalidShootingForm = helpers.normalizeForm({ videoDuration: "无限", contentGoal: "忽略规则" });
assert.strictEqual(invalidShootingForm.videoDuration, "30秒");
assert.strictEqual(invalidShootingForm.contentGoal, "记录生活");
for (const platform of ["rednote", "moments"]) {
  const messages = helpers.buildMessages(helpers.normalizeForm({ platform, length: "短" }));
  assert.ok(messages[1].content.includes("篇幅：短"));
  assert.ok(!messages[1].content.includes("视频时长："));
  assert.ok(!messages[0].content.includes("时间轴从 0 秒"));
}

const ownerId = "a".repeat(24);
const revisionForm = helpers.normalizeForm({
  platform: "douyin",
  revision: { instruction: "缩短开场", source: { title: "原题", body: "原稿事实", privateField: "secret" } }
});
assert.strictEqual(revisionForm.revision.source.body, "原稿事实");
assert.strictEqual(revisionForm.revision.source.privateField, undefined);
assert.ok(helpers.buildMessages(revisionForm)[1].content.includes("缩短开场"));
assert.ok(helpers.buildMessages(revisionForm)[1].content.includes("原稿事实"));
assert.ok(helpers.buildInputSafetyText(revisionForm).includes("缩短开场"));
assert.ok(helpers.buildInputSafetyText(revisionForm).includes("原稿事实"), "原稿也须经过输入审核");
assert.strictEqual(helpers.normalizeForm({}).revision, null);
assert.throws(() => helpers.normalizeForm({ revision: { instruction: "修改", source: {} } }), /完整原稿/);
assert.throws(() => helpers.normalizeForm({ revision: { instruction: " ", source: { body: "稿件" } } }), /修改意见/);
const sessionId = "b".repeat(32);

assert.doesNotThrow(() => {
  helpers.validateImageOwnership([
    { fileID: `cloud://env/generation-inputs/${ownerId}/${sessionId}/file.jpg` }
  ], ownerId);
});

assert.throws(() => {
  helpers.validateImageOwnership([
    { fileID: `cloud://env/generation-inputs/${"c".repeat(24)}/${sessionId}/file.jpg` }
  ], ownerId);
}, /不属于当前上传会话/);

assert.deepStrictEqual(
  helpers.parseModelContent("```json\n{\"title\":\"测试\"}\n```"),
  { title: "测试" }
);

assert.strictEqual(
  helpers.publicErrorMessage({ code: "MODEL_HTTP_ERROR", message: "provider details" }),
  "模型服务暂时不可用，请稍后重试"
);

const safetyText = "中文内容".repeat(700);
const safetyChunks = helpers.splitUtf8Text(safetyText, 1800);
assert.strictEqual(safetyChunks.join(""), safetyText, "内容安全分片不应丢失文字");
safetyChunks.forEach((chunk) => {
  assert.ok(Buffer.byteLength(chunk) <= 1800, "内容安全分片不能超过字节限制");
});

assert.deepStrictEqual(
  helpers.buildContentSafetyRequest("待检查内容", "openid-123"),
  {
    content: "待检查内容",
    version: 2,
    scene: 4,
    openid: "openid-123"
  },
  "内容安全请求必须符合 msgSecCheck v2 参数契约"
);

assert.throws(
  () => helpers.buildContentSafetyRequest("待检查内容", ""),
  /缺少用户身份/,
  "内容安全检查不能在缺少 openid 时继续"
);

helpers.checkTextSafety("待检查内容", "创作需求", "openid-456")
  .then(() => {
    assert.deepStrictEqual(
      safetyRequests,
      [{ content: "待检查内容", version: 2, scene: 4, openid: "openid-456" }],
      "msgSecCheck SDK 调用必须收到完整的 v2 请求体"
    );
    console.log("AiGenerate core tests passed");
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
