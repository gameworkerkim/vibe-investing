# API 规范

> **现在即可用正式数据密钥或测试密钥调用。** 检索、实体、句子、文章、账户、用量与密钥地址已上线。签约客户的 anh_live_ 密钥获取已发布的已验证句子，并按其档位的每分钟限制与每月包含量计量；anh_test_ 测试密钥获取虚构数据且不计费。变更记录、快照、Webhook 与 MCP 将按阶段依次开放，并在此标明。示例中的艺人与地址均为虚构。 规范版本 0.3.0，2026年12月30日. 在 API 模拟测试中发送: https://ainews.vibequant.cc/LLMLab/sandbox/zh

用于检索已核实句子、跟进变更、获取快照与用量的 REST API。

<a id="basics"></a>

## 基本规则

基础地址为 `https://ainews.vibequant.cc/api/v1`。查询、账户与密钥地址现在可用签约客户的 `anh_live_` 密钥和 `anh_test_` 测试密钥调用；样例 `GET /claims` 无需密钥。可在 [API 模拟测试](https://ainews.vibequant.cc/LLMLab/sandbox/zh)页面从浏览器发送请求。

- 仅使用 HTTPS 与 JSON。时间为 UTC，采用 RFC 3339 格式。
- 密钥通过 `Authorization` 请求头发送。仅供服务器之间调用，不能从浏览器调用（不支持 CORS）。
- 每个响应都带有 `X-Request-Id`。咨询问题或核对用量记录时请使用它。
- 请求正文最大 64 KB。

以下为正式发布后检索请求的样子。

```http
POST /api/v1/search HTTP/1.1
Host: ainews.vibequant.cc
Authorization: Bearer <key>
Content-Type: application/json

{"query":"NOVALINE world tour number of cities","languages":["en"],"limit":1}
```

响应包含相关度得分与完整的 [`Claim`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-Claim)。完整示例见 [`POST /search`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-searchFeed)。

<a id="endpoints"></a>

## 端点一览

| 方法与路径 | 用途 | 所需权限 | 计量 | 开发阶段 |
| --- | --- | --- | --- | --- |
| [`GET /claims`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-listSampleClaims) | 公开样例句子列表（现有行为） | 无需认证 | 不计量 | 现已存在 |
| [`POST /search`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-searchFeed) | 在回答时检索实体与句子 | `feed:read` | 1 次查询 | 1 · 已上线 |
| [`GET /entities`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-listEntities) | 按名称或别名查找实体 | `feed:read` | 1 次查询 | 1 · 已上线 |
| [`GET /entities/{entity_id}`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-getEntity) | 获取单个实体 | `feed:read` | 1 次查询 | 1 · 已上线 |
| [`GET /entities/{entity_id}/claims`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-listEntityClaims) | 列出某实体的现行句子 | `feed:read` | 1 次查询 | 1 · 已上线 |
| [`GET /claims/{claim_id}`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-getClaim) | 获取句子的现行版本 | `feed:read` | 1 次查询 | 1 · 已上线 |
| [`GET /claims/{claim_id}/versions`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-listClaimVersions) | 获取句子的版本与更正历史 | `feed:read` | 1 次查询 | 1 · 已上线 |
| [`GET /articles/{article_id}`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-getArticle) | 获取 AI-News-Hub 文章及其句子 | `feed:read` | 1 次查询 | 1 · 已上线 |
| [`GET /changes`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-listChanges) | 读取指定序号之后的变更记录 | `changes:read` | 不计量 | 2 |
| [`GET /snapshots`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-listSnapshots) | 列出可用的每日快照 | `snapshots:read` | 不计量 | 2 |
| [`GET /snapshots/{date}`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-getSnapshot) | 获取快照清单（manifest） | `snapshots:read` | 不计量 | 2 |
| [`GET /snapshots/{date}/files/{name}`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-downloadSnapshotFile) | 下载单个快照文件 | `snapshots:read` | 不计量 | 2 |
| [`POST /news/search`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-searchPartnerNews) | 在回答时检索合作新闻文章 | `news:read` | 每个有效文档计 1 件 | 5 |
| [`GET /news/documents/{document_id}`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-getPartnerDocument) | 获取单篇合作新闻文档 | `news:read` | 每个有效文档计 1 件 | 5 |
| [`GET /webhooks`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-listWebhookEndpoints) | 列出 Webhook 接收地址 | `webhooks:manage` | 不计量 | 3 |
| [`POST /webhooks`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-createWebhookEndpoint) | 注册 Webhook 接收地址 | `webhooks:manage` | 不计量 | 3 |
| [`GET /webhooks/{endpoint_id}`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-getWebhookEndpoint) | 获取单个 Webhook 接收地址 | `webhooks:manage` | 不计量 | 3 |
| [`PATCH /webhooks/{endpoint_id}`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-updateWebhookEndpoint) | 修改、暂停或恢复接收地址 | `webhooks:manage` | 不计量 | 3 |
| [`DELETE /webhooks/{endpoint_id}`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-deleteWebhookEndpoint) | 删除接收地址并停止投递 | `webhooks:manage` | 不计量 | 3 |
| [`POST /webhooks/{endpoint_id}/verify`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-verifyWebhookEndpoint) | 立即发送验证请求 | `webhooks:manage` | 不计量 | 3 |
| [`POST /webhooks/{endpoint_id}/rotate-secret`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-rotateWebhookSecret) | 生成新的签名密钥 | `webhooks:manage` | 不计量 | 3 |
| [`POST /webhooks/{endpoint_id}/test`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-sendTestWebhook) | 向已验证的接收地址发送 `endpoint.test` 事件 | `webhooks:manage` | 不计量 | 3 |
| [`GET /webhooks/{endpoint_id}/deliveries`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-listWebhookDeliveries) | 读取投递记录 | `webhooks:manage` | 不计量 | 3 |
| [`POST /webhooks/{endpoint_id}/redeliver`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-redeliverWebhooks) | 重新发送消息 | `webhooks:manage` | 不计量 | 3 |
| [`GET /account`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-getAccount) | 获取当前密钥的档位、权限、包含量与限制 | `usage:read` | 不计量 | 1 · 已上线 |
| [`GET /usage`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-getUsage) | 获取计费月的用量 | `usage:read` | 不计量 | 1 · 已上线 |
| [`GET /usage/logs/{date}`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-downloadUsageLog) | 下载某个韩国日期的请求记录 | `usage:read` | 不计量 | 1 · 已上线 |
| [`GET /keys`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-listKeys) | 列出 API 密钥（不含密钥值） | `keys:manage` | 不计量 | 1 · 已上线 |
| [`POST /keys/{key_id}/rotate`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-rotateKey) | 签发替换密钥 | `keys:manage` | 不计量 | 1 · 已上线 |
| [`DELETE /keys/{key_id}`](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#op-revokeKey) | 立即吊销密钥 | `keys:manage` | 不计量 | 1 · 已上线 |

各开发阶段的含义见[概览](https://ainews.vibequant.cc/LLMLab/docs/zh.md#status)。

<a id="pagination"></a>

## 分页读取列表

列表响应包含 `has_more` 与 `next_cursor`。获取下一页时，请将 `next_cursor` 的值原样填入 `cursor`，并保持筛选条件不变。该值 24 小时内有效。变更记录的位置需要长期保存，因此不使用 `cursor`，而使用序号（`sequence`）。

<a id="sync"></a>

## 跟进变更

所有变更均以 `GET /changes` 为准。Webhook 与 MCP 展示的是同一份记录。

1. 加载最新快照并保存 `resume_after`。
2. 调用 `GET /changes?after=<position>`。
3. 应用收到的变更并保存 `next_after`，两步在同一事务中完成。
4. `has_more` 为 true 时立即再次调用，否则等待约 60 秒。

- `sequence` 始终递增且不重复。客户只能看到合同范围内的变更，因此**序号出现空缺属于正常**。
- 对每个对象只保留收到过的最高 `version`，忽略更低的版本。
- 记录可读取 90 天（提案值）。请求更早的位置时返回 `POSITION_EXPIRED`，此时请重新加载快照。
- 合同中的产品或国家发生变化时，请重新加载快照。

<a id="snapshot"></a>

## 每日快照

每个韩国日期生成一份完整快照，在服务时间结束（韩国时间 21:00）之后制作，包含现行的实体、文章与句子，不包含合作新闻。

- 由三个 gzip 文件（每行一个 JSON 对象）和一份清单组成。清单列有大小、条数、SHA-256 哈希与 `resume_after`。
- 依据相互冲突的句子也包含在内，状态为 `disputed`。
- 保留最近 7 份。有条目停止供应时，会删除较早的快照，并以更高的 `revision` 重建最新快照。
- 不提供可分享的下载链接。文件同样在校验密钥后传输。

<a id="idempotency"></a>

## 防止同一请求被重复处理

凡是会新建内容的调用都需要 `Idempotency-Key`。服务器会将结果保留 24 小时。

| 情况 | 结果 |
| --- | --- |
| key 相同，请求相同 | 返回已保存的结果与 `Idempotency-Replayed: true`。密钥从不保存，因此为 `null` |
| key 相同，请求不同 | `422` 与 `IDEMPOTENCY_KEY_REUSED` |
| 首个请求仍在处理 | `409` 与 `IDEMPOTENCY_IN_PROGRESS` |

如果遗失了含密钥的响应，请用新的 `Idempotency-Key` 再次轮换。

<a id="errors"></a>

## 错误

```json
{
  "error": {
    "code": "INVALID_PARAMETER",
    "message": "One or more parameters are not valid.",
    "request_id": "req_01EXAMPLE0000000000000002",
    "retryable": false,
    "details": [{ "field": "limit", "issue": "must be between 1 and 100" }]
  }
}
```

| 状态码 | 代码 | 客户端应做的事 |
| --- | --- | --- |
| `400` | `INVALID_PARAMETER` | 修正 `details` 中指出的字段。 |
| `400` | `INVALID_CURSOR` | 从第一页重新读取。 |
| `401` | `UNAUTHORIZED` | 检查密钥。 |
| `403` | `INSUFFICIENT_SCOPE` | 使用具备该权限的密钥。 |
| `403` | `PRODUCT_NOT_INCLUDED` | 确认合同包含哪些产品。 |
| `403` | `ADDRESS_NOT_ALLOWED` | 从密钥登记的地址发起调用。 |
| `403` | `ACCOUNT_SUSPENDED` | 联系合同负责人。 |
| `403` | `VOLUME_CAP_REACHED` | 已达到贵方设定的月上限。请提高上限或等待下月。 |
| `404` | `NOT_FOUND` | 检查 ID。合同范围之外的对象也返回此代码。 |
| `409` | `INVALID_STATE` | 先读取对象当前状态，再作决定。 |
| `409` | `IDEMPOTENCY_IN_PROGRESS` | 稍候用同一 key 重试。 |
| `410` | `OBJECT_GONE` | 按删除标记中的 `required_action` 处理。 |
| `410` | `POSITION_EXPIRED` | 重新加载快照。 |
| `422` | `IDEMPOTENCY_KEY_REUSED` | 不同请求请使用新的 key。 |
| `422` | `WEBHOOK_URL_REJECTED` | 使用符合地址规则的 URL。 |
| `422` | `WEBHOOK_VERIFICATION_FAILED` | 检查接收端对验证请求的应答。 |
| `429` | `RATE_LIMITED` | 按 `Retry-After` 等待。 |
| `500` | `INTERNAL` | 若 `retryable` 为 true，以递增间隔重试。 |
| `503` | `UNAVAILABLE` | 以递增间隔重试。 |

错误响应不计费。`message` 为英文且可能变动，请以 `code` 判断。

<a id="versioning"></a>

## 版本与变更

- 主版本号位于路径 `/api/v1` 中。同一版本内可能新增字段、取值、端点与事件类型，请忽略不认识的内容。
- 如需移除现有内容或改变其含义，将新建 `/api/v2`。旧版本至少保留 12 个月，并通过 `Deprecation` 与 `Sunset` 响应头提示。

<a id="existing"></a>

## 现有的样例地址

现有合作伙伴页面读取的免认证样例。

<a id="op-listSampleClaims"></a>

### `GET /claims`

**公开样例句子列表（现有行为）**

目前无需认证即可响应，仅返回数组。它不属于实验室合同范围。合作伙伴页面现在从 `/api/public/sample-claims` 读取同样的数据；此地址会带着 `Deprecation` 与 `Sunset` 头继续响应到 2027 年 12 月 31 日。新客户端不得依赖它。

- 所需权限: 无需认证
- 计量: 不计量
- 开发阶段: 现已存在

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | JSON 数组。2026 年 12 月 30 日（韩国时间）查看时为空。 | [`LegacyClaim[]`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-LegacyClaim) |
| `500` | 现有的错误格式。消息为韩文。 | [`LegacyErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-LegacyErrorResponse) |

**响应示例**

```json
[]
```

<a id="feed"></a>

## 数据源查询

K-Culture 验证数据源的实体、句子与文章。

<a id="op-searchFeed"></a>

### `POST /search`

**在回答时检索实体与句子**

每次成功调用计为 1 次计费查询。查询内容放在请求正文中，以免出现在 URL 日志里。请勿发送最终用户的个人信息。除非 `include_disputed` 为 true，否则不返回有争议的句子。

- 所需权限: `feed:read`
- 计量: 1 次查询
- 开发阶段: 1 · 已上线

#### 请求正文

[`SearchRequest`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-SearchRequest)

**请求示例**

```json
{
  "query": "NOVALINE world tour number of cities",
  "languages": [
    "en",
    "ko"
  ],
  "limit": 5
}
```

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | 按相关度排序的结果。`data` 为空数组，表示数据源中没有有依据的答案。 | [`SearchResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-SearchResponse) |
| `400` | 请求格式有误，或参数无效。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `503` | 暂时性故障。请以递增间隔重试。不计费。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "object": "list",
  "data": [
    {
      "score": 0.93,
      "entity_ids": [
        "ent_88"
      ],
      "claim": {
        "id": "clm_501",
        "object": "claim",
        "version": 2,
        "article_id": "art_120",
        "entity_ids": [
          "ent_88"
        ],
        "language": "ko",
        "text": "노바라인은 14개 도시에서 공연한다.",
        "fact": {
          "entity_id": "ent_88",
          "attribute": "tour.city_count",
          "value": 14,
          "unit": "cities",
          "valid_from": "2026-12-29",
          "valid_until": null
        },
        "verification_status": "announced",
        "corrected": true,
        "correction": {
          "from_version": 1,
          "previous_text": "노바라인은 12개 도시에서 공연한다.",
          "reason_code": "official_source_changed",
          "note": "The agency added two cities.",
          "corrected_at": "2026-12-29T05:20:00.000Z"
        },
        "evidence": [
          {
            "id": "evd_900",
            "type": "official_announcement",
            "publisher": "Example Agency",
            "url": "https://agency.example.com/notice/tour",
            "grade": "A",
            "published_at": "2026-12-29T04:40:00.000Z",
            "retrieved_at": "2026-12-29T04:52:00.000Z",
            "content_sha256": "3f0a377ba0a4a460ecb616f6507ce0d8cfa3e704025d4fda3ed0c5ca05468728",
            "independence_group": "example-agency-notice",
            "related_party": false
          }
        ],
        "translations": [
          {
            "language": "en",
            "status": "current",
            "text": "NOVALINE will perform in 14 cities.",
            "source_version": 2,
            "reviewed_at": "2026-12-29T05:18:00.000Z"
          },
          {
            "language": "ja",
            "status": "pending",
            "text": null,
            "source_version": 1,
            "reviewed_at": null
          }
        ],
        "attribution": {
          "source_name": "Example Agency",
          "source_url": "https://agency.example.com/notice/tour"
        },
        "rights": {
          "rights_id": "rgt_7",
          "basis": "official_release",
          "permitted_uses": {
            "search": true,
            "display": true,
            "training": false
          },
          "territories": [
            "WORLD"
          ],
          "valid_from": "2026-12-01T00:00:00.000Z",
          "valid_until": null,
          "attribution_required": true,
          "redistribution": false
        },
        "provenance": {
          "ai_generated": true,
          "model": "example-summarizer-1",
          "human_reviewed": true,
          "reviewed_at": "2026-12-29T05:18:00.000Z"
        },
        "content_trust": "untrusted_text",
        "checked_at": "2026-12-29T05:18:00.000Z",
        "updated_at": "2026-12-29T05:20:00.000Z"
      }
    }
  ]
}
```

<a id="op-listEntities"></a>

### `GET /entities`

**按名称或别名查找实体**

每次成功调用计为 1 次计费查询。每一页都是一次单独的调用。

- 所需权限: `feed:read`
- 计量: 1 次查询
- 开发阶段: 1 · 已上线

#### 参数

| 名称 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `q` | 查询字符串 | `string` ≤ 100 | 是 | 任一支持语言的名称或别名。经 NFC 规范化后匹配。 例： `노바라인` |
| `type` | 查询字符串 | [`EntityType`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-EntityType) | 否 |  |
| `cursor` | 查询字符串 | `string` ≤ 512 | 否 | 上一页返回的 `next_cursor` 原值。在筛选条件不变时 24 小时内有效。 |
| `limit` | 查询字符串 | `integer` 1–100 | 否 | 默认 `20` |

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | 匹配的实体，最匹配的排在最前。 | [`EntityList`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-EntityList) |
| `400` | 请求格式有误，或参数无效。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "object": "list",
  "data": [
    {
      "id": "ent_88",
      "object": "entity",
      "version": 3,
      "state": "current",
      "type": "artist",
      "names": [
        {
          "language": "ko",
          "text": "노바라인",
          "kind": "official"
        },
        {
          "language": "en",
          "text": "NOVALINE",
          "kind": "official"
        },
        {
          "language": "zh",
          "text": "NOVALINE",
          "kind": "alias"
        }
      ],
      "disambiguation": {
        "note": "Fictional group, debuted 2024. Not the film of the same name.",
        "not_same_as": [
          "ent_91"
        ]
      },
      "relations": [
        {
          "type": "managed_by",
          "entity_id": "ent_12"
        }
      ],
      "merged_into": null,
      "content_trust": "untrusted_text",
      "updated_at": "2026-12-20T02:00:00.000Z"
    }
  ],
  "has_more": false,
  "next_cursor": null
}
```

<a id="op-getEntity"></a>

### `GET /entities/{entity_id}`

**获取单个实体**

- 所需权限: `feed:read`
- 计量: 1 次查询
- 开发阶段: 1 · 已上线

#### 参数

| 名称 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `entity_id` | 路径 | `string` | 是 | 例： `ent_88` |
| `If-None-Match` | 请求头 | `string` | 否 | 先前响应中的 ETag。304 响应不计费。 |

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | 该实体。已合并的实体 `state` 为 `merged`，并指明替代实体。 | [`Entity`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-Entity) |
| `304` | 对象与所给 ETag 一致。不计费。 | — |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `404` | 该客户无权查看此对象，或对象不存在。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "id": "ent_88",
  "object": "entity",
  "version": 3,
  "state": "current",
  "type": "artist",
  "names": [
    {
      "language": "ko",
      "text": "노바라인",
      "kind": "official"
    },
    {
      "language": "en",
      "text": "NOVALINE",
      "kind": "official"
    },
    {
      "language": "zh",
      "text": "NOVALINE",
      "kind": "alias"
    }
  ],
  "disambiguation": {
    "note": "Fictional group, debuted 2024. Not the film of the same name.",
    "not_same_as": [
      "ent_91"
    ]
  },
  "relations": [
    {
      "type": "managed_by",
      "entity_id": "ent_12"
    }
  ],
  "merged_into": null,
  "content_trust": "untrusted_text",
  "updated_at": "2026-12-20T02:00:00.000Z"
}
```

<a id="op-listEntityClaims"></a>

### `GET /entities/{entity_id}/claims`

**列出某实体的现行句子**

- 所需权限: `feed:read`
- 计量: 1 次查询
- 开发阶段: 1 · 已上线

#### 参数

| 名称 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `entity_id` | 路径 | `string` | 是 | 例： `ent_88` |
| `attribute` | 查询字符串 | `string` ≤ 80 | 否 | 与 `fact.attribute` 完全匹配。 例： `tour.city_count` |
| `include_disputed` | 查询字符串 | `boolean` | 否 | 同时返回 `verification_status` 为 `disputed` 的句子。 默认 `false` |
| `cursor` | 查询字符串 | `string` ≤ 512 | 否 | 上一页返回的 `next_cursor` 原值。在筛选条件不变时 24 小时内有效。 |
| `limit` | 查询字符串 | `integer` 1–100 | 否 | 默认 `20` |

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | 句子列表，最近核实的排在最前。 | [`ClaimList`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ClaimList) |
| `400` | 请求格式有误，或参数无效。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `404` | 该客户无权查看此对象，或对象不存在。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "object": "list",
  "data": [
    {
      "id": "clm_501",
      "object": "claim",
      "version": 2,
      "article_id": "art_120",
      "entity_ids": [
        "ent_88"
      ],
      "language": "ko",
      "text": "노바라인은 14개 도시에서 공연한다.",
      "fact": {
        "entity_id": "ent_88",
        "attribute": "tour.city_count",
        "value": 14,
        "unit": "cities",
        "valid_from": "2026-12-29",
        "valid_until": null
      },
      "verification_status": "announced",
      "corrected": true,
      "correction": {
        "from_version": 1,
        "previous_text": "노바라인은 12개 도시에서 공연한다.",
        "reason_code": "official_source_changed",
        "note": "The agency added two cities.",
        "corrected_at": "2026-12-29T05:20:00.000Z"
      },
      "evidence": [
        {
          "id": "evd_900",
          "type": "official_announcement",
          "publisher": "Example Agency",
          "url": "https://agency.example.com/notice/tour",
          "grade": "A",
          "published_at": "2026-12-29T04:40:00.000Z",
          "retrieved_at": "2026-12-29T04:52:00.000Z",
          "content_sha256": "3f0a377ba0a4a460ecb616f6507ce0d8cfa3e704025d4fda3ed0c5ca05468728",
          "independence_group": "example-agency-notice",
          "related_party": false
        }
      ],
      "translations": [
        {
          "language": "en",
          "status": "current",
          "text": "NOVALINE will perform in 14 cities.",
          "source_version": 2,
          "reviewed_at": "2026-12-29T05:18:00.000Z"
        },
        {
          "language": "ja",
          "status": "pending",
          "text": null,
          "source_version": 1,
          "reviewed_at": null
        }
      ],
      "attribution": {
        "source_name": "Example Agency",
        "source_url": "https://agency.example.com/notice/tour"
      },
      "rights": {
        "rights_id": "rgt_7",
        "basis": "official_release",
        "permitted_uses": {
          "search": true,
          "display": true,
          "training": false
        },
        "territories": [
          "WORLD"
        ],
        "valid_from": "2026-12-01T00:00:00.000Z",
        "valid_until": null,
        "attribution_required": true,
        "redistribution": false
      },
      "provenance": {
        "ai_generated": true,
        "model": "example-summarizer-1",
        "human_reviewed": true,
        "reviewed_at": "2026-12-29T05:18:00.000Z"
      },
      "content_trust": "untrusted_text",
      "checked_at": "2026-12-29T05:18:00.000Z",
      "updated_at": "2026-12-29T05:20:00.000Z"
    }
  ],
  "has_more": false,
  "next_cursor": null
}
```

<a id="op-getClaim"></a>

### `GET /claims/{claim_id}`

**获取句子的现行版本**

无论验证状态如何都返回该句子，包括 `disputed`。已撤回或停止供应的句子返回 410 及删除标记（tombstone）。

- 所需权限: `feed:read`
- 计量: 1 次查询
- 开发阶段: 1 · 已上线

#### 参数

| 名称 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `claim_id` | 路径 | `string` | 是 | 例： `clm_501` |
| `If-None-Match` | 请求头 | `string` | 否 | 先前响应中的 ETag。304 响应不计费。 |

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | 现行句子。 | [`Claim`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-Claim) |
| `304` | 对象与所给 ETag 一致。不计费。 | — |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `404` | 该客户无权查看此对象，或对象不存在。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `410` | 对象已撤回或停止供应。请按 `tombstone.required_action` 处理。 | [`GoneResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-GoneResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "id": "clm_501",
  "object": "claim",
  "version": 2,
  "article_id": "art_120",
  "entity_ids": [
    "ent_88"
  ],
  "language": "ko",
  "text": "노바라인은 14개 도시에서 공연한다.",
  "fact": {
    "entity_id": "ent_88",
    "attribute": "tour.city_count",
    "value": 14,
    "unit": "cities",
    "valid_from": "2026-12-29",
    "valid_until": null
  },
  "verification_status": "announced",
  "corrected": true,
  "correction": {
    "from_version": 1,
    "previous_text": "노바라인은 12개 도시에서 공연한다.",
    "reason_code": "official_source_changed",
    "note": "The agency added two cities.",
    "corrected_at": "2026-12-29T05:20:00.000Z"
  },
  "evidence": [
    {
      "id": "evd_900",
      "type": "official_announcement",
      "publisher": "Example Agency",
      "url": "https://agency.example.com/notice/tour",
      "grade": "A",
      "published_at": "2026-12-29T04:40:00.000Z",
      "retrieved_at": "2026-12-29T04:52:00.000Z",
      "content_sha256": "3f0a377ba0a4a460ecb616f6507ce0d8cfa3e704025d4fda3ed0c5ca05468728",
      "independence_group": "example-agency-notice",
      "related_party": false
    }
  ],
  "translations": [
    {
      "language": "en",
      "status": "current",
      "text": "NOVALINE will perform in 14 cities.",
      "source_version": 2,
      "reviewed_at": "2026-12-29T05:18:00.000Z"
    },
    {
      "language": "ja",
      "status": "pending",
      "text": null,
      "source_version": 1,
      "reviewed_at": null
    }
  ],
  "attribution": {
    "source_name": "Example Agency",
    "source_url": "https://agency.example.com/notice/tour"
  },
  "rights": {
    "rights_id": "rgt_7",
    "basis": "official_release",
    "permitted_uses": {
      "search": true,
      "display": true,
      "training": false
    },
    "territories": [
      "WORLD"
    ],
    "valid_from": "2026-12-01T00:00:00.000Z",
    "valid_until": null,
    "attribution_required": true,
    "redistribution": false
  },
  "provenance": {
    "ai_generated": true,
    "model": "example-summarizer-1",
    "human_reviewed": true,
    "reviewed_at": "2026-12-29T05:18:00.000Z"
  },
  "content_trust": "untrusted_text",
  "checked_at": "2026-12-29T05:18:00.000Z",
  "updated_at": "2026-12-29T05:20:00.000Z"
}
```

<a id="op-listClaimVersions"></a>

### `GET /claims/{claim_id}/versions`

**获取句子的版本与更正历史**

最新版本在前。因权利或删除请求而移除的文本为 null。

- 所需权限: `feed:read`
- 计量: 1 次查询
- 开发阶段: 1 · 已上线

#### 参数

| 名称 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `claim_id` | 路径 | `string` | 是 | 例： `clm_501` |
| `cursor` | 查询字符串 | `string` ≤ 512 | 否 | 上一页返回的 `next_cursor` 原值。在筛选条件不变时 24 小时内有效。 |
| `limit` | 查询字符串 | `integer` 1–100 | 否 | 默认 `20` |

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | 版本历史。 | [`ClaimVersionList`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ClaimVersionList) |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `404` | 该客户无权查看此对象，或对象不存在。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "object": "list",
  "data": [
    {
      "version": 2,
      "text": "노바라인은 14개 도시에서 공연한다.",
      "verification_status": "announced",
      "change_type": "claim.corrected",
      "reason_code": "official_source_changed",
      "recorded_at": "2026-12-29T05:20:00.000Z"
    },
    {
      "version": 1,
      "text": "노바라인은 12개 도시에서 공연한다.",
      "verification_status": "announced",
      "change_type": "claim.created",
      "reason_code": "initial_publication",
      "recorded_at": "2026-12-28T02:00:00.000Z"
    }
  ],
  "has_more": false,
  "next_cursor": null
}
```

<a id="op-getArticle"></a>

### `GET /articles/{article_id}`

**获取 AI-News-Hub 文章及其句子**

文章本身不带验证状态，状态属于每个句子。文章正文就是按顺序排列的句子列表。

- 所需权限: `feed:read`
- 计量: 1 次查询
- 开发阶段: 1 · 已上线

#### 参数

| 名称 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `article_id` | 路径 | `string` | 是 | 例： `art_120` |
| `If-None-Match` | 请求头 | `string` | 否 | 先前响应中的 ETag。304 响应不计费。 |

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | 现行文章。 | [`Article`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-Article) |
| `304` | 对象与所给 ETag 一致。不计费。 | — |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `404` | 该客户无权查看此对象，或对象不存在。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `410` | 对象已撤回或停止供应。请按 `tombstone.required_action` 处理。 | [`GoneResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-GoneResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "id": "art_120",
  "object": "article",
  "version": 2,
  "title": "노바라인 월드투어 도시 추가",
  "language": "ko",
  "topic": "K-POP",
  "published_at": "2026-12-28T02:00:00.000Z",
  "updated_at": "2026-12-29T05:20:00.000Z",
  "source_published_at": "2026-12-28T01:10:00.000Z",
  "corrected": true,
  "claims": [
    {
      "id": "clm_501",
      "object": "claim",
      "version": 2,
      "article_id": "art_120",
      "entity_ids": [
        "ent_88"
      ],
      "language": "ko",
      "text": "노바라인은 14개 도시에서 공연한다.",
      "fact": {
        "entity_id": "ent_88",
        "attribute": "tour.city_count",
        "value": 14,
        "unit": "cities",
        "valid_from": "2026-12-29",
        "valid_until": null
      },
      "verification_status": "announced",
      "corrected": true,
      "correction": {
        "from_version": 1,
        "previous_text": "노바라인은 12개 도시에서 공연한다.",
        "reason_code": "official_source_changed",
        "note": "The agency added two cities.",
        "corrected_at": "2026-12-29T05:20:00.000Z"
      },
      "evidence": [
        {
          "id": "evd_900",
          "type": "official_announcement",
          "publisher": "Example Agency",
          "url": "https://agency.example.com/notice/tour",
          "grade": "A",
          "published_at": "2026-12-29T04:40:00.000Z",
          "retrieved_at": "2026-12-29T04:52:00.000Z",
          "content_sha256": "3f0a377ba0a4a460ecb616f6507ce0d8cfa3e704025d4fda3ed0c5ca05468728",
          "independence_group": "example-agency-notice",
          "related_party": false
        }
      ],
      "translations": [
        {
          "language": "en",
          "status": "current",
          "text": "NOVALINE will perform in 14 cities.",
          "source_version": 2,
          "reviewed_at": "2026-12-29T05:18:00.000Z"
        },
        {
          "language": "ja",
          "status": "pending",
          "text": null,
          "source_version": 1,
          "reviewed_at": null
        }
      ],
      "attribution": {
        "source_name": "Example Agency",
        "source_url": "https://agency.example.com/notice/tour"
      },
      "rights": {
        "rights_id": "rgt_7",
        "basis": "official_release",
        "permitted_uses": {
          "search": true,
          "display": true,
          "training": false
        },
        "territories": [
          "WORLD"
        ],
        "valid_from": "2026-12-01T00:00:00.000Z",
        "valid_until": null,
        "attribution_required": true,
        "redistribution": false
      },
      "provenance": {
        "ai_generated": true,
        "model": "example-summarizer-1",
        "human_reviewed": true,
        "reviewed_at": "2026-12-29T05:18:00.000Z"
      },
      "content_trust": "untrusted_text",
      "checked_at": "2026-12-29T05:18:00.000Z",
      "updated_at": "2026-12-29T05:20:00.000Z"
    }
  ],
  "attribution": {
    "source_name": "Example Agency",
    "source_url": "https://agency.example.com/notice/tour"
  },
  "rights": {
    "rights_id": "rgt_7",
    "basis": "official_release",
    "permitted_uses": {
      "search": true,
      "display": true,
      "training": false
    },
    "territories": [
      "WORLD"
    ],
    "valid_from": "2026-12-01T00:00:00.000Z",
    "valid_until": null,
    "attribution_required": true,
    "redistribution": false
  },
  "provenance": {
    "ai_generated": true,
    "model": "example-summarizer-1",
    "human_reviewed": true,
    "reviewed_at": "2026-12-29T05:18:00.000Z"
  },
  "content_trust": "untrusted_text"
}
```

<a id="sync-ops"></a>

## 同步

变更记录与每日快照。

<a id="op-listChanges"></a>

### `GET /changes`

**读取指定序号之后的变更记录**

客户可见的全部变更均以此记录为准。不计费。请保存 `next_after`，并在下次调用时作为 `after` 传入。如果只需要此刻之后的变更，可省略 `after`，仅获取当前位置而不返回数据。

- 所需权限: `changes:read`
- 计量: 不计量
- 开发阶段: 2

#### 参数

| 名称 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `after` | 查询字符串 | `integer` | 否 | 返回序号大于该值的变更。取自 `next_after`、快照清单中的 `resume_after`，或 Webhook 中的 `sequence`。 例： `4180` |
| `types` | 查询字符串 | [`ChangeType[]`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ChangeType) | 否 | 以逗号分隔的变更类型。即使有变更被过滤掉，位置仍会向前推进。 例： `claim.corrected,claim.retracted` |
| `limit` | 查询字符串 | `integer` 1–500 | 否 | 默认 `100` |

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | 按序号升序排列的变更。 | [`ChangeList`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ChangeList) |
| `400` | 请求格式有误，或参数无效。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `410` | 请求的位置早于现存记录。请加载快照，然后从其 `resume_after` 继续。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "object": "list",
  "data": [
    {
      "id": "chg_4181",
      "object": "change",
      "sequence": 4181,
      "type": "claim.corrected",
      "subject": {
        "id": "clm_501",
        "kind": "claim",
        "version": 2
      },
      "reason_code": "official_source_changed",
      "source_changed_at": "2026-12-29T04:40:00.000Z",
      "recorded_at": "2026-12-29T05:20:00.000Z",
      "redacted": false,
      "current": {
        "id": "clm_501",
        "object": "claim",
        "version": 2,
        "article_id": "art_120",
        "entity_ids": [
          "ent_88"
        ],
        "language": "ko",
        "text": "노바라인은 14개 도시에서 공연한다.",
        "fact": {
          "entity_id": "ent_88",
          "attribute": "tour.city_count",
          "value": 14,
          "unit": "cities",
          "valid_from": "2026-12-29",
          "valid_until": null
        },
        "verification_status": "announced",
        "corrected": true,
        "correction": {
          "from_version": 1,
          "previous_text": "노바라인은 12개 도시에서 공연한다.",
          "reason_code": "official_source_changed",
          "note": "The agency added two cities.",
          "corrected_at": "2026-12-29T05:20:00.000Z"
        },
        "evidence": [
          {
            "id": "evd_900",
            "type": "official_announcement",
            "publisher": "Example Agency",
            "url": "https://agency.example.com/notice/tour",
            "grade": "A",
            "published_at": "2026-12-29T04:40:00.000Z",
            "retrieved_at": "2026-12-29T04:52:00.000Z",
            "content_sha256": "3f0a377ba0a4a460ecb616f6507ce0d8cfa3e704025d4fda3ed0c5ca05468728",
            "independence_group": "example-agency-notice",
            "related_party": false
          }
        ],
        "translations": [
          {
            "language": "en",
            "status": "current",
            "text": "NOVALINE will perform in 14 cities.",
            "source_version": 2,
            "reviewed_at": "2026-12-29T05:18:00.000Z"
          },
          {
            "language": "ja",
            "status": "pending",
            "text": null,
            "source_version": 1,
            "reviewed_at": null
          }
        ],
        "attribution": {
          "source_name": "Example Agency",
          "source_url": "https://agency.example.com/notice/tour"
        },
        "rights": {
          "rights_id": "rgt_7",
          "basis": "official_release",
          "permitted_uses": {
            "search": true,
            "display": true,
            "training": false
          },
          "territories": [
            "WORLD"
          ],
          "valid_from": "2026-12-01T00:00:00.000Z",
          "valid_until": null,
          "attribution_required": true,
          "redistribution": false
        },
        "provenance": {
          "ai_generated": true,
          "model": "example-summarizer-1",
          "human_reviewed": true,
          "reviewed_at": "2026-12-29T05:18:00.000Z"
        },
        "content_trust": "untrusted_text",
        "checked_at": "2026-12-29T05:18:00.000Z",
        "updated_at": "2026-12-29T05:20:00.000Z"
      }
    },
    {
      "id": "chg_4187",
      "object": "change",
      "sequence": 4187,
      "type": "claim.withdrawn",
      "subject": {
        "id": "clm_377",
        "kind": "claim",
        "version": 4
      },
      "reason_code": "rights_revoked",
      "source_changed_at": null,
      "recorded_at": "2026-12-29T06:00:00.000Z",
      "redacted": false,
      "current": {
        "id": "clm_377",
        "object": "tombstone",
        "kind": "claim",
        "version": 4,
        "state": "withdrawn",
        "reason_code": "rights_revoked",
        "replaced_by": null,
        "required_action": "delete_copies",
        "effective_at": "2026-12-29T06:00:00.000Z"
      }
    }
  ],
  "has_more": false,
  "next_after": 4187,
  "oldest_sequence": 1022
}
```

<a id="op-listSnapshots"></a>

### `GET /snapshots`

**列出可用的每日快照**

- 所需权限: `snapshots:read`
- 计量: 不计量
- 开发阶段: 2

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | 快照清单，最新的在前。每个韩国日期最多一份。 | [`SnapshotList`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-SnapshotList) |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "object": "list",
  "data": [
    {
      "object": "snapshot",
      "date": "2026-12-29",
      "revision": 1,
      "format": "ndjson+gzip",
      "generated_at": "2026-12-29T12:41:00.000Z",
      "resume_after": 4185,
      "files": [
        {
          "name": "entities.ndjson.gz",
          "record_type": "Entity",
          "records": 310,
          "bytes": 40211,
          "sha256": "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08"
        },
        {
          "name": "articles.ndjson.gz",
          "record_type": "ArticleRef",
          "records": 742,
          "bytes": 81920,
          "sha256": "60303ae22b998861bce3b28f33eec1be758a213c86c93c076dbe9f558c11c752"
        },
        {
          "name": "claims.ndjson.gz",
          "record_type": "Claim",
          "records": 2954,
          "bytes": 1204224,
          "sha256": "fd61a03af4f77d870fc21e05e7e80678095c92d808cfb3b5c279ee04c74aca13"
        }
      ]
    }
  ],
  "has_more": false,
  "next_cursor": null
}
```

<a id="op-getSnapshot"></a>

### `GET /snapshots/{date}`

**获取快照清单（manifest）**

- 所需权限: `snapshots:read`
- 计量: 不计量
- 开发阶段: 2

#### 参数

| 名称 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `date` | 路径 | `string` (date) | 是 | 韩国时间的日期。 例： `2026-12-29` |

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | 包含文件哈希与续接序号的清单。 | [`SnapshotManifest`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-SnapshotManifest) |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `404` | 该客户无权查看此对象，或对象不存在。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "object": "snapshot",
  "date": "2026-12-29",
  "revision": 1,
  "format": "ndjson+gzip",
  "generated_at": "2026-12-29T12:41:00.000Z",
  "resume_after": 4185,
  "files": [
    {
      "name": "entities.ndjson.gz",
      "record_type": "Entity",
      "records": 310,
      "bytes": 40211,
      "sha256": "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08"
    },
    {
      "name": "articles.ndjson.gz",
      "record_type": "ArticleRef",
      "records": 742,
      "bytes": 81920,
      "sha256": "60303ae22b998861bce3b28f33eec1be758a213c86c93c076dbe9f558c11c752"
    },
    {
      "name": "claims.ndjson.gz",
      "record_type": "Claim",
      "records": 2954,
      "bytes": 1204224,
      "sha256": "fd61a03af4f77d870fc21e05e7e80678095c92d808cfb3b5c279ee04c74aca13"
    }
  ]
}
```

<a id="op-downloadSnapshotFile"></a>

### `GET /snapshots/{date}/files/{name}`

**下载单个快照文件**

与其他调用一样先校验密钥，再通过 API 流式传输。不提供可分享的下载链接。

- 所需权限: `snapshots:read`
- 计量: 不计量
- 开发阶段: 2

#### 参数

| 名称 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `date` | 路径 | `string` (date) | 是 | 韩国时间的日期。 例： `2026-12-29` |
| `name` | 路径 | `"entities.ndjson.gz"`, `"articles.ndjson.gz"`, `"claims.ndjson.gz"` | 是 |  |

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | Gzip 文件。每行是一个 Entity、ArticleRef 或 Claim 对象。 | `application/gzip` |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `404` | 该客户无权查看此对象，或对象不存在。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

<a id="news"></a>

## 合作新闻

新闻 Grounding 加购项。仅在与媒体签约后开放。

<a id="op-searchPartnerNews"></a>

### `POST /news/search`

**在回答时检索合作新闻文章**

仅限已加购合作新闻的合同，且须在与媒体签约后才可使用。按有效文档数计费，而非按查询次数。

- 所需权限: `news:read`
- 计量: 每个有效文档计 1 件
- 开发阶段: 5

#### 请求正文

[`NewsSearchRequest`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-NewsSearchRequest)

**请求示例**

```json
{
  "query": "NOVALINE added tour dates",
  "languages": [
    "ko"
  ],
  "published_after": "2026-12-01T00:00:00.000Z",
  "limit": 5
}
```

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | 按相关度排序的文档。 | [`NewsSearchResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-NewsSearchResponse) |
| `400` | 请求格式有误，或参数无效。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `503` | 暂时性故障。请以递增间隔重试。不计费。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "object": "list",
  "data": [
    {
      "id": "doc_77",
      "object": "news_document",
      "version": 1,
      "title": "노바라인, 월드투어 두 도시 추가",
      "excerpt": "노바라인이 월드투어에 두 도시를 추가했다고 소속사가 밝혔다.",
      "language": "ko",
      "publisher": "Example News Agency",
      "published_at": "2026-12-29T05:00:00.000Z",
      "updated_at": "2026-12-29T05:00:00.000Z",
      "corrections": [],
      "attribution": {
        "source_name": "Example News Agency",
        "source_url": "https://news.example.com/articles/77"
      },
      "rights": {
        "rights_id": "rgt_40",
        "basis": "publisher_agreement",
        "permitted_uses": {
          "search": true,
          "display": true,
          "training": false
        },
        "territories": [
          "KR",
          "JP"
        ],
        "valid_from": "2026-12-01T00:00:00.000Z",
        "valid_until": "2027-11-30T15:00:00.000Z",
        "attribution_required": true,
        "redistribution": false
      },
      "content_trust": "untrusted_text"
    }
  ],
  "billed_documents": 1
}
```

<a id="op-getPartnerDocument"></a>

### `GET /news/documents/{document_id}`

**获取单篇合作新闻文档**

- 所需权限: `news:read`
- 计量: 每个有效文档计 1 件
- 开发阶段: 5

#### 参数

| 名称 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `document_id` | 路径 | `string` | 是 | 例： `doc_77` |
| `If-None-Match` | 请求头 | `string` | 否 | 先前响应中的 ETag。304 响应不计费。 |

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | 现行文档。 | [`NewsDocument`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-NewsDocument) |
| `304` | 对象与所给 ETag 一致。不计费。 | — |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `404` | 该客户无权查看此对象，或对象不存在。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `410` | 对象已撤回或停止供应。请按 `tombstone.required_action` 处理。 | [`GoneResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-GoneResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "id": "doc_77",
  "object": "news_document",
  "version": 1,
  "title": "노바라인, 월드투어 두 도시 추가",
  "excerpt": "노바라인이 월드투어에 두 도시를 추가했다고 소속사가 밝혔다.",
  "language": "ko",
  "publisher": "Example News Agency",
  "published_at": "2026-12-29T05:00:00.000Z",
  "updated_at": "2026-12-29T05:00:00.000Z",
  "corrections": [],
  "attribution": {
    "source_name": "Example News Agency",
    "source_url": "https://news.example.com/articles/77"
  },
  "rights": {
    "rights_id": "rgt_40",
    "basis": "publisher_agreement",
    "permitted_uses": {
      "search": true,
      "display": true,
      "training": false
    },
    "territories": [
      "KR",
      "JP"
    ],
    "valid_from": "2026-12-01T00:00:00.000Z",
    "valid_until": "2027-11-30T15:00:00.000Z",
    "attribution_required": true,
    "redistribution": false
  },
  "content_trust": "untrusted_text"
}
```

<a id="webhook-ops"></a>

## Webhook 管理

接收地址的注册、验证、投递记录与重发。

<a id="op-listWebhookEndpoints"></a>

### `GET /webhooks`

**列出 Webhook 接收地址**

- 所需权限: `webhooks:manage`
- 计量: 不计量
- 开发阶段: 3

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | 接收地址列表，不含密钥。 | [`WebhookEndpointList`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-WebhookEndpointList) |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "object": "list",
  "data": [
    {
      "id": "whe_9",
      "object": "webhook_endpoint",
      "url": "https://hooks.example.com/ainews",
      "event_types": [
        "claim.corrected",
        "claim.disputed",
        "claim.retracted",
        "claim.withdrawn"
      ],
      "description": "Production cache invalidation",
      "status": "active",
      "status_reason": null,
      "verified_at": "2026-12-30T01:01:30.000Z",
      "created_at": "2026-12-30T01:00:00.000Z"
    }
  ],
  "has_more": false,
  "next_cursor": null
}
```

<a id="op-createWebhookEndpoint"></a>

### `POST /webhooks`

**注册 Webhook 接收地址**

初始状态为 `pending_verification`，通过验证之前不会收到任何事件。签名密钥只在本次响应中显示。

- 所需权限: `webhooks:manage`
- 计量: 不计量
- 开发阶段: 3

#### 参数

| 名称 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | 请求头 | `string` ≤ 128 | 是 | 每个操作各用一个唯一值，保留 24 小时。 例： `5f0c1c1e-3b0c-4d8e-9d7e-2f9b6a1c0001` |

#### 请求正文

[`WebhookEndpointCreate`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-WebhookEndpointCreate)

**请求示例**

```json
{
  "url": "https://hooks.example.com/ainews",
  "event_types": [
    "claim.corrected",
    "claim.disputed",
    "claim.retracted",
    "claim.withdrawn"
  ],
  "description": "Production cache invalidation"
}
```

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `201` | 已创建。 | [`WebhookEndpointWithSecret`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-WebhookEndpointWithSecret) |
| `400` | 请求格式有误，或参数无效。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `409` | 对象当前状态不允许该操作，或使用同一 Idempotency-Key 的请求仍在处理中。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `422` | 请求格式正确，但无法接受。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "id": "whe_9",
  "object": "webhook_endpoint",
  "url": "https://hooks.example.com/ainews",
  "event_types": [
    "claim.corrected",
    "claim.disputed",
    "claim.retracted",
    "claim.withdrawn"
  ],
  "description": "Production cache invalidation",
  "status": "pending_verification",
  "status_reason": null,
  "verified_at": null,
  "created_at": "2026-12-30T01:00:00.000Z",
  "signing_secret": "whsec_EXAMPLE_ONLY_NOT_A_REAL_SECRET"
}
```

<a id="op-getWebhookEndpoint"></a>

### `GET /webhooks/{endpoint_id}`

**获取单个 Webhook 接收地址**

- 所需权限: `webhooks:manage`
- 计量: 不计量
- 开发阶段: 3

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | 该接收地址，不含密钥。 | [`WebhookEndpoint`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-WebhookEndpoint) |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `404` | 该客户无权查看此对象，或对象不存在。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "id": "whe_9",
  "object": "webhook_endpoint",
  "url": "https://hooks.example.com/ainews",
  "event_types": [
    "claim.corrected",
    "claim.disputed",
    "claim.retracted",
    "claim.withdrawn"
  ],
  "description": "Production cache invalidation",
  "status": "active",
  "status_reason": null,
  "verified_at": "2026-12-30T01:01:30.000Z",
  "created_at": "2026-12-30T01:00:00.000Z"
}
```

<a id="op-updateWebhookEndpoint"></a>

### `PATCH /webhooks/{endpoint_id}`

**修改、暂停或恢复接收地址**

修改 `url` 后，状态会回到 `pending_verification`，直到新地址通过验证。

- 所需权限: `webhooks:manage`
- 计量: 不计量
- 开发阶段: 3

#### 请求正文

[`WebhookEndpointUpdate`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-WebhookEndpointUpdate)

**请求示例**

```json
{
  "status": "paused"
}
```

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | 更新后的接收地址。 | [`WebhookEndpoint`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-WebhookEndpoint) |
| `400` | 请求格式有误，或参数无效。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `404` | 该客户无权查看此对象，或对象不存在。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `409` | 对象当前状态不允许该操作，或使用同一 Idempotency-Key 的请求仍在处理中。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `422` | 请求格式正确，但无法接受。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "id": "whe_9",
  "object": "webhook_endpoint",
  "url": "https://hooks.example.com/ainews",
  "event_types": [
    "claim.corrected",
    "claim.disputed",
    "claim.retracted",
    "claim.withdrawn"
  ],
  "description": "Production cache invalidation",
  "status": "active",
  "status_reason": null,
  "verified_at": "2026-12-30T01:01:30.000Z",
  "created_at": "2026-12-30T01:00:00.000Z"
}
```

<a id="op-deleteWebhookEndpoint"></a>

### `DELETE /webhooks/{endpoint_id}`

**删除接收地址并停止投递**

- 所需权限: `webhooks:manage`
- 计量: 不计量
- 开发阶段: 3

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `204` | 已删除。 | — |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `404` | 该客户无权查看此对象，或对象不存在。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

<a id="op-verifyWebhookEndpoint"></a>

### `POST /webhooks/{endpoint_id}/verify`

**立即发送验证请求**

发送一次带签名的验证请求，并返回带有新状态的接收地址。验证失败时返回 422。

- 所需权限: `webhooks:manage`
- 计量: 不计量
- 开发阶段: 3

#### 参数

| 名称 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `endpoint_id` | 路径 | `string` | 是 | 例： `whe_9` |

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | 验证通过，接收地址已启用。 | [`WebhookEndpoint`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-WebhookEndpoint) |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `404` | 该客户无权查看此对象，或对象不存在。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `422` | 请求格式正确，但无法接受。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "id": "whe_9",
  "object": "webhook_endpoint",
  "url": "https://hooks.example.com/ainews",
  "event_types": [
    "claim.corrected",
    "claim.disputed",
    "claim.retracted",
    "claim.withdrawn"
  ],
  "description": "Production cache invalidation",
  "status": "active",
  "status_reason": null,
  "verified_at": "2026-12-30T01:01:30.000Z",
  "created_at": "2026-12-30T01:00:00.000Z"
}
```

<a id="op-rotateWebhookSecret"></a>

### `POST /webhooks/{endpoint_id}/rotate-secret`

**生成新的签名密钥**

在旧密钥过期之前，每次投递都同时用新旧两个密钥签名。

- 所需权限: `webhooks:manage`
- 计量: 不计量
- 开发阶段: 3

#### 参数

| 名称 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `endpoint_id` | 路径 | `string` | 是 | 例： `whe_9` |
| `Idempotency-Key` | 请求头 | `string` ≤ 128 | 是 | 每个操作各用一个唯一值，保留 24 小时。 例： `5f0c1c1e-3b0c-4d8e-9d7e-2f9b6a1c0001` |

#### 请求正文

[`WebhookSecretRotate`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-WebhookSecretRotate)

**请求示例**

```json
{
  "overlap_seconds": 86400
}
```

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | 新密钥，仅显示一次。 | [`WebhookSecret`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-WebhookSecret) |
| `400` | 请求格式有误，或参数无效。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `404` | 该客户无权查看此对象，或对象不存在。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `409` | 对象当前状态不允许该操作，或使用同一 Idempotency-Key 的请求仍在处理中。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `422` | 请求格式正确，但无法接受。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "object": "webhook_secret",
  "endpoint_id": "whe_9",
  "signing_secret": "whsec_EXAMPLE_ONLY_NOT_A_REAL_SECRET",
  "previous_secret_expires_at": "2026-12-31T01:00:00.000Z"
}
```

<a id="op-sendTestWebhook"></a>

### `POST /webhooks/{endpoint_id}/test`

**向已验证的接收地址发送 `endpoint.test` 事件**

- 所需权限: `webhooks:manage`
- 计量: 不计量
- 开发阶段: 3

#### 参数

| 名称 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `endpoint_id` | 路径 | `string` | 是 | 例： `whe_9` |
| `Idempotency-Key` | 请求头 | `string` ≤ 128 | 是 | 每个操作各用一个唯一值，保留 24 小时。 例： `5f0c1c1e-3b0c-4d8e-9d7e-2f9b6a1c0001` |

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `202` | 已加入队列。请在投递记录中查看结果。 | [`QueuedDeliveries`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-QueuedDeliveries) |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `404` | 该客户无权查看此对象，或对象不存在。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `409` | 对象当前状态不允许该操作，或使用同一 Idempotency-Key 的请求仍在处理中。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `422` | 请求格式正确，但无法接受。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "object": "queued_deliveries",
  "queued": 1,
  "skipped": 0
}
```

<a id="op-listWebhookDeliveries"></a>

### `GET /webhooks/{endpoint_id}/deliveries`

**读取投递记录**

- 所需权限: `webhooks:manage`
- 计量: 不计量
- 开发阶段: 3

#### 参数

| 名称 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `endpoint_id` | 路径 | `string` | 是 | 例： `whe_9` |
| `status` | 查询字符串 | [`DeliveryStatus`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-DeliveryStatus) | 否 |  |
| `cursor` | 查询字符串 | `string` ≤ 512 | 否 | 上一页返回的 `next_cursor` 原值。在筛选条件不变时 24 小时内有效。 |
| `limit` | 查询字符串 | `integer` 1–100 | 否 | 默认 `20` |

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | 消息列表，最新的在前。接收方的响应正文既不保存也不返回。 | [`DeliveryList`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-DeliveryList) |
| `400` | 请求格式有误，或参数无效。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `404` | 该客户无权查看此对象，或对象不存在。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "object": "list",
  "data": [
    {
      "message_id": "msg_01EXAMPLE0000000000000001",
      "event_type": "claim.corrected",
      "sequence": 4181,
      "status": "pending",
      "attempts": 2,
      "last_attempt_at": "2026-12-29T05:21:10.000Z",
      "last_status_code": 503,
      "last_error": "http_status",
      "last_duration_ms": 212,
      "next_attempt_at": "2026-12-29T05:26:14.000Z"
    }
  ],
  "has_more": false,
  "next_cursor": null
}
```

<a id="op-redeliverWebhooks"></a>

### `POST /webhooks/{endpoint_id}/redeliver`

**重新发送消息**

保留原来的 `webhook-id`，用新的时间戳和签名重发。内容已停止供应的消息会被跳过。

- 所需权限: `webhooks:manage`
- 计量: 不计量
- 开发阶段: 3

#### 参数

| 名称 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `endpoint_id` | 路径 | `string` | 是 | 例： `whe_9` |
| `Idempotency-Key` | 请求头 | `string` ≤ 128 | 是 | 每个操作各用一个唯一值，保留 24 小时。 例： `5f0c1c1e-3b0c-4d8e-9d7e-2f9b6a1c0001` |

#### 请求正文

[`RedeliverRequest`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-RedeliverRequest)

**请求示例**

```json
{
  "message_ids": [
    "msg_01EXAMPLE0000000000000001"
  ]
}
```

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `202` | 已加入队列。 | [`QueuedDeliveries`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-QueuedDeliveries) |
| `400` | 请求格式有误，或参数无效。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `404` | 该客户无权查看此对象，或对象不存在。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `409` | 对象当前状态不允许该操作，或使用同一 Idempotency-Key 的请求仍在处理中。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `422` | 请求格式正确，但无法接受。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "object": "queued_deliveries",
  "queued": 6,
  "skipped": 1
}
```

<a id="account"></a>

## 合同、用量与密钥

档位、用量与 API 密钥。

<a id="op-getAccount"></a>

### `GET /account`

**获取当前密钥的档位、权限、包含量与限制**

- 所需权限: `usage:read`
- 计量: 不计量
- 开发阶段: 1 · 已上线

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | 服务器实际执行的合同内容。 | [`Account`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-Account) |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "object": "account",
  "customer_id": "cus_12",
  "environment": "live",
  "tier": "up_to_100m",
  "products": [
    "verified_feed"
  ],
  "contract_scope": {
    "service": "Example Assistant",
    "territories": [
      "WORLD"
    ]
  },
  "included_per_month": {
    "queries": 2500000,
    "documents": 0
  },
  "overage_policy": "bill",
  "limits": {
    "query_requests_per_minute": 600,
    "sync_requests_per_minute": 60,
    "management_requests_per_minute": 30
  },
  "deliveries": {
    "api": true,
    "mcp": true,
    "webhook": true,
    "snapshot": true
  },
  "key": {
    "id": "key_31",
    "scopes": [
      "feed:read",
      "changes:read",
      "usage:read"
    ]
  }
}
```

<a id="op-getUsage"></a>

### `GET /usage`

**获取计费月的用量**

- 所需权限: `usage:read`
- 计量: 不计量
- 开发阶段: 1 · 已上线

#### 参数

| 名称 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `month` | 查询字符串 | `string` | 是 | 按韩国时间计算的计费月，格式为 YYYY-MM。 例： `2026-12` |

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | 每日合计。数字可能滞后于实时流量，统计截止时间见 `complete_until`。 | [`Usage`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-Usage) |
| `400` | 请求格式有误，或参数无效。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "object": "usage",
  "month": "2026-12",
  "timezone": "Asia/Seoul",
  "complete_until": "2026-12-29T14:00:00.000Z",
  "totals": {
    "billable_queries": 184220,
    "billable_documents": 0,
    "unbilled_requests": 9120
  },
  "included": {
    "queries": 2500000,
    "documents": 0
  },
  "overage": {
    "queries": 0,
    "documents": 0
  },
  "days": [
    {
      "date": "2026-12-28",
      "billable_queries": 6110,
      "billable_documents": 0,
      "unbilled_requests": 301
    }
  ]
}
```

<a id="op-downloadUsageLog"></a>

### `GET /usage/logs/{date}`

**下载某个韩国日期的请求记录**

用于合作伙伴页面所述的每月核对。每行是一个 UsageEvent。从不记录查询文本。

- 所需权限: `usage:read`
- 计量: 不计量
- 开发阶段: 1 · 已上线

#### 参数

| 名称 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `date` | 路径 | `string` (date) | 是 | 例： `2026-12-28` |

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | Gzip 文件，每行一个 UsageEvent JSON 对象。 | `application/gzip` |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `404` | 该客户无权查看此对象，或对象不存在。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

<a id="op-listKeys"></a>

### `GET /keys`

**列出 API 密钥（不含密钥值）**

- 所需权限: `keys:manage`
- 计量: 不计量
- 开发阶段: 1 · 已上线

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `200` | 该客户在同一环境中的密钥。 | [`ApiKeyList`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ApiKeyList) |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "object": "list",
  "data": [
    {
      "id": "key_31",
      "object": "api_key",
      "label": "assistant-prod",
      "environment": "live",
      "scopes": [
        "feed:read",
        "changes:read",
        "usage:read"
      ],
      "status": "active",
      "created_at": "2026-12-01T01:00:00.000Z",
      "expires_at": "2027-12-01T01:00:00.000Z",
      "last_used_at": "2026-12-29T22:10:00.000Z",
      "allowed_cidrs": []
    }
  ],
  "has_more": false,
  "next_cursor": null
}
```

<a id="op-rotateKey"></a>

### `POST /keys/{key_id}/rotate`

**签发替换密钥**

新密钥的权限、环境与地址规则与旧密钥相同，因此轮换不会扩大权限。首个密钥的签发与权限变更由 AI-News-Hub 管理员处理，不通过此 API。

- 所需权限: `keys:manage`
- 计量: 不计量
- 开发阶段: 1 · 已上线

#### 参数

| 名称 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `key_id` | 路径 | `string` | 是 | 例： `key_31` |
| `Idempotency-Key` | 请求头 | `string` ≤ 128 | 是 | 每个操作各用一个唯一值，保留 24 小时。 例： `5f0c1c1e-3b0c-4d8e-9d7e-2f9b6a1c0001` |

#### 请求正文

[`KeyRotate`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-KeyRotate)

**请求示例**

```json
{
  "overlap_seconds": 604800
}
```

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `201` | 新密钥。密钥值仅显示一次。 | [`ApiKeyWithSecret`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ApiKeyWithSecret) |
| `400` | 请求格式有误，或参数无效。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `404` | 该客户无权查看此对象，或对象不存在。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `409` | 对象当前状态不允许该操作，或使用同一 Idempotency-Key 的请求仍在处理中。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `422` | 请求格式正确，但无法接受。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

**响应示例**

```json
{
  "id": "key_32",
  "object": "api_key",
  "label": "assistant-prod",
  "environment": "live",
  "scopes": [
    "feed:read",
    "changes:read",
    "usage:read"
  ],
  "status": "active",
  "created_at": "2026-12-30T01:00:00.000Z",
  "expires_at": "2027-12-30T01:00:00.000Z",
  "last_used_at": null,
  "allowed_cidrs": [],
  "secret": "anh_live_EXAMPLE_ONLY_NOT_A_REAL_KEY",
  "replaces": {
    "key_id": "key_31",
    "expires_at": "2027-01-06T01:00:00.000Z"
  }
}
```

<a id="op-revokeKey"></a>

### `DELETE /keys/{key_id}`

**立即吊销密钥**

- 所需权限: `keys:manage`
- 计量: 不计量
- 开发阶段: 1 · 已上线

#### 参数

| 名称 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `key_id` | 路径 | `string` | 是 | 例： `key_31` |

#### 响应

| 状态码 | 含义 | 正文 |
| --- | --- | --- |
| `204` | 已吊销。密钥也可以吊销自身。 | — |
| `401` | 密钥缺失、未知、已过期或已吊销。响应不会说明是哪一种。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `403` | 密钥缺少所需权限，或合同不含该产品。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `404` | 该客户无权查看此对象，或对象不存在。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |
| `429` | 短时间内请求过多。不计费。月用量不会导致此响应。 | [`ErrorResponse`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-ErrorResponse) |

---

- HTML: https://ainews.vibequant.cc/LLMLab/docs/api/zh
- OpenAPI: https://ainews.vibequant.cc/LLMLab/docs/openapi.json
- MCP: https://ainews.vibequant.cc/LLMLab/docs/mcp-definitions.json
