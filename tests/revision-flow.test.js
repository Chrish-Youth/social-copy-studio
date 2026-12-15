const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

let page;
let request;
let copied;
const context = {
  Page: (definition) => { page = definition; },
  wx: {
    cloud: { callFunction: (value) => { request = value; } },
    showToast: () => {},
    setClipboardData: (value) => { copied = value.data; }
  }
};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../pages/index/index.js"), "utf8"), context);
page.pageAlive = true;
page.setData = function (updates, callback) {
  Object.keys(updates).forEach((key) => {
    const parts = key.split(".");
    let target = this.data;
    while (parts.length > 1) target = target[parts.shift()];
    target[parts[0]] = updates[key];
  });
  if (callback) callback();
};
const output = (body) => ({ title: "标题", hook: "开头", body, alternatives: [], hashtags: [], publishTips: [] });
const original = output("原稿");
const revised = output("修改稿");
page.data.form.topic = "真实素材";
page.data.result = original;
page.data.latestResult = original;

page.data.revisionInstruction = "   ";
page.reviseCopy();
assert.strictEqual(request, undefined, "空修改意见不能请求模型");
page.data.revisionInstruction = "开头具体一些";
page.reviseCopy();
assert.strictEqual(request.data.form.revision.source.body, "原稿");
assert.strictEqual(request.data.form.revision.instruction, "开头具体一些");
const pending = request;
page.reviseCopy();
assert.strictEqual(request, pending, "生成中不能重复请求");
request.fail({ message: "网络中断" });
assert.strictEqual(page.data.result.body, "原稿");
assert.strictEqual(page.data.revisionInstruction, "开头具体一些");
page.reviseCopy();
request.success({ result: { ok: false, message: "服务忙" } });
assert.strictEqual(page.data.result.body, "原稿");
assert.strictEqual(page.data.revisionInstruction, "开头具体一些");
page.reviseCopy();
request.success({ result: { ok: true, data: revised, meta: {} } });
assert.strictEqual(page.data.previousResult.body, "原稿");
assert.strictEqual(page.data.result.body, "修改稿");
assert.strictEqual(page.data.revisionInstruction, "");
assert.strictEqual(page.data.lastRevisionInstruction, "开头具体一些");

page.switchResultVersion({ currentTarget: { dataset: { version: "previous" } } });
page.copyBody();
assert.strictEqual(copied, "原稿", "复制必须与查看版本一致");
page.data.revisionInstruction = "从原稿重新调整";
page.reviseCopy();
assert.strictEqual(request.data.form.revision.source.body, "原稿", "修改必须以当前显示的版本为基础");
page.switchResultVersion({ currentTarget: { dataset: { version: "latest" } } });
assert.strictEqual(page.data.viewedVersion, "previous", "生成中锁定比较版本");
request.success({ result: { ok: true, data: output("另一稿"), meta: {} } });
assert.strictEqual(page.data.previousResult.body, "原稿");
page.data.revisionInstruction = "继续缩短";
page.reviseCopy();
assert.strictEqual(request.data.form.revision.source.body, "另一稿");
request.success({ result: { ok: true, data: output("更短稿"), meta: {} } });
assert.strictEqual(page.data.previousResult.body, "另一稿", "仅保留最近一轮对比");

page.generateCopy({ type: "tap" });
assert.strictEqual(request.data.form.revision, undefined, "普通重新生成不能携带旧修改意见");
request.success({ result: { ok: true, data: output("重新生成"), meta: {} } });
assert.strictEqual(page.data.previousResult, null);
assert.strictEqual(page.data.lastRevisionInstruction, "");

page.data.historyRecords = [{
  id: "saved", platform: "rednote", input: { topic: "真实素材" }, output: revised,
  revision: { instruction: "开头具体一些", source: original }, images: []
}];
page.openHistoryRecord({ currentTarget: { dataset: { id: "saved" } } });
assert.strictEqual(page.data.previousResult.body, "原稿");
assert.strictEqual(page.data.latestResult.body, "修改稿");
assert.strictEqual(page.data.lastRevisionInstruction, "开头具体一些");
page.selectPlatform({ currentTarget: { dataset: { platform: "douyin" } } });
assert.strictEqual(page.data.previousResult, null);
assert.strictEqual(page.data.latestResult, null);
assert.strictEqual(page.data.lastRevisionInstruction, "");
console.log("Revision flow tests passed");
