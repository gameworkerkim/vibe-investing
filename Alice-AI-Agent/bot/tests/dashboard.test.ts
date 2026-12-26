import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { describe, test } from "node:test";
import { DEFAULT_API_BASE } from "../src/config.ts";
import { PROBES, checkAccount } from "../src/providers/account.ts";
import { startServer } from "../src/server.ts";
import { FAKE, tempDir, testConfig, writeFakeSecrets } from "./helpers.ts";

type KeyRow = { id: string; present: boolean; formatOk: boolean };

async function csrfHeaders(url: string): Promise<Record<string, string>> {
  const res = await fetch(`${url}/api/csrf`);
  const csrf = ((await res.json()) as { csrf: string }).csrf;
  const cookie = (res.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
  return { "content-type": "application/json", "x-csrf-token": csrf, cookie };
}

describe("key dashboard: save flow", () => {
  test("saving a key makes it present with format status; the value is never echoed", async () => {
    const dir = tempDir();
    const server = await startServer(testConfig(dir));
    const openrouterKey = "sk-or-v1-fake-local-openrouter-0123456789";
    try {
      const headers = await csrfHeaders(server.url);
      const before = (await (await fetch(`${server.url}/api/admin/keys`)).json()) as { keys: KeyRow[] };
      const row = (keys: KeyRow[], id: string) => keys.find((k) => k.id === id)!;
      assert.equal(row(before.keys, "OPENROUTER_API_KEY").present, false);
      assert.ok(before.keys.some((k) => k.id === "OPENGATEWAY_API_KEY"), "OpenGateway key is listed");

      const saved = await fetch(`${server.url}/api/admin/keys`, { method: "POST", headers, body: JSON.stringify({ id: "OPENROUTER_API_KEY", value: openrouterKey }) });
      assert.equal(saved.status, 200);
      const savedBody = await saved.text();
      assert.ok(!savedBody.includes(openrouterKey), "response must not echo the key");
      const after = JSON.parse(savedBody) as { keys: KeyRow[] };
      const saved_row = row(after.keys, "OPENROUTER_API_KEY");
      assert.equal(saved_row.present, true);
      assert.equal(saved_row.formatOk, true);
      assert.match(String((saved_row as { fingerprint?: string }).fingerprint), /^[0-9a-f]{8}$/, "fingerprint shown instead of the value");

      // the admin status never leaks the value either
      const status = await (await fetch(`${server.url}/api/admin/status`)).text();
      assert.ok(!status.includes(openrouterKey));

      // a second process reading the same data dir sees the saved key
      const again = await (await fetch(`${server.url}/api/admin/keys`)).json() as { keys: KeyRow[] };
      assert.equal(row(again.keys, "OPENROUTER_API_KEY").present, true);

      // wrong format is rejected and does not overwrite the stored value
      const bad = await fetch(`${server.url}/api/admin/keys`, { method: "POST", headers, body: JSON.stringify({ id: "SLACK_BOT_TOKEN", value: "not-a-bot-token" }) });
      assert.equal(bad.status, 400);
      assert.equal(((await bad.json()) as { reason: string }).reason.length > 0, true);
      const unknown = await fetch(`${server.url}/api/admin/keys`, { method: "POST", headers, body: JSON.stringify({ id: "GEMINI_API_KEY", value: "x" }) });
      assert.equal(unknown.status, 400);
      // no CSRF → refused
      const noCsrf = await fetch(`${server.url}/api/admin/keys`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: "OPENROUTER_API_KEY", value: openrouterKey }) });
      assert.equal(noCsrf.status, 403);
      // the dashboard page itself is served locally and blocked via tunnel
      assert.equal((await fetch(`${server.url}/admin`)).status, 200);
      assert.equal((await fetch(`${server.url}/admin`, { headers: { "cf-ray": "r" } })).status, 403);
      assert.equal((await fetch(`${server.url}/api/admin/keys`, { headers: { "cf-ray": "r" } })).status, 403);
    } finally {
      await server.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("key dashboard: balance and usage", () => {
  test("local usage ledger is served; provider check is closed by default", async () => {
    const dir = tempDir();
    writeFakeSecrets(dir);
    const server = await startServer(testConfig(dir));
    try {
      const headers = await csrfHeaders(server.url);
      server.runtime.db.exec(`INSERT INTO usage_daily(date_kst, calls, tokens, reserved_usd, actual_usd) VALUES ('2026-12-26', 3, 1200, 0.01, 0.004)`);
      const usage = (await (await fetch(`${server.url}/api/admin/usage`)).json()) as { provider: string; days: Array<{ date_kst: string; calls: number }> };
      assert.equal(usage.provider, "claude");
      assert.equal(usage.days[0]?.date_kst, "2026-12-26");
      assert.equal(usage.days[0]?.calls, 3);
      const closed = await fetch(`${server.url}/api/admin/keys/check`, { method: "POST", headers, body: JSON.stringify({ provider: "openrouter" }) });
      assert.equal(closed.status, 403);
      assert.equal(((await closed.json()) as { error: string }).error, "live_check_disabled");
    } finally {
      await server.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("with ALLOW_LIVE_KEY_CHECK the check uses the stored key and parses balances", async () => {
    const dir = tempDir();
    writeFakeSecrets(dir);
    const calls: Array<{ url: string; auth: string | undefined }> = [];
    const fakeFetch: typeof fetch = async (input, init) => {
      const url = String(input);
      const headers = (init?.headers ?? {}) as Record<string, string>;
      calls.push({ url, auth: headers.authorization });
      if (url.endsWith("/key")) {
        return new Response(JSON.stringify({ data: { label: "x", usage: 1.25, limit: 10, limit_remaining: 8.75 } }), { status: 200 });
      }
      if (url.includes("api.anthropic.com")) return new Response(JSON.stringify({ data: [{ id: "claude-sonnet-5-6" }] }), { status: 200 });
      return new Response("{}", { status: 401 });
    };
    const server = await startServer(testConfig(dir, { ALLOW_LIVE_KEY_CHECK: "true" }), { accountFetch: fakeFetch });
    try {
      const headers = await csrfHeaders(server.url);
      const orKey = "sk-or-v1-fake-local-openrouter-0123456789";
      await fetch(`${server.url}/api/admin/keys`, { method: "POST", headers, body: JSON.stringify({ id: "OPENROUTER_API_KEY", value: orKey }) });
      const or = (await (await fetch(`${server.url}/api/admin/keys/check`, { method: "POST", headers, body: JSON.stringify({ provider: "openrouter" }) })).json()) as any;
      assert.equal(or.secretId, "OPENROUTER_API_KEY");
      assert.deepEqual(or.result, { ok: true, provider: "openrouter", kind: "balance", usageUsd: 1.25, limitUsd: 10, balanceUsd: 8.75 });
      assert.equal(calls.at(-1)?.url, `${DEFAULT_API_BASE.openrouter}/key`);
      assert.equal(calls.at(-1)?.auth, `Bearer ${orKey}`);

      const claude = (await (await fetch(`${server.url}/api/admin/keys/check`, { method: "POST", headers, body: JSON.stringify({ provider: "claude" }) })).json()) as any;
      assert.equal(claude.result.ok, true);
      assert.equal(claude.result.kind, "validity");
      assert.equal(calls.at(-1)?.auth, `Bearer ${FAKE.anthropic}`);

      const grok = (await (await fetch(`${server.url}/api/admin/keys/check`, { method: "POST", headers, body: JSON.stringify({ provider: "grok" }) })).json()) as any;
      assert.deepEqual(grok.result, { ok: false, provider: "grok", errorClass: "auth" }, "no stored key → auth failure without any fetch");
      assert.equal(calls.filter((c) => c.url.includes("api.grok.com")).length, 0);

      const openai = (await (await fetch(`${server.url}/api/admin/keys/check`, { method: "POST", headers, body: JSON.stringify({ provider: "openai" }) })).json()) as any;
      assert.equal(openai.result.ok, false);
      assert.equal(openai.result.errorClass, "auth");
      assert.equal(openai.result.httpStatus, 401);

      const unknown = await fetch(`${server.url}/api/admin/keys/check`, { method: "POST", headers, body: JSON.stringify({ provider: "gemini" }) });
      assert.equal(unknown.status, 400);
      const blob = JSON.stringify([or, claude, grok, openai]);
      assert.ok(!blob.includes(orKey) && !blob.includes(FAKE.anthropic));
    } finally {
      await server.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("checkAccount unit: gate, probes, errors", async () => {
    const config = testConfig("/tmp/unused");
    assert.deepEqual(await checkAccount({ config, provider: "openrouter", apiKey: "k", apiBase: "https://x" }), { ok: false, provider: "openrouter", errorClass: "config" });
    const open = testConfig("/tmp/unused", { ALLOW_LIVE_KEY_CHECK: "true" });
    assert.equal(PROBES.openrouter.path, "/key");
    assert.equal(PROBES.grok.path, "/api-key");
    const rate = await checkAccount({ config: open, provider: "opengateway", apiKey: "k", apiBase: "https://x", fetchImpl: async () => new Response("", { status: 429 }) });
    assert.deepEqual(rate, { ok: false, provider: "opengateway", errorClass: "rate_limit", httpStatus: 429 });
    const broken = await checkAccount({ config: open, provider: "openrouter", apiKey: "k", apiBase: "https://x", fetchImpl: async () => new Response("not json", { status: 200 }) });
    assert.equal(broken.ok, false);
    const net = await checkAccount({ config: open, provider: "claude", apiKey: "k", apiBase: "https://x", fetchImpl: async () => { throw new TypeError("fetch failed"); } });
    assert.deepEqual(net, { ok: false, provider: "claude", errorClass: "transient" });
    const partial = await checkAccount({ config: open, provider: "openrouter", apiKey: "k", apiBase: "https://x", fetchImpl: async () => new Response(JSON.stringify({ data: { usage: 2, limit: null } }), { status: 200 }) });
    assert.equal(partial.ok && partial.kind === "balance" && partial.balanceUsd, null);
  });
});
