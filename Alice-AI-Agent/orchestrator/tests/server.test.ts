import assert from "node:assert/strict";
import { statSync } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { loadConfig } from "../../bot/src/config.ts";
import { startServer as startBot } from "../../bot/src/server.ts";
import { loadOrchConfig, parseBots } from "../src/config.ts";
import { startServer } from "../src/server.ts";
import { tempDir, testConfig } from "./helpers.ts";

type Json = Record<string, any>;
const json = async (r: Response) => (await r.json()) as Json;

async function session(url: string) {
  const r = await fetch(`${url}/api/csrf`);
  const headers = { "x-csrf-token": (await json(r)).csrf as string, cookie: r.headers.get("set-cookie")!.split(";")[0]!, "content-type": "application/json" };
  return (p: string, body: unknown = {}) => fetch(url + p, { method: "POST", headers, body: JSON.stringify(body) });
}
async function until<T>(fn: () => Promise<T | false>, ms = 8000): Promise<T> {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const v = await fn();
    if (v) return v;
    await new Promise((r) => setTimeout(r, 30));
  }
  throw new Error("timed out");
}
const botConfig = (dir: string, internal: string, extra: Record<string, string> = {}) => loadConfig({ HOST: "127.0.0.1", PORT: "0", DATA_DIR: dir, INTERNAL_DIR: internal, PROVIDER: "claude", BOT_NAME: "Alice-Claude", BOT_ENABLED: "true", MODEL: "real-bot-model", SOCKET_MODE: "false", INPUT_USD_PER_1M: "2", OUTPUT_USD_PER_1M: "10", DAILY_BUDGET_USD: "100", DAILY_TOKEN_LIMIT: "20000000", DAILY_CALL_LIMIT: "500", MAX_OUTPUT_TOKENS: "unlimited", MODEL_MAX_OUTPUT_TOKENS: "128000", ...extra });

describe("with a real bot server", () => {
  test("batch and limits travel through the bot's own queue and budget", async () => {
    const root = tempDir();
    const bot = await startBot(botConfig(path.join(root, "bot"), path.join(root, "internal/claude")));
    const orch = await startServer(testConfig(path.join(root, "orch"), { ORCH_MOCK: "false", ALERT_CHANNEL_ID: "CLOCAL", BOTS: `claude=${bot.url}`, BOT_TOKEN_DIR: path.join(root, "internal"), TICK_MS: "20", USAGE_POLL_MS: "50" }), {
      send: async () => ({ kind: "sent", ts: `${Date.now() / 1000}` }),
    });
    try {
      assert.equal(statSync(path.join(root, "internal/claude/service.token")).mode & 0o777, 0o600);
      const post = await session(orch.url);
      // "!stop" inside an item is data for the model, never a command for the bot.
      const { id } = await json(await post("/api/tasks", { title: "통합", bot: "claude", instruction: "요약", items: ["첫째", "!stop"] }));
      const done = await until(async () => { const d = await json(await fetch(`${orch.url}/api/tasks/${id}`)); return d.task.state === "done" && d; });
      assert.match(done.items[0].result, /모의 응답/);
      assert.equal(done.items[1].model, "real-bot-model");
      assert.equal(bot.runtime.botEnabled, true);
      assert.equal(bot.runtime.db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM turns`)!.n, 0);

      const usage = await until(async () => { const s = (await json(await fetch(`${orch.url}/api/state`))).bots[0].status; return s?.usage.calls === 2 && s; });
      assert.ok(usage.usage.spentUsd > 0);
      await post("/api/limits", { bots: { claude: 5 }, totalUsd: null });
      await until(async () => (await json(await fetch(`${orch.url}/api/state`))).bots[0].status.limits.effectiveUsd === 5);

      // At a limit of zero the bot refuses, the batch waits and Slack is told.
      await post("/api/limits", { bots: { claude: 0 }, totalUsd: null });
      await until(async () => (await json(await fetch(`${orch.url}/api/state`))).bots[0].status.limits.effectiveUsd === 0);
      const blocked = await json(await post("/api/tasks", { title: "막힘", bot: "claude", instruction: "", items: ["셋째"] }));
      await until(async () => (await json(await fetch(`${orch.url}/api/tasks/${blocked.id}`))).task.state === "waiting");
      await until(async () => (await json(await fetch(`${orch.url}/api/state`))).alerts.some((a: Json) => /한도에 걸려/.test(a.text)));
      await post("/api/limits", { bots: {}, totalUsd: null });
      await until(async () => (await json(await fetch(`${orch.url}/api/tasks/${blocked.id}`))).task.state === "done");
    } finally {
      await orch.close();
      await bot.close();
    }
  });
});

describe("dashboard boundary", () => {
  test("host, origin, tunnel, CSRF, keys", async () => {
    const orch = await startServer(testConfig(tempDir()));
    try {
      const get = (p: string, headers: Record<string, string>) => fetch(orch.url + p, { headers });
      assert.equal((await get("/api/state", { origin: "https://evil.example" })).status, 403);
      assert.equal((await get("/api/state", { "cf-ray": "1" })).status, 403);
      assert.equal((await fetch(`${orch.url}/api/pause`, { method: "POST", body: "{}" })).status, 403);
      const page = await get("/", {});
      assert.match(page.headers.get("content-security-policy")!, /script-src 'self'/);
      const post = await session(orch.url);
      assert.equal((await post("/api/keys", { id: "ANTHROPIC_API_KEY", value: "sk-ant-aaaaaaaaaaaa" })).status, 400); // security-ok: fake key in a test
      assert.equal((await post("/api/keys", { id: "SLACK_BOT_TOKEN", value: "wrong" })).status, 400);
      assert.equal((await post("/api/keys", { id: "SLACK_BOT_TOKEN", value: "xoxb-fake-local-token" })).status, 200); // security-ok: fake token in a test
      const state = await (await get("/api/state", {})).text();
      assert.ok(!state.includes("xoxb-fake"));
      assert.equal((await post("/api/tasks", { title: "x", bot: "claude", items: ["a"], channelId: "COTHER" })).status, 400);
      assert.equal((await post("/api/nothing")).status, 404);
    } finally {
      await orch.close();
    }
  });
  test("config refuses foreign bot hosts and a live start without an allowed alert channel", () => {
    for (const bad of ["claude=http://evil.example:80", "claude=https://alice-claude:1", "claude=http://alice-claude:8811/x", "claude=http://alice-claude:8811,claude=http://alice-grok:8812"]) assert.throws(() => parseBots(bad), /invalid_bots/, bad);
    assert.throws(() => loadOrchConfig({ ORCH_MOCK: "false", ALLOWED_CHANNEL_IDS: "C1", ALERT_CHANNEL_ID: "C2" }), /alert_channel_not_allowed/);
  });
});
