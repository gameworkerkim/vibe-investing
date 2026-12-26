import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfig, type LocalConfig } from "../src/config.ts";
import { openDatabase, type LocalDb } from "../src/db.ts";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const SCHEMA = path.join(ROOT, "schema.sql");

export const FAKE = {
  signing: "fakesigningsecret1",
  bot: "xoxb-fake-local-token",
  app: "xapp-fake-local-token",
  openai: "sk-fake-local-openai",
  anthropic: "sk-ant-fake-local-anthropic",
};

export function tempDir(prefix = "alice-bot-"): string {
  return mkdtempSync(path.join(tmpdir(), prefix));
}

// Writes the legacy plaintext form; loadSecrets migrates it into the encrypted store.
export function writeFakeSecrets(dataDir: string): void {
  writeFileSync(
    path.join(dataDir, "runtime.secrets"),
    `SLACK_SIGNING_SECRET=${FAKE.signing}\nSLACK_BOT_TOKEN=${FAKE.bot}\nSLACK_APP_TOKEN=${FAKE.app}\nOPENAI_API_KEY=${FAKE.openai}\nANTHROPIC_API_KEY=${FAKE.anthropic}\n`,
    { mode: 0o600 },
  );
}

export function testConfig(dataDir: string, extra: Record<string, string> = {}): LocalConfig {
  return loadConfig({
    HOST: "127.0.0.1",
    PORT: "0",
    DATA_DIR: dataDir,
    PROVIDER: "claude",
    BOT_NAME: "Alice-Test",
    BOT_ENABLED: "false",
    PROVIDER_MOCK: "true",
    SLACK_POST: "false",
    SOCKET_MODE: "false",
    ALLOW_LIVE_SOCKET: "false",
    SLACK_TEAM_ID: "TLOCAL",
    SLACK_APP_ID: "ALOCAL",
    BOT_USER_ID: "UBOTLOCAL",
    ALLOWED_CHANNEL_IDS: "CLOCAL",
    ALLOWED_USER_IDS: "ULOCAL",
    MODEL: "mock-model",
    INPUT_USD_PER_1M: "1",
    OUTPUT_USD_PER_1M: "2",
    DAILY_BUDGET_USD: "10",
    DAILY_TOKEN_LIMIT: "1000000",
    ...extra,
  });
}

export function openTestDb(dataDir: string): LocalDb {
  return openDatabase(dataDir, SCHEMA);
}

export function mention(eventId: string, text: string, ts: string, threadTs?: string) {
  return {
    type: "event_callback",
    team_id: "TLOCAL",
    api_app_id: "ALOCAL",
    event_id: eventId,
    event: {
      type: "app_mention",
      user: "ULOCAL",
      channel: "CLOCAL",
      ts,
      ...(threadTs ? { thread_ts: threadTs } : {}),
      text,
    },
  };
}

export function jobCount(db: LocalDb): number {
  return db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM jobs`)?.n ?? 0;
}
