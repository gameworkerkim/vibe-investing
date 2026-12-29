# LLM 接入概览

> **现在即可用测试密钥调用。** 检索、实体、句子、文章、账户、用量与密钥地址可用 anh_test_ 测试密钥调用，返回虚构数据且不计费。正式数据密钥、变更记录、快照、Webhook 与 MCP 将按开发阶段依次开放，并在此标明。示例中的艺人与地址均为虚构。 规范版本 0.2.0，2026年12月30日. 在 API 模拟测试中发送: https://ainews.vibequant.cc/LLMLab/sandbox/zh

介绍如何通过 API、MCP 与 Webhook 接入 K-Culture 验证数据源，以及数据结构、价格与使用条件。

<a id="status"></a>

## 现有功能与计划功能

目前可调用的有两类：免认证的样例地址 `GET /claims`，以及向 `anh_test_` 测试密钥返回虚构数据的查询与账户地址。其余将按下列阶段依次开发。

| 功能 | 现状 | 开发阶段 |
| --- | --- | --- |
| 句子、实体与文章查询 API，以及各客户专用密钥 | 测试密钥可获取虚构数据。正式数据密钥尚未提供 | 1 |
| 变更记录 `GET /changes` 与每日快照 | 无 | 2 |
| Webhook（变更推送） | 无 | 3 |
| MCP 服务器 | 无 | 4 |
| 合作新闻 | 无。与媒体签约后启动 | 5 |

<a id="choose"></a>

## 选择接入方式

| 需求 | 使用 |
| --- | --- |
| 即时回答用户问题 | [`POST /search`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-searchFeed) 或 MCP 工具 [`kculture_search`](https://ainews.vibequant.cc/LLMLab/docs/mcp/zh.md#tool-kculture_search) |
| 维护自有检索索引 | 加载快照，再通过 [`GET /changes`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#sync) 跟进变更 |
| 快速落实更正与删除 | 接收 [Webhook](https://ainews.vibequant.cc/LLMLab/docs/webhooks/zh.md)，并用 `GET /changes` 核对是否有遗漏 |

<a id="data"></a>

## 数据的基本单位

验证的单位是**句子（claim）**，而不是文章。文章是按顺序排列的一组句子，不会对整篇文章标注“已完成事实核查”。全部字段见[数据类型](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md)。

| `verification_status` | 含义 | 默认提供 |
| --- | --- | --- |
| `announced` | 至少有一项官方发布或公共记录 | 是 |
| `cross_checked` | 至少有两个相互独立的来源。转载同一新闻稿的报道只算一个 | 是 |
| `disputed` | 现有依据相互冲突 | 仅在请求时 |

- 不供应未确认的句子。
- 是否更正过与验证状态无关，由 `corrected` 表示。
- 以韩语为准。译文对应句子的某一特定版本。
- 遇到未知的状态取值时，请按 `disputed` 处理。

<a id="changes"></a>

## 更正、撤回与停止供应

| 发生的情况 | 变更类型 | 客户应做的事 |
| --- | --- | --- |
| 更正了错误内容 | `claim.corrected` | 替换已存副本，不再使用旧文本 |
| 措辞、译文或依据有变动 | `claim.updated` | 刷新副本 |
| 依据相互冲突 | `claim.disputed` | 不再当作事实陈述 |
| 内容有误且无替代 | `claim.retracted` | 停止使用（`stop_using`） |
| 供应权利已终止或中止 | `claim.withdrawn` | 删除副本、缓存与衍生文本（`delete_copies`） |

已撤回或停止供应的句子会变为不含原文的 [`Tombstone`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-Tombstone)。停止供应时，历史、变更记录与快照中的文本也会一并移除。

<a id="rights"></a>

## 使用权限

每个句子、文章与合作新闻文档都附带 `rights`。没有有效权利记录的条目不予供应。

- 允许检索，以及在标注来源的前提下于回答中展示。模型训练须另行签署合同。
- 不允许转售或转发给其他 LLM 服务商。
- 在回答中使用时，请展示 `attribution.source_name` 与 `attribution.source_url`。
- 查询中请勿包含最终用户的个人信息。

完整条件见[数据使用条款](https://ainews.vibequant.cc/terms/zh)。该条款同为草案，以已签署的合同为准。

<a id="plans"></a>

## 价格与包含量

价格与包含量与[合作伙伴页面](https://ainews.vibequant.cc/LLMLab?lang=zh)一致。

适用于一个消费者服务，非独家，包含检索与回答展示权。合同期内不上调档位，仅在续约时按前 3 个月平均用户数重新确定。

| 档位代码 | 月活用户 | 月费 | 每月包含查询量 | 每超出 1,000 次 |
| --- | --- | --- | --- | --- |
| `up_to_10m` | 1,000 万以下 | 999.95 美元 | 20 万次 | 6 美元 |
| `up_to_50m` | 5,000 万以下 | 4,995 美元 | 125 万次 | 5 美元 |
| `up_to_100m` | 1 亿以下 | 9,995 美元 | 250 万次 | 4.5 美元 |
| `up_to_300m` | 3 亿以下 | 29,995 美元 | 1,000 万次 | 4 美元 |
| `under_500m` | 不足 5 亿 | 49,995 美元 | 2,000 万次 | 3.5 美元 |
| `global` | 5 亿以上，或全球综合合同 | 99,995 美元 | 5,000 万次 | 3 美元 |

- 一次性预付 12 个月最高优惠 10%，不可与试点费用抵扣叠加。价格不含税。
- 企业内部数据源每月 999.95 美元起（含每月 20 万次查询）。
- 如限定产品或国家，则按该范围内的用户数确定档位。不包含模型训练权。

<a id="news-plans"></a>

### 加购合作新闻

| 档位代码 | 月活用户 | 合作新闻加价（每月） | 每月包含文档 |
| --- | --- | --- | --- |
| `up_to_10m` | 1,000 万以下 | 5,000 美元 | 100 万件 |
| `up_to_50m` | 5,000 万以下 | 5,000 美元 | 100 万件 |
| `up_to_100m` | 1 亿以下 | 10,000 美元 | 200 万件 |
| `up_to_300m` | 3 亿以下 | 40,000 美元 | 1,000 万件 |
| `under_500m` | 不足 5 亿 | 70,000 美元 | 2,000 万件 |
| `global` | 5 亿以上，或全球综合合同 | 150,000 美元 | 5,000 万件 |

- 超出包含量后，有效文档每 1,000 件 5 美元。同一文档的重新发送与更正通知不计入。
- 合作新闻将在与媒体签约后提供。可用媒体与使用范围以合同为准。
- 如您已与某家媒体直接签约，我们将在报价中剔除该媒体。

<a id="metering"></a>

### 用量计算方式（提案）

| 调用 | 计量 |
| --- | --- |
| 成功的检索或查询，每页计一次，无结果也计入 | 1 次查询 |
| 合作新闻文档，当月首次收到该 `document_id` 时 | 1 件文档 |
| `304`、所有错误、删除标记 | 不计量 |
| 变更记录、快照、Webhook、账户管理、MCP 工具列表 | 不计量 |

- 计费月为韩国时间的自然月。
- 超出包含量不会报错，超出部分另行计费。客户可要求设置上限，此时返回 `VOLUME_CAP_REACHED`。
- 可下载每日用量记录，与自有日志核对。

<a id="limits"></a>

## 请求速率限制

以下为**合作伙伴页面未列出的提案值**，可能根据试点结果调整。该限制用于保护服务，并非销售单位。

| 档位代码 | 月活用户 | 每分钟查询调用（提案） |
| --- | --- | --- |
| `internal` | 企业内部数据源 | 60 |
| `up_to_10m` | 1,000 万以下 | 60 |
| `up_to_50m` | 5,000 万以下 | 300 |
| `up_to_100m` | 1 亿以下 | 600 |
| `up_to_300m` | 3 亿以下 | 2,400 |
| `under_500m` | 不足 5 亿 | 4,800 |
| `global` | 5 亿以上，或全球综合合同 | 12,000 |

同步调用每分钟 60 次，管理调用每分钟 30 次。限制按客户计算，API 与 MCP 合并计入。超出时返回 `429` 与 `Retry-After`。

<a id="auth"></a>

## 认证与密钥

每位客户使用各自的密钥。目前不签发密钥。

- 仅通过 `Authorization: Bearer <key>` 请求头发送。放在 URL 中的密钥会被拒绝。
- 正式密钥以 `anh_live_` 开头，测试密钥以 `anh_test_` 开头。测试密钥只返回虚构数据，且不计费。
- 有效期最长 12 个月，每个环境最多 10 个密钥。
- 轮换时，旧密钥在 `overlap_seconds` 期间（最长 7 天）继续有效。如已泄露，请设为 0 或立即吊销。

| 所需权限 | 用途 |
| --- | --- |
| `feed:read` | 检索、实体、句子与文章 |
| `changes:read` | 变更记录 |
| `snapshots:read` | 每日快照 |
| `news:read` | 合作新闻，仅限已加购的合同 |
| `usage:read` | 合同信息、用量与用量记录 |
| `webhooks:manage` | Webhook 接收地址、密钥、投递记录与重发 |
| `keys:manage` | 列出、轮换与吊销 API 密钥 |

<a id="open"></a>

## 发布前待定事项

- 是否向所有价格档位提供 Webhook。合作伙伴页面仅在全球综合合同中列出。
- 每分钟请求限制与用量计算规则
- 合同约定的更正与删除落实时限。提案为更正 24 小时、停止供应 4 小时。
- MCP 认证方式的提供顺序，以及是否支持旧版 MCP 客户端

---

- HTML: https://ainews.vibequant.cc/LLMLab/docs/zh
- OpenAPI: https://ainews.vibequant.cc/LLMLab/docs/openapi.json
- MCP: https://ainews.vibequant.cc/LLMLab/docs/mcp-definitions.json
