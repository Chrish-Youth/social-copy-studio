# 部署指南

## 1. 准备项目

1. 使用微信开发者工具导入项目根目录。
2. 在本地 `project.private.config.json` 中写入自己的 AppID。
3. 选择或创建一个云开发环境。

公开的 `project.config.json` 使用 `touristappid`，真实 AppID 不应提交到 Git。

## 2. 创建数据库集合

在同一云环境创建：

- `generation_upload_sessions`
- `generation_usage`
- `generation_image_cache`
- `generation_records`

建议索引：

- 四个集合分别建立 `expiresAt` 单字段索引。
- `generation_usage` 建立 `userId + createdAt`、`userId + dayKey` 组合索引。
- `generation_records` 建立 `userId + createdAt` 组合索引。

数据库权限应禁止小程序客户端直接读写。

## 3. 配置环境变量

### `AiGenerate`

必填：

- `DEEPSEEK_API_KEY`
- `QWEN_API_KEY`，使用图片生成功能时必填

模型：

- `DEEPSEEK_MODEL_FAST`，默认 `deepseek-v4-flash`
- `DEEPSEEK_MODEL_PRO`，默认 `deepseek-v4-pro`
- `QWEN_MODEL_FAST`，默认 `qwen3.6-flash`
- `QWEN_MODEL_PRO`，默认 `qwen3.7-plus`
- `DEEPSEEK_THINKING_PRO`，可选，复杂任务是否启用思考模式

超时与配额：

- `TOTAL_MODEL_TIMEOUT_MS`，默认且最大 `46000`。代码会限制更大的环境变量值，确保给云函数外围操作留出至少 14 秒
- `DEEPSEEK_TIMEOUT_MS`，默认 `24000`
- `QWEN_TIMEOUT_MS`，默认 `24000`
- `RATE_LIMIT_ENABLED`，默认 `true`
- `GENERATION_MINUTE_LIMIT`，默认 `5`
- `GENERATION_DAILY_LIMIT`，默认 `30`

内容与存储：

- `CONTENT_SAFETY_ENABLED`，默认 `true`
- `CONTENT_SAFETY_SCENE`，默认 `4`（社交日志），可按实际业务改为微信支持的 `1` 至 `4`
- `CONTENT_LOG_ENABLED`，默认 `true`
- `RECORD_RETENTION_DAYS`，默认 `30`
- `IMAGE_CACHE_TTL_HOURS`，默认 `24`

### 其他云函数

- `UPLOAD_SESSION_TTL_HOURS`：未保存图片保留时间，默认 6 小时。
- 自定义集合名时，所有云函数中的对应集合环境变量必须保持一致。

## 4. 部署云函数

建议顺序：

1. `CreateUploadSession`
2. `AiGenerate`
3. `ManageGenerationRecords`
4. `CleanupGenerationData`

每个函数均选择“上传并部署：云端安装依赖”。

`AiGenerate/config.json` 声明了 60 秒执行超时和 `security.msgSecCheck` 权限。首次部署后权限可能需要短暂时间生效。

部署 `AiGenerate` 后，必须进入云开发控制台的函数配置页复核执行超时为 **60 秒**。部分开发者工具版本上传代码时不会同步运行配置，控制台显示值才是最终生效值。若云端环境变量中仍有旧值 `TOTAL_MODEL_TIMEOUT_MS=52000`，建议改为 `46000`；新代码也会在运行时将更大的值限制为 `46000`。

内容安全使用 `msgSecCheck` v2，请在真机调用后检查云函数日志，确认没有 `47001` 参数错误。请求必须携带 `content`、`version`、`scene` 和云函数上下文中的 `openid`。

`CleanupGenerationData/config.json` 包含每小时执行一次的定时触发器；部署函数后还需要在开发者工具中上传触发器。

`RecordGeneration` 是旧版兼容入口，新版前端不再调用。保留时不要把 `DIRECT_RECORD_WRITES_ENABLED` 设置为 `true`。

## 5. 配置云函数调用权限

- 登录用户可调用：`CreateUploadSession`、`AiGenerate`、`ManageGenerationRecords`。
- 客户端禁止调用：`CleanupGenerationData`、`RecordGeneration`。

## 6. 上线检查

- 真机分别测试 0、1、4、9 张图片。
- 确认 `AiGenerate` 云端执行超时为 60 秒，且 `TOTAL_MODEL_TIMEOUT_MS` 不超过 46000。
- 分别用正常文本和违规测试文本验证 `msgSecCheck` v2 返回与拦截行为。
- 验证弱网、模型超时和快速模型降级。
- 验证退出页面、后台切前台和上传中断。
- 验证保存授权默认关闭、记录查询和删除。
- 在微信公众平台补充隐私保护指引，说明 DeepSeek、千问的处理用途和保存期限。
