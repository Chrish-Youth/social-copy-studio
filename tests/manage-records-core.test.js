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

console.log("ManageGenerationRecords core tests passed");
