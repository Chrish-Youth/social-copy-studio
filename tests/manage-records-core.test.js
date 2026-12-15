const assert = require("assert");
const Module = require("module");

process.env.NODE_ENV = "test";

const originalLoad = Module._load;
const fakeCloud = {
  DYNAMIC_CURRENT_ENV: "test",
  init: () => {},
  database: () => ({
    command: {
      all: (value) => value
    }
  }),
  getWXContext: () => ({ OPENID: "test-user" })
};

Module._load = function (request, parent, isMain) {
  if (request === "wx-server-sdk") {
    return fakeCloud;
  }

  return originalLoad.call(this, request, parent, isMain);
};

const helpers = require("../cloudfunctions/ManageGenerationRecords/index.js").__test;
Module._load = originalLoad;

assert.strictEqual(helpers.hashOpenid("same-user"), helpers.hashOpenid("same-user"));
assert.notStrictEqual(helpers.hashOpenid("same-user"), helpers.hashOpenid("other-user"));
assert.strictEqual(helpers.hashOpenid("same-user").length, 24);

const sessionId = "a".repeat(32);
assert.deepStrictEqual(
  helpers.normalizeSessionIds([sessionId, sessionId, "invalid"]),
  [sessionId]
);

const record = helpers.normalizeRecordForClient({
  _id: "record-12345678",
  userId: "private-user-id",
  input: { platform: "moments", topic: "测试主题" },
  output: { title: "测试标题", body: "正文", hashtags: ["生活"] },
  imageFiles: [{ fileID: "cloud://test/image.jpg", mimeType: "image/jpeg" }],
  createdAt: new Date("2026-07-31T10:00:00Z")
});

assert.strictEqual(record.id, "record-12345678");
assert.strictEqual(record.platform, "moments");
assert.strictEqual(record.output.title, "测试标题");
assert.strictEqual(record.images.length, 1);
assert.strictEqual(Object.prototype.hasOwnProperty.call(record, "userId"), false);

const shootingRecord = helpers.normalizeRecordForClient({
  input: { platform: "douyin", videoDuration: "60秒", contentGoal: "介绍产品" }
});
assert.strictEqual(shootingRecord.input.videoDuration, "60秒");
assert.strictEqual(shootingRecord.input.contentGoal, "介绍产品");
const legacyRecord = helpers.normalizeRecordForClient({ input: { platform: "douyin" } });
assert.strictEqual(legacyRecord.input.videoDuration, "30秒");
assert.strictEqual(legacyRecord.input.contentGoal, "记录生活");

const revisionRecord = helpers.normalizeRecordForClient({
  input: { platform: "douyin" },
  output: { body: "修改后" },
  revision: { instruction: "缩短", source: { body: "修改前", privateField: "private" } }
});
assert.strictEqual(revisionRecord.revision.instruction, "缩短");
assert.strictEqual(revisionRecord.revision.source.body, "修改前");
assert.strictEqual(revisionRecord.revision.source.privateField, undefined);
assert.strictEqual(record.revision, null, "旧记录无修改信息时仍可打开");
console.log("ManageGenerationRecords core tests passed");
