title: MCP 服务器规范
description: 只读 MCP 服务器，供 AI 代理以工具方式检索已核实句子并读取变更。
nav: MCP
---
## 连接方式 {#transport}

以现行官方版本 [MCP `2026-07-28`](https://modelcontextprotocol.io/specification/2026-07-28) 为准。该版本没有会话，也没有 `initialize` 步骤，因此每个请求都要携带版本与客户端能力。

| 项目 | 规则 |
|---|---|
| 地址 | `POST https://ainews.vibequant.cc/mcp`（Streamable HTTP）。目前不会响应 |
| 响应 | 单个 `application/json` 正文，不开启事件流 |
| 必需请求头 | `Accept`、`Content-Type`、`MCP-Protocol-Version`、`Mcp-Method`。`tools/call` 与 `resources/read` 还需要 `Mcp-Name` |
| 必需的 `_meta` | `io.modelcontextprotocol/protocolVersion`、`io.modelcontextprotocol/clientCapabilities` |
| 请求正文 | 最大 64 KB |

支持的方法为 `server/discover`、`tools/list`、`tools/call`、`resources/list`、`resources/templates/list` 与 `resources/read`。不提供提示词与订阅功能。跟进变更请使用 `kculture_changes` 或 [Webhook](doc:webhooks)。

## 认证 {#auth}

提案包含两种方式。用量与 API 计入同一合同。

- **OAuth 客户端凭据：** 采用官方扩展 [`io.modelcontextprotocol/oauth-client-credentials`](https://modelcontextprotocol.io/extensions/auth/oauth-client-credentials)。推荐使用签名 JWT（`private_key_jwt`），也可使用 `client_secret_basic`。令牌有效期为 10 分钟。
- **API 密钥：** 只能发送固定请求头的客户端，可将 `anh_live_` 或 `anh_test_` 密钥作为 Bearer 值发送。

令牌权限仅限 `feed:read`、`changes:read` 与 `news:read`。密钥与 Webhook 不能通过 MCP 管理。

## 工具 {#tools}

所有工具均为只读。合同或令牌权限未涵盖的工具不会出现在列表中。服务器发送的工具说明为英文，下表为其译文。

{{tools}}

- 结果位于 `structuredContent`，同时以文本形式发送相同的 JSON，供只读取文本的客户端使用。对象字段与[数据类型](doc:data)一致。
- 没有结果时返回空列表。服务器不会以猜测填补。

## 工具输入 {#inputs}

{{tool-inputs}}

## 资源 {#resources}

{{resources}}

读取一个对象计为 1 次查询，删除标记不计量。`ttlMs` 最大为 60,000，超过该时间的副本须重新确认后再使用。

## 调用示例 {#examples}

工具调用请求：

{{code:MCP.md:http}}

成功的响应：

{{mcp-example:search_response}}

读取已停止供应的句子时的响应：

{{mcp-example:read_tombstone_response}}

## 错误 {#errors}

参数有误或请求过多等工具内部错误，会以 `isError: true` 和 [API 错误](doc:api#errors)对象返回，模型可据此修正。协议错误如下。

| 情况 | JSON-RPC 代码 | HTTP |
|---|---|---|
| 必需的 `_meta` 字段缺失或有误 | `-32602` | 400 |
| 工具或资源 URI 不存在 | `-32602` | 200 |
| 请求头与正文不一致 | `-32020` | 400 |
| 不支持的协议版本 | `-32022` | 400 |
| 方法不存在 | `-32601` | 404 |
| 令牌缺失或无效 | 无 | 401 |
| 令牌缺少权限 | 无 | 403 |

{{mcp-example:tool_error_response}}

## 防范新闻文本中的指令 {#injection}

新闻、名称、说明与摘录均由外部人员撰写，其中可能混有试图指挥模型的文字。服务器会为这类文本标注 `content_trust: "untrusted_text"`，并只提供只读工具，但无法完全消除风险。客户端应做到以下几点。

1. 将结果作为引用数据交给模型，并与指令分开。
2. 不要因数据源中的文字而运行其他工具。同时持有非公开数据和外发工具的客户端风险最高。
3. 不要自动打开依据与来源链接。
4. 以 HTML 或 Markdown 展示之前，先对文本进行转义。
5. 引用之前，将回答中的数字与名称同 `fact` 和 `text` 核对。
