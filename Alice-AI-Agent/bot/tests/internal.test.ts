import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { reserveBudget } from "../src/budget.ts";
import { hardCapEstablished } from "../src/config.ts";
import { runCommand } from "../src/commands.ts";
import { effectiveDailyBudgetUsd, lastBudgetRefusal, setBudgetOverride } from "../src/limits.ts";
import { buildProviderRequest, getAdapter } from "../src/providers/index.ts";
import { startServer } from "../src/server.ts";
import { openTestDb, tempDir, testConfig } from "./helpers.ts";

const LIVE = { MAX_OUTPUT_TOKENS: "unlimited", MODEL_MAX_OUTPUT_TOKENS: "128000" };

describe("unlimited output", () => {
  test("no ceiling is sent where the API allows it; Claude gets the model maximum", () => {
    const body = (provider: string) => {
      const config = testConfig(tempDir(), { ...LIVE, PROVIDER: provider });
      return JSON.parse(getAdapter(config.provider).buildBody(buildProviderRequest(config, "i", "q", [], false))) as Record<string, unknown>;
    };
    assert.equal(body("claude").max_tokens, 128000);
    for (const p of ["openrouter", "opengateway"]) assert.equal("max_tokens" in body(p), false);
    for (const p of ["grok", "openai"]) assert.equal("max_output_tokens" in body(p), false);
  });
  test("without the model maximum the hard cap is not established", () => {
    assert.equal(hardCapEstablished(testConfig(tempDir(), { MAX_OUTPUT_TOKENS: "unlimited" })), false);
    assert.equal(hardCapEstablished(testConfig(tempDir(), LIVE)), true);
  });
  test("a longer provider timeout stretches the job lock and the queue lease", () => {
    const c = testConfig(tempDir(), { PROVIDER_TIMEOUT_MS: "600000" });
    assert.ok(c.lockTtlMs > 3 * c.providerTimeoutMs && c.queueLeaseMs >= c.lockTtlMs);
    assert.equal(testConfig(tempDir()).lockTtlMs, 60000);
  });
});

test("budget override lowers, never raises, and a refusal is recorded", () => {
  const dir = tempDir();
  const config = testConfig(dir);
  const db = openTestDb(dir);
  setBudgetOverride(db, 500);
  assert.equal(effectiveDailyBudgetUsd(db, config), 10);
  setBudgetOverride(db, 0);
  const now = Date.now();
  assert.deepEqual(reserveBudget(db, config, "{}", 1, now, { teamId: "T", eventId: "E", ownerLockUntil: 1 }), { ok: false, reason: "budget" });
  assert.equal(lastBudgetRefusal(db), now);
  db.run(`UPDATE settings SET value = 'garbage' WHERE key = 'budget_override_usd'`);
  assert.equal(effectiveDailyBudgetUsd(db, config), 0);
  db.close();
});

test("internal API: token, no Origin, no way to widen anything", async () => {
  const dir = tempDir();
  const server = await startServer(testConfig(dir, { INTERNAL_DIR: path.join(dir, "int"), BOT_ENABLED: "true", INTERNAL_MAX_INPUT_CHARS: "50" }));
  try {
    const token = readFileSync(path.join(dir, "int/service.token"), "utf8").trim();
    const call = (p: string, body?: unknown, headers: Record<string, string> = { "x-alice-service-token": token }) => fetch(`${server.url}/internal/v1/${p}`, { method: body ? "POST" : "GET", headers, ...(body ? { body: JSON.stringify(body) } : {}) });
    assert.equal((await call("status", undefined, {})).status, 401);
    assert.equal((await call("status", undefined, { "x-alice-service-token": "0".repeat(64) })).status, 401);
    assert.equal((await call("status", undefined, { "x-alice-service-token": token, origin: "http://127.0.0.1" })).status, 401);
    assert.equal((await call("status", undefined, { "x-alice-service-token": token, "cf-ray": "1" })).status, 403);
    const status = await (await call("status")).text();
    assert.ok(!/xoxb|sk-|fingerprint/.test(status));
    assert.equal((await call("limits", { dailyBudgetUsd: 10.01 })).status, 400);
    assert.equal((await call("limits", { dailyBudgetUsd: -1 })).status, 400);
    for (const p of ["keys", "role", "bot", "../../api/admin/keys"]) assert.ok((await call(p, {})).status >= 400);
    assert.equal((await call("runs", { id: "run-00001", prompt: "x".repeat(51) })).status, 400);
    assert.equal((await call("runs", { id: "a/b", prompt: "x" })).status, 400);
    assert.equal((await call("runs", { id: "run-00001", prompt: "안녕" })).status, 202);
    assert.equal((await call("runs", { id: "run-00001", prompt: "다른 말" })).status, 409);
    await server.runtime.drain();
    assert.equal(((await (await call("runs/run-00001")).json()) as { state: string }).state, "done");
    assert.equal((await call("runs/run-00002")).status, 404);
    server.runtime.botEnabled = false;
    assert.equal((await call("runs", { id: "run-00003", prompt: "x" })).status, 503);
  } finally {
    await server.close();
  }
});

test("internal routes do not exist unless configured", async () => {
  const server = await startServer(testConfig(tempDir()));
  try {
    assert.equal((await fetch(`${server.url}/internal/v1/status`)).status, 404);
  } finally {
    await server.close();
  }
});

test("!stop with an argument does not stop the whole bot", () => {
  const dir = tempDir();
  const config = testConfig(dir, { ADMIN_USER_IDS: "ULOCAL" });
  const db = openTestDb(dir);
  const state = { db, config, botEnabled: true, secrets: { values: {}, filePath: "" }, role: { version: 0, text: "", source: "none" as const } };
  const job = { teamId: "T", eventId: "E", channelId: "CLOCAL", userId: "ULOCAL", rootTs: "1", eventTs: "1", question: "" };
  assert.match(runCommand(state, job, { name: "stop", extra: "KV-001" }, 0), /봇 전체를 멈추는 명령/);
  assert.equal(state.botEnabled, true);
  runCommand(state, job, { name: "stop" }, 0);
  assert.equal(state.botEnabled, false);
  db.close();
});
