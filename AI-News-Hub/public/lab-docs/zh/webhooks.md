# Webhook 规范

> **现在即可用正式数据密钥或测试密钥调用。** 检索、实体、句子、文章、账户、用量与密钥地址已上线。签约客户的 anh_live_ 密钥获取已发布的已验证句子，并按其档位的每分钟限制与每月包含量计量；anh_test_ 测试密钥获取虚构数据且不计费。变更记录、快照、Webhook 与 MCP 将按阶段依次开放，并在此标明。示例中的艺人与地址均为虚构。 规范版本 0.3.0，2026年12月30日. 在 API 模拟测试中发送: https://ainews.vibequant.cc/LLMLab/sandbox/zh

将更正与停止供应即时通知客户服务器的 Webhook 的事件、签名校验与重试规则。

<a id="role"></a>

## 作用

[变更记录](https://ainews.vibequant.cc/LLMLab/docs/api/zh.md#sync)出现新条目时，Webhook 会通知客户服务器。格式遵循 [Standard Webhooks 1.0.0](https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md)，可使用现有库校验签名。消息有可能遗漏，因此始终以 `GET /changes` 为准。

<a id="events"></a>

## 事件

| 事件 | 发送时机 |
| --- | --- |
| `claim.created` | 发布了新句子。 |
| `claim.updated` | 措辞、译文、依据或附加信息有变动。 |
| `claim.corrected` | 更正了错误的文本或数值。 |
| `claim.disputed` | 现有依据相互冲突。请勿再当作事实陈述。 |
| `claim.retracted` | 内容有误且无替代。请停止使用。 |
| `claim.withdrawn` | 供应权利已终止或中止。**请删除副本。** |
| `article.published` | 发布了新文章。 |
| `article.updated` | 文章信息有变动。 |
| `article.corrected` | 文章内容有更正。 |
| `article.retracted` | 文章已撤回。其中每个句子也会各发一条事件。 |
| `article.withdrawn` | 文章已停止供应。**请删除副本。** |
| `entity.created` | 新增了实体。 |
| `entity.updated` | 名称、说明或关系有变动。 |
| `entity.merged` | 重复实体已合并。请改用新 ID。 |
| `document.corrected` | 合作新闻文章已更正。仅发送给加购客户。 |
| `document.retracted` | 合作新闻文章已撤回。仅发送给加购客户。 |
| `document.withdrawn` | 合作新闻文章已停止供应。**请删除副本。** |
| `snapshot.ready` | 每日快照已就绪。 |
| `usage.threshold_reached` | 用量超过包含量的 80%、100% 或 120%。 |
| `endpoint.test` | 客户请求了测试发送。 |

- 请务必订阅 `claim.corrected`、`claim.disputed`、`claim.retracted` 与 `claim.withdrawn`。
- 请忽略不认识的事件类型，今后可能新增。

<a id="message"></a>

## 消息格式

正文由 `type`、`timestamp` 与 `data` 组成。变更事件的 `data` 为 `GET /changes` 返回的 [`Change`](https://ainews.vibequant.cc/LLMLab/docs/data/zh.md#type-Change)，另加 `previous_sequence`。正文最大 20 KB，超出时 `current` 为 `null`，请按 ID 读取对象。

| 请求头 | 内容 |
| --- | --- |
| `webhook-id` | 消息编号。重试与重发时保持不变，可用于去重 |
| `webhook-timestamp` | 本次尝试的时间，单位为 Unix 秒 |
| `webhook-signature` | 一个或多个以空格分隔的 `v1,<base64>` 值 |

以下为因权利终止而停止供应时发送的消息示例。签名由下方示例密钥实际计算得出。

```http
POST /ainews HTTP/1.1
Host: hooks.example.com
content-type: application/json
webhook-id: msg_01EXAMPLE0000000000000002
webhook-timestamp: 1798524004
webhook-signature: v1,F1NrMUWHBIEejCtvGB/Fj7OkiWL6GY/yFe5SUaGTX7M=

{"type":"claim.withdrawn","timestamp":"2026-12-29T06:00:00.000Z","data":{"id":"chg_4187","object":"change","sequence":4187,"type":"claim.withdrawn","subject":{"id":"clm_377","kind":"claim","version":4},"reason_code":"rights_revoked","source_changed_at":null,"recorded_at":"2026-12-29T06:00:00.000Z","redacted":false,"current":{"id":"clm_377","object":"tombstone","kind":"claim","version":4,"state":"withdrawn","reason_code":"rights_revoked","replaced_by":null,"required_action":"delete_copies","effective_at":"2026-12-29T06:00:00.000Z"},"previous_sequence":4181}}
```

示例密钥：`whsec_ZXhhbXBsZS1zZWNyZXQtbm90LWZvci1wcm9kdWN0aW9u`

服务事件不属于变更记录，其 `data` 如下。

| 事件 | `data` 的字段 |
| --- | --- |
| `snapshot.ready` | `date`, `revision`, `resume_after` |
| `usage.threshold_reached` | `month`, `unit`, `threshold_percent`, `used`, `included` |
| `endpoint.test` | `endpoint_id` |

<a id="signature"></a>

## 校验签名

签名是将 `webhook-id`、`webhook-timestamp` 与原始正文以英文句点连接后计算的 HMAC-SHA256。所用密钥为 `whsec_` 之后部分经 base64 解码所得的值。

1. 在解析为 JSON 之前，用**原始正文**校验签名。
2. 使用恒定时间函数进行比较。
3. 时间相差超过 5 分钟时拒绝。
4. 将 `webhook-id` 至少保存 7 天，跳过重复编号。

```js
import { createHmac, timingSafeEqual } from 'node:crypto';

export function verifyWebhook(rawBody, headers, secrets, now = Date.now()) {
  const id = headers['webhook-id'], ts = headers['webhook-timestamp'];
  if (!id || !/^\d+$/.test(ts ?? '') || Math.abs(now / 1000 - Number(ts)) > 300) return false;
  const received = (headers['webhook-signature'] ?? '').split(' ')
    .filter(s => s.startsWith('v1,')).map(s => Buffer.from(s.slice(3), 'base64'));
  return secrets.some(secret => {
    const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
    const expected = createHmac('sha256', key).update(`${id}.${ts}.`).update(rawBody).digest();
    return received.some(sig => sig.length === expected.length && timingSafeEqual(sig, expected));
  });
}
```

每个接收地址使用各自的密钥，仅在注册或轮换时显示一次。轮换后，在设定期间内（最长 7 天）会同时用两个密钥签名，任一签名匹配即可接受。

<a id="registration"></a>

## 注册与验证接收地址

1. 通过 `POST /webhooks` 注册 URL 与事件类型后，会收到密钥，状态为 `pending_verification`。
2. 在服务器上安装密钥，然后调用 `POST /webhooks/{endpoint_id}/verify`。
3. 我方发送带有 `webhook-challenge` 请求头的签名请求，该请求不含事件。
4. 返回 `2xx` 状态，并在 `webhook-challenge-response` 响应头中填入按下述方式计算的值。
5. 值正确时状态变为 `active`，并开始发送事件。

```text
verification_key = HMAC-SHA256(key = decoded secret, message = "wev-v1")
response         = "v1," + base64(HMAC-SHA256(key = verification_key, message = challenge header as received))
```

原样返回所收到的值不予认可。更改 URL 后须重新验证，此外每 30 天重复验证一次。每位客户最多可注册 10 个接收地址。

<a id="url-rules"></a>

### 可用的地址

- 需要 `https`、443 端口、公开域名与有效的公开证书。
- 拒绝 IP 地址、内部网络名称以及包含用户信息的 URL。
- 不跟随重定向，并视为失败。
- 没有固定的发送地址。请通过签名而非 IP 确认发送方。

<a id="retries"></a>

## 重试

15 秒内返回 `2xx` 即为成功。请先保存消息并应答，再进行处理。失败的消息最多尝试 10 次，每次等待时间会随机增加至多 20%。

| 尝试 | 距上次尝试的间隔 |
| --- | --- |
| 1 | 0 秒 |
| 2 | 5 秒 |
| 3 | 5 分钟 |
| 4 | 30 分钟 |
| 5 | 2 小时 |
| 6 | 5 小时 |
| 7 | 10 小时 |
| 8 | 14 小时 |
| 9 | 20 小时 |
| 10 | 24 小时 |

| 应答 | 处理 |
| --- | --- |
| `410` | 立即停用接收地址 |
| `429`、`503` 且带有 `Retry-After` | 按其等待，最长 24 小时 |
| 其他应答 | 按上表重试 |

连续 5 天没有一次成功时，将停用接收地址并以电子邮件通知。请通过 `GET /changes` 补齐遗漏的变更。

<a id="order"></a>

## 顺序与遗漏

同一消息可能到达两次，也可能乱序到达。

- 仅当 `subject.version` 高于已保存的版本时才应用。
- 如果从未收到 `previous_sequence` 所指的消息，请等待 10 分钟。仍未到达时，用 `GET /changes` 确认。
- 即使看似正常，也请每天与 `GET /changes` 核对一次。

<a id="redelivery"></a>

## 重新发送

向 `POST /webhooks/{endpoint_id}/redeliver` 传入 `message_ids`（最多 100 个）或 `after_sequence` 即可重发，范围为最近 30 天。`webhook-id` 与正文保持不变，时间戳和签名重新生成。其间已停止供应的内容不会发送。

<a id="management"></a>

## 管理端点

均需要 `webhooks:manage` 权限。

| 方法与路径 | 用途 | 所需权限 | 计量 | 开发阶段 |
| --- | --- | --- | --- | --- |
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

---

- HTML: https://ainews.vibequant.cc/LLMLab/docs/webhooks/zh
- OpenAPI: https://ainews.vibequant.cc/LLMLab/docs/openapi.json
- MCP: https://ainews.vibequant.cc/LLMLab/docs/mcp-definitions.json
