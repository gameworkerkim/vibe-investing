import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { SlackPostResult } from "../../bot/src/slack-post.ts";
import { kstDate } from "../../bot/src/text.ts";
import { createApp, type App } from "../src/app.ts";
import { MockBotClient } from "../src/bots.ts";
import { loadOrchConfig, type OrchConfig } from "../src/config.ts";

export const tempDir = () => mkdtempSync(path.join(tmpdir(), "alice-orch-"));
// 2026-12-28 (Mon) 10:00 KST
export const T0 = Date.UTC(2026, 11, 28, 1, 0);
export const MIN = 60_000;

export function testConfig(dir: string, extra: Record<string, string> = {}): OrchConfig {
  return loadOrchConfig({
    HOST: "127.0.0.1", PORT: "0", DATA_DIR: dir, SOCKET_MODE: "false", BOT_NAME: "Alice",
    SLACK_TEAM_ID: "TLOCAL", SLACK_APP_ID: "ALOCAL", BOT_USER_ID: "UBOTLOCAL",
    ALLOWED_CHANNEL_IDS: "CLOCAL", ALLOWED_USER_IDS: "UADMIN,UREADER", ADMIN_USER_IDS: "UADMIN",
    BOTS: "claude=http://127.0.0.1:18811,grok=http://127.0.0.1:18812",
    ...extra,
  });
}

export type Sent = { channelId: string; threadTs: string | null; text: string };
export type Rig = { app: App; client: MockBotClient; sent: Sent[]; clock: { t: number }; reply: { next: SlackPostResult | null }; say(text: string, user?: string): Promise<string> };

export function rig(dir = tempDir(), extra: Record<string, string> = {}, at = T0, client?: MockBotClient): Rig {
  const clock = { t: at };
  const config = testConfig(dir, extra);
  const bots = client ?? new MockBotClient(config.bots.keys(), () => kstDate(clock.t));
  const sent: Sent[] = [];
  const reply: Rig["reply"] = { next: null };
  let n = 0;
  const app = createApp(config, {
    client: bots,
    clock: () => clock.t,
    send: async (m) => {
      const forced = reply.next;
      if (forced) return forced;
      sent.push(m);
      return { kind: "sent", ts: `1700000000.${String((n += 1)).padStart(6, "0")}` };
    },
  });
  let ev = 0;
  return {
    app, client: bots, sent, clock, reply,
    async say(text, user = "UADMIN") {
      ev += 1;
      const ts = `${Math.floor(clock.t / 1000)}.${String(ev).padStart(6, "0")}`;
      await app.ingress.receive({ type: "event_callback", team_id: "TLOCAL", api_app_id: "ALOCAL", event_id: `Ev${clock.t}${ev}`, event: { type: "app_mention", user, channel: "CLOCAL", ts, text: `<@UBOTLOCAL> ${text}` } }, async () => undefined);
      await app.tick();
      return app.db.get<{ text: string }>(`SELECT text FROM outbox WHERE dedupe_key = ?`, [`reply:Ev${clock.t}${ev}`])?.text ?? "";
    },
  };
}
export const ticks = async (r: Rig, n: number) => { for (let i = 0; i < n; i += 1) await r.app.tick(); };
