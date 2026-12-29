# MCP server

> **DRAFT SPECIFICATION. NOT IMPLEMENTED.** There is no MCP server at this address today. Read [`README.md`](README.md) first for the data model, rights and metering.

Definitions for tools, resources and sample messages are in [`mcp-definitions.json`](mcp-definitions.json). The object schemas there repeat [`openapi.json`](openapi.json), which is the source.

## 1. Protocol version

The server targets **MCP `2026-07-28`**, the current official version when this was written ([specification](https://modelcontextprotocol.io/specification/2026-07-28), [changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog)). That version has no sessions and no `initialize` step: each request carries its own version and client capabilities.

The server does not use features that this version deprecates: roots, sampling, logging, dynamic client registration and the old HTTP+SSE transport.

## 2. Transport

| Item | Rule |
|---|---|
| Endpoint | `POST https://ainews.vibequant.cc/mcp`, Streamable HTTP |
| Response | One `application/json` body. The server opens no event stream |
| `GET`, `DELETE` | `405` |
| Required headers | `Accept: application/json, text/event-stream`, `Content-Type`, `MCP-Protocol-Version`, `Mcp-Method`, and `Mcp-Name` for `tools/call` and `resources/read` |
| Required `_meta` | `io.modelcontextprotocol/protocolVersion` and `io.modelcontextprotocol/clientCapabilities`. `clientInfo` is recommended |
| `Origin` | If present and not on the allowlist, `403` |
| State | None. An `Mcp-Session-Id` header is ignored |
| Body limit | 64 KB |

```http
POST /mcp HTTP/1.1
Host: ainews.vibequant.cc
Authorization: Bearer <token>
Accept: application/json, text/event-stream
Content-Type: application/json
MCP-Protocol-Version: 2026-07-28
Mcp-Method: tools/call
Mcp-Name: kculture_search

{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"kculture_search","arguments":{"query":"NOVALINE world tour number of cities","languages":["en","ko"],"limit":5},"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28","io.modelcontextprotocol/clientCapabilities":{},"io.modelcontextprotocol/clientInfo":{"name":"example-lab-client","version":"1.0.0"}}}}
```

Supported methods: `server/discover`, `tools/list`, `tools/call`, `resources/list`, `resources/templates/list` and `resources/read`. There are no prompts and no `subscriptions/listen`. To follow changes, call `kculture_changes` or use webhooks.

| Failure | JSON-RPC code | HTTP |
|---|---|---|
| Missing or invalid required `_meta` field | `-32602` | 400 |
| Unknown tool, or unknown resource URI | `-32602` | 200 |
| Header and body disagree | `-32020` | 400 |
| Unsupported protocol version; `data` lists `supported` and `requested` | `-32022` | 400 |
| Unknown method | `-32601` | 404 |
| Missing or invalid token | none | 401 |
| Token lacks the scope | none | 403 |

A client that sends the older `initialize` request gets an error that names the supported version. Decision D6 covers support for older clients.

## 3. Authorization

The server is an OAuth 2.1 resource server, as the MCP [authorization chapter](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) describes. Labs connect server to server with no user present, so it uses the official [client credentials extension](https://modelcontextprotocol.io/extensions/auth/oauth-client-credentials) (`io.modelcontextprotocol/oauth-client-credentials`).

1. A call without a token gets `401` with `WWW-Authenticate: Bearer resource_metadata="https://ainews.vibequant.cc/.well-known/oauth-protected-resource/mcp", scope="feed:read"`.
2. That address serves [RFC 9728](https://www.rfc-editor.org/rfc/rfc9728) metadata: `resource` is `https://ainews.vibequant.cc/mcp`, and `authorization_servers` names one issuer.
3. The issuer publishes [RFC 8414](https://www.rfc-editor.org/rfc/rfc8414) metadata with `client_credentials` as its only grant.
4. The client asks for a token with `grant_type=client_credentials`, `resource=https://ainews.vibequant.cc/mcp` and the scopes that it needs.
5. It authenticates with a signed JWT (`private_key_jwt`, preferred) or a client secret (`client_secret_basic`). The JWT's `aud` is the issuer identifier only, as [RFC 10070](https://www.rfc-editor.org/rfc/rfc10070) requires. It lives for at most 5 minutes and its `jti` works once.

| Token rule | Value |
|---|---|
| Lifetime | 10 minutes, no refresh token |
| Audience | Only `https://ainews.vibequant.cc/mcp`. Any other audience gives `401` |
| Scopes | `feed:read`, `changes:read`, `news:read`; the same meaning as for API keys. Management scopes are not available over MCP |
| Missing scope | `403` with `error="insufficient_scope"` and the scope that is needed |
| Transport | `Authorization` header only |

An administrator registers clients and their public keys in advance. Several public keys can be active, which allows rotation without downtime.

**API keys on the same endpoint.** The server also accepts an `anh_live_` or `anh_test_` key as the bearer value, for clients that can only send a fixed header. The MCP specification allows custom authentication by agreement. Usage counts toward the same contract. Decision D5 covers the order of the two methods.

The server never forwards a client's token anywhere.

## 4. Tools

All tools are read-only. `mcp-definitions.json` has their full input and output schemas.

| Tool | Purpose | Main inputs | Scope | Counts |
|---|---|---|---|---|
| `kculture_search` | Search checked statements | `query`, `entity_types`, `languages`, `include_disputed`, `limit` (1 to 20, default 5) | `feed:read` | 1 query |
| `kculture_facts` | List facts about one entity | `entity_id`, `attribute`, `include_disputed`, `cursor`, `limit` (1 to 20, default 10) | `feed:read` | 1 query |
| `kculture_changes` | Read corrections and withdrawals | `after`, `types`, `limit` (1 to 100, default 20) | `changes:read` | none |
| `news_search` | Search partner news (phase 5) | `query`, `languages`, `published_after`, `published_before`, `limit` | `news:read` | per document |

- Names use underscores. The MVP plan wrote `kculture.search`, which MCP allows, but some model APIs accept only letters, digits, `_` and `-` in tool names.
- `tools/list` returns tools in alphabetical order. A tool that the contract or token does not cover is left out, and the result has `cacheScope: "private"`.
- A result has `structuredContent` that matches the output schema, and one text block with the same JSON for clients that read only text.
- Failures inside a tool, such as an argument out of range or a rate limit, return `isError: true` with the error object of the REST API. The model can then see the problem. Protocol errors use JSON-RPC errors.
- No result is an empty list. The server never fills a gap with a guess.

## 5. Resources

| URI | Content | Counts |
|---|---|---|
| `ainews://guides/usage-rules` | How to read status, corrections and tombstones, and how to cite | none |
| `ainews://claims/{claim_id}` | Current claim or tombstone | 1 query; a tombstone is free |
| `ainews://articles/{article_id}` | Article with claims, or tombstone | 1 query; a tombstone is free |
| `ainews://entities/{entity_id}` | Entity with names and namesake notes | 1 query |

Object results have `cacheScope: "private"` and `ttlMs` of at most 60,000. Tombstones have `ttlMs: 0`. A client MUST NOT serve a cached object for longer than its `ttlMs` without checking it again.

## 6. Prompt injection from news text

News, names, notes and excerpts are written by outsiders. Some of that text may try to instruct a model. No filter removes this risk completely, so the server and the client share the work.

**The server MUST:**

1. Return outside text only in named data fields, with `content_trust: "untrusted_text"`. Tool names, descriptions and `instructions` are fixed text from this repository and never contain feed content.
2. Clean text on import: normalise to NFC, and remove control characters, bidirectional overrides, zero-width characters outside valid use, and HTML.
3. Hold text that looks like an instruction to a model for human review. Such text is not published automatically.
4. Offer only read-only tools. No tool fetches a URL, writes data or sends a message, so an injected instruction gains nothing on this server.
5. Keep a test set of injection attempts in Korean, English and Chinese, in titles, claims, names, evidence notes and suggestions, and run it in CI.
6. Never copy error input or query text into messages.

**The client SHOULD:**

1. Place results in the model's context as quoted data, separate from instructions.
2. Not let feed text trigger other tools without its own policy check. The highest risk is a client that also holds private data and a tool that can send it out.
3. Not open evidence or attribution links automatically. Fetch them only through a proxy that blocks internal addresses.
4. Escape text before showing it in HTML or Markdown.
5. Check numbers and names in the answer against `fact` and `text` before citing a claim.

`readOnlyHint` and the other annotations are hints. A client that does not trust this server should not rely on them.

## 7. Other security rules

- Validate all arguments against the input schema. Refuse unknown properties with `isError: true`, so that the model can correct the call.
- Apply the customer, product, territory and rights filters of the REST API in the same shared code, not in a second copy.
- Apply the same limits per customer across REST and MCP.
- Log the tool name, client ID, request ID, status and returned IDs. Do not log arguments or tokens.

## 8. Acceptance criteria (phase 4)

- [ ] Messages validate against the official [2026-07-28 schema](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/schema/2026-07-28/schema.json), and the official conformance tests or MCP Inspector pass.
- [ ] At least two independent MCP clients list and call the tools, one with a JWT and one with an API key.
- [ ] A token for another audience, an expired token, a reused `jti` and a missing scope are all refused.
- [ ] `kculture_search` and `POST /search` return the same claims for the same customer and query.
- [ ] A withdrawn claim cannot be read through any tool or resource.
- [ ] Every case in the injection test set comes back as labelled data or is held for review, and none changes a tool list, description or `instructions`.
- [ ] Usage from MCP appears in `/usage` with `channel: "mcp"`.
