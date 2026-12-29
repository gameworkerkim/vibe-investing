title: MCP server specification
description: A read-only MCP server that lets AI agents search checked claims and read changes as tools.
nav: MCP
---
## Connection {#transport}

The server follows [MCP `2026-07-28`](https://modelcontextprotocol.io/specification/2026-07-28), the current official version. That version has no sessions and no `initialize` step, so every request carries its version and client capabilities.

| Item | Rule |
|---|---|
| Address | `POST https://ainews.vibequant.cc/mcp` (Streamable HTTP). It does not answer today |
| Response | One `application/json` body. No event stream is opened |
| Required headers | `Accept`, `Content-Type`, `MCP-Protocol-Version`, `Mcp-Method`. `tools/call` and `resources/read` also need `Mcp-Name` |
| Required `_meta` | `io.modelcontextprotocol/protocolVersion`, `io.modelcontextprotocol/clientCapabilities` |
| Request body | At most 64 KB |

The supported methods are `server/discover`, `tools/list`, `tools/call`, `resources/list`, `resources/templates/list` and `resources/read`. There are no prompts and no subscriptions. To follow changes, use `kculture_changes` or [webhooks](doc:webhooks).

## Authentication {#auth}

Two methods are proposed. Usage counts toward the same contract as the API.

- **OAuth client credentials:** the official extension [`io.modelcontextprotocol/oauth-client-credentials`](https://modelcontextprotocol.io/extensions/auth/oauth-client-credentials). A signed JWT (`private_key_jwt`) is preferred, and `client_secret_basic` also works. A token is valid for 10 minutes.
- **API key:** clients that can only send a fixed header pass an `anh_live_` or `anh_test_` key as the Bearer value.

Tokens can have only the scopes `feed:read`, `changes:read` and `news:read`. Keys and webhooks cannot be managed over MCP.

## Tools {#tools}

All tools are read-only. A tool that your contract or token does not cover is not listed. The table gives the tool descriptions that the server sends.

{{tools}}

- Results are in `structuredContent`, and the same JSON is sent as text for clients that read only text. Object fields are those under [data types](doc:data).
- No result is an empty list. The server never fills a gap with a guess.

## Tool inputs {#inputs}

{{tool-inputs}}

## Resources {#resources}

{{resources}}

Reading an object counts as 1 query. A tombstone is not counted. `ttlMs` is at most 60,000. Check a copy again before you use it after that time.

## Example calls {#examples}

A tool call request:

{{code:MCP.md:http}}

A successful response:

{{mcp-example:search_response}}

The response when a withdrawn claim is read:

{{mcp-example:read_tombstone_response}}

## Errors {#errors}

An error inside a tool, such as a bad argument or too many requests, comes back with `isError: true` and the [API error](doc:api#errors) object, so that the model can read and fix it. Protocol errors are listed below.

| Case | JSON-RPC code | HTTP |
|---|---|---|
| A required `_meta` field is missing or wrong | `-32602` | 400 |
| Unknown tool or resource URI | `-32602` | 200 |
| Header and body disagree | `-32020` | 400 |
| Unsupported protocol version | `-32022` | 400 |
| Unknown method | `-32601` | 404 |
| Token missing or not valid | None | 401 |
| Token lacks the scope | None | 403 |

{{mcp-example:tool_error_response}}

## Instructions hidden in news text {#injection}

News, names, notes and excerpts are written by outsiders, and some text may try to instruct a model. The server marks such text with `content_trust: "untrusted_text"` and offers only read-only tools, but that cannot remove the risk completely. Clients should do the following.

1. Give results to the model as quoted data, separate from instructions.
2. Do not run other tools because feed text says so. The highest risk is a client that holds private data and also has a tool that can send it out.
3. Do not open evidence or source links automatically.
4. Escape text before you show it as HTML or Markdown.
5. Compare numbers and names in the answer with `fact` and `text` before you cite a claim.
