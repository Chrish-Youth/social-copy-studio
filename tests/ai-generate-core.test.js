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

const ownerId = "a".repeat(24);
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
