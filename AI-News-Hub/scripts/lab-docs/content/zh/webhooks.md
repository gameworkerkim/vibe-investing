title: Webhook 规范
description: 将更正与停止供应即时通知客户服务器的 Webhook 的事件、签名校验与重试规则。
nav: Webhook
---
## 作用 {#role}

[变更记录](doc:api#sync)出现新条目时，Webhook 会通知客户服务器。格式遵循 [Standard Webhooks 1.0.0](https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md)，可使用现有库校验签名。消息有可能遗漏，因此始终以 `GET /changes` 为准。

## 事件 {#events}

{{events}}

- 请务必订阅 `claim.corrected`、`claim.disputed`、`claim.retracted` 与 `claim.withdrawn`。
- 请忽略不认识的事件类型，今后可能新增。

## 消息格式 {#message}

正文由 `type`、`timestamp` 与 `data` 组成。变更事件的 `data` 为 `GET /changes` 返回的 [`Change`](doc:data#type-Change)，另加 `previous_sequence`。正文最大 20 KB，超出时 `current` 为 `null`，请按 ID 读取对象。

| 请求头 | 内容 |
|---|---|
| `webhook-id` | 消息编号。重试与重发时保持不变，可用于去重 |
| `webhook-timestamp` | 本次尝试的时间，单位为 Unix 秒 |
| `webhook-signature` | 一个或多个以空格分隔的 `v1,<base64>` 值 |

以下为因权利终止而停止供应时发送的消息示例。签名由下方示例密钥实际计算得出。

{{code:WEBHOOKS.md:http}}

示例密钥：`whsec_ZXhhbXBsZS1zZWNyZXQtbm90LWZvci1wcm9kdWN0aW9u`

服务事件不属于变更记录，其 `data` 如下。

{{service-events}}

## 校验签名 {#signature}

签名是将 `webhook-id`、`webhook-timestamp` 与原始正文以英文句点连接后计算的 HMAC-SHA256。所用密钥为 `whsec_` 之后部分经 base64 解码所得的值。

1. 在解析为 JSON 之前，用**原始正文**校验签名。
2. 使用恒定时间函数进行比较。
3. 时间相差超过 5 分钟时拒绝。
4. 将 `webhook-id` 至少保存 7 天，跳过重复编号。

{{code:WEBHOOKS.md:js}}

每个接收地址使用各自的密钥，仅在注册或轮换时显示一次。轮换后，在设定期间内（最长 7 天）会同时用两个密钥签名，任一签名匹配即可接受。

## 注册与验证接收地址 {#registration}

1. 通过 `POST /webhooks` 注册 URL 与事件类型后，会收到密钥，状态为 `pending_verification`。
2. 在服务器上安装密钥，然后调用 `POST /webhooks/{endpoint_id}/verify`。
3. 我方发送带有 `webhook-challenge` 请求头的签名请求，该请求不含事件。
4. 返回 `2xx` 状态，并在 `webhook-challenge-response` 响应头中填入按下述方式计算的值。
5. 值正确时状态变为 `active`，并开始发送事件。

{{code:WEBHOOKS.md:text}}

原样返回所收到的值不予认可。更改 URL 后须重新验证，此外每 30 天重复验证一次。每位客户最多可注册 10 个接收地址。

### 可用的地址 {#url-rules}

- 需要 `https`、443 端口、公开域名与有效的公开证书。
- 拒绝 IP 地址、内部网络名称以及包含用户信息的 URL。
- 不跟随重定向，并视为失败。
- 没有固定的发送地址。请通过签名而非 IP 确认发送方。

## 重试 {#retries}

15 秒内返回 `2xx` 即为成功。请先保存消息并应答，再进行处理。失败的消息最多尝试 10 次，每次等待时间会随机增加至多 20%。

{{retries}}

| 应答 | 处理 |
|---|---|
| `410` | 立即停用接收地址 |
| `429`、`503` 且带有 `Retry-After` | 按其等待，最长 24 小时 |
| 其他应答 | 按上表重试 |

连续 5 天没有一次成功时，将停用接收地址并以电子邮件通知。请通过 `GET /changes` 补齐遗漏的变更。

## 顺序与遗漏 {#order}

同一消息可能到达两次，也可能乱序到达。

- 仅当 `subject.version` 高于已保存的版本时才应用。
- 如果从未收到 `previous_sequence` 所指的消息，请等待 10 分钟。仍未到达时，用 `GET /changes` 确认。
- 即使看似正常，也请每天与 `GET /changes` 核对一次。

## 重新发送 {#redelivery}

向 `POST /webhooks/{endpoint_id}/redeliver` 传入 `message_ids`（最多 100 个）或 `after_sequence` 即可重发，范围为最近 30 天。`webhook-id` 与正文保持不变，时间戳和签名重新生成。其间已停止供应的内容不会发送。

## 管理端点 {#management}

均需要 `webhooks:manage` 权限。

{{endpoints:Webhooks}}
