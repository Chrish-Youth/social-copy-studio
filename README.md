# Social Copy Studio

<p align="center">
  <img src="assets/logos/xiaohongshu.png" width="56" alt="小红书" />
  &nbsp;&nbsp;
  <img src="assets/logos/douyin.png" width="56" alt="抖音" />
  &nbsp;&nbsp;
  <img src="assets/logos/wechat.png" width="56" alt="微信" />
</p>

<p align="center">
  面向小红书、抖音日常 Vlog 和微信朋友圈的多模态文案生成微信小程序
</p>

<p align="center">
  <img alt="WeChat Mini Program" src="https://img.shields.io/badge/WeChat-Mini%20Program-07C160" />
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-18%2B-339933" />
  <img alt="DeepSeek" src="https://img.shields.io/badge/Text-DeepSeek-4D6BFE" />
  <img alt="Qwen" src="https://img.shields.io/badge/Vision-Qwen-615CED" />
</p>

## 项目简介

Social Copy Studio 不是一个简单的提示词输入框。它将用户需求、最多 9 张图片、平台内容习惯和发布场景组合成一条完整的创作链路：千问负责理解图片，DeepSeek 负责生成结构化文案，微信内容安全能力负责结果复核，云函数负责鉴权、限流、缓存和数据生命周期。

项目使用微信原生小程序与云开发实现，API Key 全部保存在服务端环境变量中。

## 核心能力

| 能力 | 实现 |
| --- | --- |
| 三平台文案 | 小红书笔记、抖音 Vlog 脚本、微信朋友圈 |
| 多图理解 | 最多 9 张图片，客户端压缩后交由千问联合分析 |
| 动态模型路由 | 根据图片数量、篇幅和任务复杂度选择快速或专业模型 |
| 平台化预览 | 分别模拟笔记、短视频脚本和朋友圈九宫格结构 |
| 创作记录 | 用户授权后保存，可重新打开、继续修改或删除 |
| 可靠性 | 总超时预算、模型降级、识图缓存、失败状态与旧结果隔离 |
| 安全与隐私 | 可信用户身份、文件归属校验、调用限流、文字审核、自动清理 |

## 系统架构

```mermaid
flowchart LR
  U["微信小程序"] --> S["CreateUploadSession"]
  S --> O["云存储"]
  U --> A["AiGenerate"]
  A --> R["身份 / 配额 / 文件校验"]
  R --> Q["千问视觉模型"]
  Q --> C["识图摘要缓存"]
  C --> D["DeepSeek 文案模型"]
  D --> W["微信文字内容安全"]
  W --> P["结构化发布预览"]
  W --> DB["授权创作记录"]
  U --> M["ManageGenerationRecords"]
  M --> DB
  T["CleanupGenerationData"] --> O
  T --> DB
```

更完整的调用时序、数据模型和信任边界见 [架构设计](docs/ARCHITECTURE.md)。

## 工程亮点

### 1. 多图任务的超时治理

- 图片按数量动态压缩，最多并发处理 3 张，降低客户端内存峰值。
- 5 张及以上图片默认走快速视觉模型，复杂少图任务走专业模型。
- 千问与 DeepSeek 共用总时间预算，专业模型超时后按剩余预算降级。
- 识图摘要按用户和文件列表生成缓存键，重试不会重复消耗视觉模型。

### 2. 服务端可信数据链路

- 客户端先申请上传会话，云函数根据可信 `OPENID` 生成用户专属路径。
- `AiGenerate` 同时校验路径、用户哈希和上传会话，拒绝跨用户文件。
- 创作记录由生成云函数直接保存真实输出，旧版客户端直写入口默认关闭。
- API Key、模型配置与配额全部位于云函数环境变量。

### 3. 隐私与生命周期

- “保存到创作记录”默认关闭，仅在用户明确授权后落库。
- 记录使用哈希用户标识，不保存原始 `OPENID`。
- 用户可删除自己的记录；无引用图片同步删除，失败后由定时任务重试。
- 临时图片、识图缓存、配额记录和创作记录均带过期时间。

## 技术栈

- 微信原生小程序：WXML、WXSS、JavaScript
- 微信云开发：云函数、云数据库、云存储、OpenAPI
- AI：DeepSeek Chat Completions、阿里云百炼千问视觉模型
- 服务端：Node.js 18、`wx-server-sdk`
- 工程质量：零依赖核心测试、静态结构检查、GitHub Actions

## 快速开始

1. 克隆仓库，并使用微信开发者工具导入项目根目录。
2. 在 `project.private.config.json` 中配置自己的小程序 AppID。
3. 创建云开发环境、数据库集合和索引。
4. 在云函数环境变量中配置 `DEEPSEEK_API_KEY` 与 `QWEN_API_KEY`。
5. 按顺序部署上传会话、生成、记录管理和清理云函数。

完整步骤见 [部署指南](docs/DEPLOYMENT.md)，可配置变量见 [.env.example](.env.example)。

## 本地检查

项目根目录无需安装第三方依赖即可运行核心检查：

```bash
npm test
npm run validate
```

云函数部署时仍需在微信开发者工具中选择“云端安装依赖”。

## 项目结构

```text
.
├── assets/logos/                 # 平台 Logo
├── cloudfunctions/
│   ├── AiGenerate/               # 模型编排、配额、缓存与授权保存
│   ├── CreateUploadSession/      # 可信图片上传会话
│   ├── ManageGenerationRecords/ # 用户记录查询与删除
│   ├── CleanupGenerationData/    # 数据与文件定时清理
│   └── RecordGeneration/         # 关闭直写的旧版兼容入口
├── docs/                         # 架构和部署文档
├── pages/index/                  # 创作、预览与记录界面
├── scripts/                      # 仓库静态检查
└── tests/                        # 核心逻辑测试
```

## 当前状态

- 已完成：三平台生成、多图识别、动态路由、创作记录、文字安全审核和数据清理。
- 待上线验证：真机九图弱网测试、后台切前台恢复。
- 后续计划：接入图片异步内容审核、补充云端配额与定时清理集成测试。

## 安全说明

请勿把真实 API Key、AppID 私有配置或生产环境数据提交到仓库。详细说明见 [SECURITY.md](SECURITY.md)。

本仓库当前用于个人作品展示与技术交流，暂未声明开源许可证。
