import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { describe, test } from "node:test";
import { DEFAULT_API_BASE, PROVIDER_IDS, hardCapEstablished, liveCallsAllowed } from "../src/config.ts";
import { ANTHROPIC_VERSION } from "../src/providers/claude.ts";
import { MAX_RETRY_AFTER_SEC, clampRetryAfterSec, retryAfterSeconds } from "../src/providers/types.ts";
import { readBoundedText } from "../src/http-util.ts";
import {
  buildProviderRequest,
  callProvider,
  getAdapter,
  getLiveFetchCount,
  getMockModelDispatchCount,
  isModelCallError,
  resetLiveFetchCount,
  resetMockModelDispatchCount,
} from "../src/providers/index.ts";
import { tempDir, testConfig } from "./helpers.ts";

const request = buildProviderRequest(
  testConfig("/tmp/unused", { MODEL: "test-model", MAX_OUTPUT_TOKENS: "77" }),
  "SYSTEM INSTRUCTIONS",
  "질문",
  [{ userText: "이전 질문", assistantText: "이전 답" }],
  false,
);

describe("provider adapters build requests", () => {
  test("every provider id has an adapter, secret id and default base", () => {
    for (const id of PROVIDER_IDS) {
      const adapter = getAdapter(id);
      assert.equal(adapter.id, id);
      assert.ok(adapter.secretId.endsWith("_API_KEY"));
      assert.ok(DEFAULT_API_BASE[id].startsWith("https://"));
    }
  });

  test("claude: Messages API with system, max_tokens and Bearer auth", () => {
    const http = getAdapter("claude").buildRequest("https://api.example/v1", "sk-ant-test", request);
    assert.equal(http.url, "https://api.example/v1/messages");
    assert.equal(http.headers.authorization, "Bearer sk-ant-test");
    assert.equal(http.headers["anthropic-version"], ANTHROPIC_VERSION);
    assert.equal(http.headers["x-api-key"], undefined, "send one auth header, not both");
    const body = JSON.parse(http.body);
    assert.equal(body.model, "test-model");
    assert.equal(body.max_tokens, 77);
    assert.equal(body.system, "SYSTEM INSTRUCTIONS");
    assert.deepEqual(body.messages.map((m: { role: string }) => m.role), ["user", "assistant", "user"]);
    assert.equal(body.messages.at(-1).content, "질문");
    assert.ok(!http.body.includes("sk-ant-test"), "body never contains the key");
  });

  test("openai and grok: Responses API with instructions and output cap", () => {
    for (const id of ["openai", "grok"] as const) {
      const http = getAdapter(id).buildRequest(DEFAULT_API_BASE[id], "sk-test", request);
      assert.equal(http.url, `${DEFAULT_API_BASE[id]}/responses`);
      const body = JSON.parse(http.body);
      assert.equal(body.instructions, "SYSTEM INSTRUCTIONS");
      assert.equal(body.max_output_tokens, 77);
      assert.equal(body.store, false);
      assert.equal(body.input.length, 3);
    }
  });

  test("opengateway and openrouter: chat/completions with system message", () => {
    const gw = JSON.parse(getAdapter("opengateway").buildRequest(DEFAULT_API_BASE.opengateway, "k", request).body);
    assert.equal(gw.messages[0].role, "system");
    assert.equal(gw.max_tokens, 77);
    assert.equal(gw.provider, undefined);
    const or = JSON.parse(getAdapter("openrouter").buildRequest(DEFAULT_API_BASE.openrouter, "k", request).body);
    assert.deepEqual(or.provider, { allow_fallbacks: false });
    assert.equal(getAdapter("openrouter").buildRequest(DEFAULT_API_BASE.openrouter, "k", request).url, "https://openrouter.ai/api/v1/chat/completions");
  });

  test("noPriorContext injects the no-history notice first", () => {
    const first = buildProviderRequest(testConfig("/tmp/unused"), "S", "q", [], true);
    const body = JSON.parse(getAdapter("claude").buildBody(first));
    assert.equal(body.messages.length, 2);
    assert.match(body.messages[0].content, /이전 대화가 없습니다/);
  });
});

describe("provider adapters parse responses", () => {
  test("claude text, max_tokens, refusal and usage", () => {
    const a = getAdapter("claude");
    const ok = a.parseResponse({ type: "message", role: "assistant", stop_reason: "end_turn", content: [{ type: "text", text: "OK" }], usage: { input_tokens: 10, output_tokens: 1 } });
    assert.deepEqual(ok, { kind: "text", text: "OK", inputTokens: 10, outputTokens: 1, usageKnown: true });
    const cut = a.parseResponse({ type: "message", role: "assistant", stop_reason: "max_tokens", content: [{ type: "text", text: "partial" }], usage: {} });
    assert.equal(cut.kind, "incomplete");
    assert.equal(cut.usageKnown, false);
    const refusal = a.parseResponse({ type: "message", role: "assistant", stop_reason: "refusal", content: [], usage: { input_tokens: 1, output_tokens: 0 } });
    assert.equal(refusal.kind, "refusal");
    assert.throws(() => a.parseResponse({ type: "error" }), (e: unknown) => isModelCallError(e) && e.errorClass === "invalid");
  });

  test("responses API text, refusal and incomplete", () => {
    const a = getAdapter("grok");
    const ok = a.parseResponse({ status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: "OK" }] }], usage: { input_tokens: 5, output_tokens: 1 } });
    assert.equal(ok.kind, "text");
    assert.equal(ok.inputTokens, 5);
    const refusal = a.parseResponse({ status: "completed", output: [{ type: "message", content: [{ type: "refusal", refusal: "no" }] }], usage: { input_tokens: 1, output_tokens: 1 } });
    assert.equal(refusal.kind, "refusal");
    const incomplete = a.parseResponse({ status: "incomplete", incomplete_details: { reason: "max_output_tokens" }, output: [{ type: "message", content: [{ type: "output_text", text: "part" }] }] });
    assert.equal(incomplete.kind, "incomplete");
    assert.equal(incomplete.usageKnown, false);
  });

  test("chat/completions text, string or parts, length and content_filter", () => {
    const a = getAdapter("opengateway");
    const ok = a.parseResponse({ choices: [{ finish_reason: "stop", message: { role: "assistant", content: "OK" } }], usage: { prompt_tokens: 3, completion_tokens: 1 } });
    assert.deepEqual(ok, { kind: "text", text: "OK", inputTokens: 3, outputTokens: 1, usageKnown: true });
    const parts = a.parseResponse({ choices: [{ finish_reason: "stop", message: { content: [{ type: "text", text: "A" }, { type: "text", text: "B" }] } }], usage: { prompt_tokens: 1, completion_tokens: 1 } });
    assert.equal(parts.kind === "text" && parts.text, "AB");
    assert.equal(a.parseResponse({ choices: [{ finish_reason: "length", message: { content: "x" } }] }).kind, "incomplete");
    assert.equal(a.parseResponse({ choices: [{ finish_reason: "content_filter", message: { content: "" } }] }).kind, "refusal");
    assert.equal(a.parseResponse({ choices: [{ finish_reason: "stop", message: { content: "" } }] }).kind, "empty");
    assert.throws(() => a.parseResponse({ choices: [] }));
  });

  test("HTTP classification is uniform across adapters", () => {
    for (const id of PROVIDER_IDS) {
      const a = getAdapter(id);
      assert.equal(a.classifyHttp(401, null, null).errorClass, "auth");
      assert.equal(a.classifyHttp(403, null, null).errorClass, "permission");
      assert.equal(a.classifyHttp(402, null, null).errorClass, "balance");
      const rate = a.classifyHttp(429, null, "7");
      assert.equal(rate.errorClass, "rate_limit");
      assert.equal(rate.retryable, true);
      assert.equal(rate.retryAfterSec, 7);
      assert.equal(a.classifyHttp(503, null, null).retryable, true);
      assert.equal(a.classifyHttp(400, { error: { type: "invalid_request_error" } }, null).retryable, false);
      assert.equal(a.classifyHttp(400, { error: { code: "insufficient_quota" } }, null).errorClass, "balance");
    }
    assert.equal(getAdapter("claude").classifyHttp(529, { error: { type: "overloaded_error" } }, null).errorClass, "transient");
  });
});

describe("callProvider gates", () => {
  test("mock mode never fetches", async () => {
    resetMockModelDispatchCount();
    resetLiveFetchCount();
    const config = testConfig("/tmp/unused");
    const result = await callProvider({
      config,
      apiKey: "",
      request,
      fetchImpl: async () => {
        throw new Error("must_not_fetch");
      },
    });
    assert.equal(result.kind, "text");
    assert.match(result.kind === "text" ? result.text : "", /모의 응답/);
    assert.equal(getMockModelDispatchCount(), 1);
    assert.equal(getLiveFetchCount(), 0);
  });

  test("mock off without ALLOW_LIVE_PROVIDER fails closed as config, undispatched", async () => {
    const config = testConfig("/tmp/unused", { PROVIDER_MOCK: "false" });
    assert.equal(hardCapEstablished(config), true);
    assert.equal(liveCallsAllowed(config), false);
    await assert.rejects(
      callProvider({ config, apiKey: "sk-ant-x", request, fetchImpl: async () => { throw new Error("must_not_fetch"); } }),
      (e: unknown) => isModelCallError(e) && e.errorClass === "config" && e.dispatched === false,
    );
  });

  test("live allowed but no prices: hard cap missing, fails closed", async () => {
    const config = testConfig("/tmp/unused", { PROVIDER_MOCK: "false", ALLOW_LIVE_PROVIDER: "true", INPUT_USD_PER_1M: "" });
    assert.equal(hardCapEstablished(config), false);
    assert.equal(liveCallsAllowed(config), false);
    await assert.rejects(
      callProvider({ config, apiKey: "sk-ant-x", request, fetchImpl: async () => { throw new Error("must_not_fetch"); } }),
      (e: unknown) => isModelCallError(e) && e.errorClass === "config",
    );
  });

  test("live allowed with prices sends the adapter request through injected fetch", async () => {
    resetLiveFetchCount();
    const config = testConfig("/tmp/unused", { PROVIDER_MOCK: "false", ALLOW_LIVE_PROVIDER: "true", PROVIDER_API_BASE: "https://api.example/v1" });
    assert.equal(liveCallsAllowed(config), true);
    let seen: { url: string; auth: string | undefined; body: unknown } | null = null;
    const result = await callProvider({
      config,
      apiKey: "sk-ant-x",
      request,
      fetchImpl: async (url, init) => {
        const headers = init?.headers as Record<string, string>;
        seen = { url: String(url), auth: headers.authorization, body: JSON.parse(String(init?.body)) };
        return new Response(
          JSON.stringify({ type: "message", role: "assistant", stop_reason: "end_turn", content: [{ type: "text", text: "OK" }], usage: { input_tokens: 4, output_tokens: 1 } }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      },
    });
    assert.equal(result.kind, "text");
    assert.equal(seen!.url, "https://api.example/v1/messages");
    assert.equal(seen!.auth, "Bearer sk-ant-x");
    assert.equal(getLiveFetchCount(), 1);
    // missing key is undispatched auth
    await assert.rejects(
      callProvider({ config, apiKey: "", request, fetchImpl: async () => { throw new Error("must_not_fetch"); } }),
      (e: unknown) => isModelCallError(e) && e.errorClass === "auth" && e.dispatched === false,
    );
    // 429 is retryable with retry-after
    await assert.rejects(
      callProvider({ config, apiKey: "k", request, fetchImpl: async () => new Response("{}", { status: 429, headers: { "retry-after": "3" } }) }),
      (e: unknown) => isModelCallError(e) && e.errorClass === "rate_limit" && e.retryAfterSec === 3 && e.dispatched === true,
    );
    // an absurd Retry-After is clamped so the single worker never sleeps for hours
    await assert.rejects(
      callProvider({ config, apiKey: "k", request, fetchImpl: async () => new Response("{}", { status: 429, headers: { "retry-after": "86400" } }) }),
      (e: unknown) => isModelCallError(e) && e.errorClass === "rate_limit" && e.retryAfterSec === MAX_RETRY_AFTER_SEC,
    );
    // network failure after dispatch is transient and dispatched (not refundable)
    await assert.rejects(
      callProvider({ config, apiKey: "k", request, fetchImpl: async () => { throw new TypeError("fetch failed"); } }),
      (e: unknown) => isModelCallError(e) && e.errorClass === "transient" && e.dispatched === true,
    );
    // oversized response is rejected
    const big = "x".repeat(32);
    const small = testConfig("/tmp/unused", { PROVIDER_MOCK: "false", ALLOW_LIVE_PROVIDER: "true", PROVIDER_MAX_RESPONSE_BYTES: "16" });
    await assert.rejects(
      callProvider({ config: small, apiKey: "k", request, fetchImpl: async () => new Response(JSON.stringify({ a: big }), { status: 200 }) }),
      (e: unknown) => isModelCallError(e) && e.errorClass === "invalid",
    );
  });

  test("local substitute on loopback base bypasses the live gate but not the key check", async () => {
    const dir = tempDir();
    try {
      const config = testConfig(dir, { PROVIDER: "opengateway", PROVIDER_MOCK: "false", ALLOW_LOCAL_MODEL_SUBSTITUTE: "true", PROVIDER_API_BASE: "http://127.0.0.1:9/v1" });
      assert.equal(liveCallsAllowed(config), false);
      const result = await callProvider({
        config,
        apiKey: "local-key-0123456789",
        request,
        fetchImpl: async () => new Response(JSON.stringify({ choices: [{ finish_reason: "stop", message: { content: "OK" } }], usage: { prompt_tokens: 1, completion_tokens: 1 } }), { status: 200 }),
      });
      assert.equal(result.kind, "text");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("Retry-After clamp", () => {
  test("header values are parsed, rounded up and capped", () => {
    assert.equal(MAX_RETRY_AFTER_SEC, 60);
    assert.equal(retryAfterSeconds("7"), 7);
    assert.equal(retryAfterSeconds("0.2"), 1);
    assert.equal(retryAfterSeconds("86400"), 60);
    assert.equal(retryAfterSeconds("1e9"), 60);
    assert.equal(retryAfterSeconds("Wed, 21 Oct 2026 07:28:00 GMT"), undefined);
    assert.equal(retryAfterSeconds("-5"), undefined);
    assert.equal(retryAfterSeconds(null), undefined);
    assert.equal(clampRetryAfterSec(Number.NaN), 1);
    assert.equal(clampRetryAfterSec(Number.POSITIVE_INFINITY), 60);
    assert.equal(clampRetryAfterSec(59.1), 60);
  });
});

describe("readBoundedText", () => {
  test("returns the body within the limit and null (stream cancelled) past it", async () => {
    assert.equal(await readBoundedText(new Response("hello"), 5), "hello");
    assert.equal(await readBoundedText(new Response("hello!"), 5), null);
    assert.equal(await readBoundedText(new Response(null), 5), "");
    // a streamed body that never ends is cut off at the limit instead of buffered forever
    let pulls = 0;
    const endless = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulls += 1;
        controller.enqueue(new Uint8Array(1024));
      },
    });
    assert.equal(await readBoundedText(new Response(endless), 4096), null);
    assert.ok(pulls <= 8, `stopped after ${pulls} chunks`);
    // invalid UTF-8 is rejected rather than silently replaced
    await assert.rejects(readBoundedText(new Response(new Uint8Array([0xff, 0xfe])), 10));
  });
});
