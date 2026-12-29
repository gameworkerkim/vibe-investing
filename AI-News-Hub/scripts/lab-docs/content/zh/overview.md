title: LLM 接入概览
description: 介绍如何通过 API、MCP 与 Webhook 接入 K-Culture 验证数据源，以及数据结构、价格与使用条件。
nav: 概览
---
## 现有功能与计划功能 {#status}

查询、账户与密钥地址已上线。签约客户的 `anh_live_` 密钥获取已发布的已验证句子，`anh_test_` 测试密钥在同一地址获取虚构数据。免认证的样例地址 `GET /claims` 仍然保留。其余将按下列阶段依次开发。

| 功能 | 现状 | 开发阶段 |
|---|---|---|
| 句子、实体与文章查询 API，以及各客户专用密钥 | 已上线。正式数据密钥按每分钟限制与每月包含量计量，测试密钥获取虚构数据 | 1 |
| 变更记录 `GET /changes` 与每日快照 | 无 | 2 |
| Webhook（变更推送） | 无 | 3 |
| MCP 服务器 | 无 | 4 |
| 合作新闻 | 无。与媒体签约后启动 | 5 |

## 选择接入方式 {#choose}

| 需求 | 使用 |
|---|---|
| 即时回答用户问题 | [`POST /search`](doc:api#op-searchFeed) 或 MCP 工具 [`kculture_search`](doc:mcp#tool-kculture_search) |
| 维护自有检索索引 | 加载快照，再通过 [`GET /changes`](doc:api#sync) 跟进变更 |
| 快速落实更正与删除 | 接收 [Webhook](doc:webhooks)，并用 `GET /changes` 核对是否有遗漏 |

## 数据的基本单位 {#data}

验证的单位是**句子（claim）**，而不是文章。文章是按顺序排列的一组句子，不会对整篇文章标注“已完成事实核查”。全部字段见[数据类型](doc:data)。

| `verification_status` | 含义 | 默认提供 |
|---|---|---|
| `announced` | 至少有一项官方发布或公共记录 | 是 |
| `cross_checked` | 至少有两个相互独立的来源。转载同一新闻稿的报道只算一个 | 是 |
| `disputed` | 现有依据相互冲突 | 仅在请求时 |

- 不供应未确认的句子。
- 是否更正过与验证状态无关，由 `corrected` 表示。
- 以韩语为准。译文对应句子的某一特定版本。
- 遇到未知的状态取值时，请按 `disputed` 处理。

## 更正、撤回与停止供应 {#changes}

| 发生的情况 | 变更类型 | 客户应做的事 |
|---|---|---|
| 更正了错误内容 | `claim.corrected` | 替换已存副本，不再使用旧文本 |
| 措辞、译文或依据有变动 | `claim.updated` | 刷新副本 |
| 依据相互冲突 | `claim.disputed` | 不再当作事实陈述 |
| 内容有误且无替代 | `claim.retracted` | 停止使用（`stop_using`） |
| 供应权利已终止或中止 | `claim.withdrawn` | 删除副本、缓存与衍生文本（`delete_copies`） |

已撤回或停止供应的句子会变为不含原文的 [`Tombstone`](doc:data#type-Tombstone)。停止供应时，历史、变更记录与快照中的文本也会一并移除。

## 使用权限 {#rights}

每个句子、文章与合作新闻文档都附带 `rights`。没有有效权利记录的条目不予供应。

- 允许检索，以及在标注来源的前提下于回答中展示。模型训练须另行签署合同。
- 不允许转售或转发给其他 LLM 服务商。
- 在回答中使用时，请展示 `attribution.source_name` 与 `attribution.source_url`。
- 查询中请勿包含最终用户的个人信息。

完整条件见[数据使用条款](page:terms)。该条款同为草案，以已签署的合同为准。

## 价格与包含量 {#plans}

价格与包含量与[合作伙伴页面](page:llmlab)一致。

{{partner:pricing-lead}}

{{prices}}

{{partner-list:pricing-note1,pricing-note2,pricing-note4}}

### 加购合作新闻 {#news-plans}

{{news-prices}}

{{partner-list:news-note1,news-note2,news-note3}}

### 用量计算方式（提案） {#metering}

| 调用 | 计量 |
|---|---|
| 成功的检索或查询，每页计一次，无结果也计入 | 1 次查询 |
| 合作新闻文档，当月首次收到该 `document_id` 时 | 1 件文档 |
| `304`、所有错误、删除标记 | 不计量 |
| 变更记录、快照、Webhook、账户管理、MCP 工具列表 | 不计量 |

- 计费月为韩国时间的自然月。
- 超出包含量不会报错，超出部分另行计费。客户可要求设置上限，此时返回 `VOLUME_CAP_REACHED`。
- 可下载每日用量记录，与自有日志核对。

## 请求速率限制 {#limits}

以下为**合作伙伴页面未列出的提案值**，可能根据试点结果调整。该限制用于保护服务，并非销售单位。

{{rates}}

同步调用每分钟 60 次，管理调用每分钟 30 次。限制按客户计算，API 与 MCP 合并计入。超出时返回 `429` 与 `Retry-After`。

## 认证与密钥 {#auth}

每位客户使用各自的密钥。目前不签发密钥。

- 仅通过 `Authorization: Bearer <key>` 请求头发送。放在 URL 中的密钥会被拒绝。
- 正式密钥以 `anh_live_` 开头，测试密钥以 `anh_test_` 开头。测试密钥只返回虚构数据，且不计费。
- 有效期最长 12 个月，每个环境最多 10 个密钥。
- 轮换时，旧密钥在 `overlap_seconds` 期间（最长 7 天）继续有效。如已泄露，请设为 0 或立即吊销。

{{scopes}}

## 发布前待定事项 {#open}

- 是否向所有价格档位提供 Webhook。合作伙伴页面仅在全球综合合同中列出。
- 每分钟请求限制与用量计算规则
- 合同约定的更正与删除落实时限。提案为更正 24 小时、停止供应 4 小时。
- MCP 认证方式的提供顺序，以及是否支持旧版 MCP 客户端
