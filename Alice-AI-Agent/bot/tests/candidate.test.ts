import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { request as httpRequest } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, test } from "node:test";
import { backupDatabase, restoreDatabase, sqlitePath } from "../src/backup.ts";
import { loadConfig } from "../src/config.ts";
import { openDatabase } from "../src/db.ts";
import {
  getLiveFetchCount,
  getMockModelDispatchCount,
  resetLiveFetchCount,
  resetMockModelDispatchCount,
} from "../src/providers/index.ts";
import { spawn } from "node:child_process";
import { startRuntime, drainQueue } from "../src/runtime.ts";
import { startServer, type StartedServer } from "../src/server.ts";
import { getSlackPostCount, resetSlackPostCount } from "../src/slack-post.ts";
import { signSlackRequest, verifySlackRequest } from "../src/slack-verify.ts";
import {
  claimJob,
  cleanupExpired,
  getJob,
  leaseDueQueueJobs,
  queueAttempts,
  queueDepth,
  recordReceivedJob,
  setJobStatus,
} from "../src/store.ts";
import { handleDeadLetter } from "../src/engine.ts";
import { fileURLToPath, pathToFileURL } from "node:url";
import { paidConfigReady, liveCallsAllowed, hardCapEstablished } from "../src/config.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FAKE_SIGNING = "fakesigningsecret1";
const FAKE_BOT = "xoxb-fake-local-token";
const FAKE_APP = "xapp-fake-local-token";
const FAKE_OPENAI = "sk-fake-local-openai";

function writeFakeSecrets(dataDir: string): void {
  writeFileSync(
    path.join(dataDir, "runtime.secrets"),
    `SLACK_SIGNING_SECRET=${FAKE_SIGNING}\nSLACK_BOT_TOKEN=${FAKE_BOT}\nSLACK_APP_TOKEN=${FAKE_APP}\nOPENAI_API_KEY=${FAKE_OPENAI}\n`,
    { mode: 0o600 },
  );
}

function tempConfig(dataDir: string, extra: Record<string, string> = {}) {
  writeFakeSecrets(dataDir);
  return loadConfig({
    HOST: "127.0.0.1",
    PORT: "0",
    DATA_DIR: dataDir,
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

async function csrfPair(base: string) {
  const res = await fetch(`${base}/api/csrf`);
  const data = (await res.json()) as { csrf: string };
  return { token: data.csrf, cookie: (res.headers.get("set-cookie") ?? "").split(";")[0] ?? "" };
}

async function postJson(base: string, pathname: string, body: unknown, csrf: { token: string; cookie: string }) {
  return fetch(`${base}${pathname}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-csrf-token": csrf.token,
      cookie: csrf.cookie,
    },
    body: JSON.stringify(body),
  });
}

async function signedSlack(base: string, payload: unknown) {
  const raw = JSON.stringify(payload);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = await signSlackRequest(FAKE_SIGNING, timestamp, raw);
  return fetch(`${base}/slack/events`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-slack-request-timestamp": timestamp,
      "x-slack-signature": signature,
    },
    body: raw,
  });
}

function mention(eventId: string, text: string, ts: string) {
  return {
    type: "event_callback",
    team_id: "TLOCAL",
    api_app_id: "ALOCAL",
    event_id: eventId,
    event: {
      type: "app_mention",
      user: "ULOCAL",
      channel: "CLOCAL",
      text,
      ts,
    },
  };
}

async function waitFor(predicate: () => boolean, label: string): Promise<void> {
  for (let i = 0; i < 80; i += 1) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error(`timeout:${label}`);
}

describe("alice bot runtime", () => {
  test("defaults stay mock, bot off, live closed", async () => {
    const dataDir = mkdtempSync(path.join(tmpdir(), "alice-bot-default-"));
    let started: StartedServer | undefined;
    try {
      started = await startServer(tempConfig(dataDir));
      const health = await (await fetch(`${started.url}/health`)).json() as { variant?: string; productionReady?: boolean };
      assert.equal(health.variant, "alice-bot");
      assert.equal(health.productionReady, false);
      const status = await (await fetch(`${started.url}/api/admin/status`)).json() as Record<string, unknown>;
      assert.equal(status.botEnabled, false);
      assert.equal(status.providerMock, true);
      assert.equal(status.liveCallsAllowed, false);
      assert.equal(status.allowLiveProvider, false);
      // prices and limits are configured in tempConfig, so the cap is established;
      // live calls still stay closed because ALLOW_LIVE_PROVIDER is off.
      assert.equal(status.hardCapEstablished, true);
      assert.equal(status.slackPost, false);
      const blob = JSON.stringify(status);
      assert.equal(blob.includes(FAKE_SIGNING), false);
      assert.equal(blob.includes(FAKE_OPENAI), false);
    } finally {
      if (started) await started.close();
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test("signed mention enqueues then processes once after enable", async () => {
    const dataDir = mkdtempSync(path.join(tmpdir(), "alice-bot-flow-"));
    resetMockModelDispatchCount();
    resetLiveFetchCount();
    resetSlackPostCount();
    let started: StartedServer | undefined;
    try {
      started = await startServer(tempConfig(dataDir));
      const csrf = await csrfPair(started.url);
      await postJson(started.url, "/api/admin/bot", { enabled: true }, csrf);
      const first = await signedSlack(started.url, mention("EvCand1", "<@UBOTLOCAL> 후보 검증", "1.0"));
      assert.equal(first.status, 200);
      await waitFor(() => getMockModelDispatchCount() === 1, "dispatch");
      const dup = await signedSlack(started.url, mention("EvCand1", "<@UBOTLOCAL> 후보 검증", "1.0"));
      assert.equal(dup.status, 200);
      await new Promise((resolve) => setTimeout(resolve, 300));
      assert.equal(getMockModelDispatchCount(), 1);
      assert.equal(getSlackPostCount(), 0);
      assert.equal(getLiveFetchCount(), 0);
    } finally {
      if (started) await started.close();
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test("queue lease is exclusive and restart recovers unfinished work", async () => {
    const dataDir = mkdtempSync(path.join(tmpdir(), "alice-bot-restart-"));
    resetMockModelDispatchCount();
    const config = tempConfig(dataDir, { BOT_ENABLED: "true" });
    const db = openDatabase(dataDir, path.join(ROOT, "schema.sql"));
    try {
      recordReceivedJob(
        db,
        {
          teamId: "TLOCAL",
          eventId: "EvLease1",
          channelId: "CLOCAL",
          userId: "ULOCAL",
          rootTs: "2.0",
          eventTs: "2.0",
          question: "lease",
        },
        Date.now(),
        config.dedupTtlMs,
      );
      const first = leaseDueQueueJobs(db, Date.now(), 10, config.queueLeaseMs);
      const second = leaseDueQueueJobs(db, Date.now(), 10, config.queueLeaseMs);
      assert.equal(first.length, 1);
      assert.equal(second.length, 0);
    } finally {
      db.close();
    }

    const restarted = startRuntime(config, path.join(ROOT, "schema.sql"));
    try {
      await waitFor(() => getJob(restarted.db, "TLOCAL", "EvLease1")?.status === "sent", "restart-sent");
      assert.equal(getMockModelDispatchCount(), 1);
    } finally {
      restarted.stop();
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test("backup and restore keep synthetic job state", async () => {
    const dataDir = mkdtempSync(path.join(tmpdir(), "alice-bot-backup-"));
    const backupDir = mkdtempSync(path.join(tmpdir(), "alice-bot-backup-file-"));
    const config = tempConfig(dataDir, { BOT_ENABLED: "true" });
    const backupPath = path.join(backupDir, "candidate-backup.sqlite");
    resetMockModelDispatchCount();
    let started: StartedServer | undefined;
    try {
      started = await startServer(config);
      const csrf = await csrfPair(started.url);
      await postJson(started.url, "/api/admin/bot", { enabled: true }, csrf);
      const chat = await postJson(started.url, "/api/chat", { question: "백업 검증", eventId: "EvBackup1" }, csrf);
      assert.equal(chat.status, 200);
      backupDatabase(started.runtime.db, dataDir, backupPath);
      await started.close();
      started = undefined;

      rmSync(sqlitePath(dataDir), { force: true });
      restoreDatabase(dataDir, backupPath);
      const db = openDatabase(dataDir, path.join(ROOT, "schema.sql"));
      const job = getJob(db, "TLOCAL", "EvBackup1");
      assert.equal(job?.status, "sent");
      db.close();
    } finally {
      if (started) await started.close();
      rmSync(dataDir, { recursive: true, force: true });
      rmSync(backupDir, { recursive: true, force: true });
    }
  });

  test("live model path stays closed", async () => {
    const dataDir = mkdtempSync(path.join(tmpdir(), "alice-bot-live-"));
    resetLiveFetchCount();
    let started: StartedServer | undefined;
    try {
      started = await startServer(tempConfig(dataDir, { PROVIDER_MOCK: "false" }));
      const csrf = await csrfPair(started.url);
      await postJson(started.url, "/api/admin/bot", { enabled: true }, csrf);
      const chat = await postJson(started.url, "/api/chat", { question: "실호출 시도", eventId: "EvLiveCand" }, csrf);
      const data = await chat.json() as { reply?: string };
      assert.match(data.reply ?? "", /닫혀 있습니다/);
      assert.equal(getLiveFetchCount(), 0);
    } finally {
      if (started) await started.close();
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test("localhost admin rejects foreign host", async () => {
    const dataDir = mkdtempSync(path.join(tmpdir(), "alice-bot-host-"));
    let started: StartedServer | undefined;
    try {
      started = await startServer(tempConfig(dataDir));
      const port = started.port;
      const status = await new Promise<number>((resolve, reject) => {
        const req = httpRequest(
          {
            hostname: "127.0.0.1",
            port,
            path: "/api/admin/status",
            headers: { host: "example.com" },
          },
          (incoming) => {
            incoming.resume();
            resolve(incoming.statusCode ?? 0);
          },
        );
        req.on("error", reject);
        req.end();
      });
      assert.equal(status, 403);
    } finally {
      if (started) await started.close();
      rmSync(dataDir, { recursive: true, force: true });
    }
  });
});

describe("candidate failure cases", () => {
  test("signature verification rejects missing, stale, and tampered requests", async () => {
    const raw = JSON.stringify({ type: "url_verification", challenge: "abc" });
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = await signSlackRequest(FAKE_SIGNING, timestamp, raw);
    assert.equal(await verifySlackRequest({
      signingSecret: FAKE_SIGNING,
      timestampHeader: timestamp,
      signatureHeader: signature,
      rawBody: raw,
    }), true);
    assert.equal(await verifySlackRequest({
      signingSecret: "",
      timestampHeader: timestamp,
      signatureHeader: signature,
      rawBody: raw,
    }), false);
    assert.equal(await verifySlackRequest({
      signingSecret: FAKE_SIGNING,
      timestampHeader: String(Math.floor(Date.now() / 1000) - 1000),
      signatureHeader: signature,
      rawBody: raw,
    }), false);
    assert.equal(await verifySlackRequest({
      signingSecret: FAKE_SIGNING,
      timestampHeader: timestamp,
      signatureHeader: signature,
      rawBody: `${raw} `,
    }), false);
  });

  test("unsigned and stale Slack HTTP requests stay unauthorized", async () => {
    const dataDir = mkdtempSync(path.join(tmpdir(), "alice-bot-sig-"));
    let started: StartedServer | undefined;
    try {
      started = await startServer(tempConfig(dataDir));
      const unsigned = await fetch(`${started.url}/slack/events`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: "url_verification", challenge: "abc" }),
      });
      assert.equal(unsigned.status, 401);
      const raw = JSON.stringify({ type: "url_verification", challenge: "abc" });
      const staleTs = String(Math.floor(Date.now() / 1000) - 1000);
      const staleSig = await signSlackRequest(FAKE_SIGNING, staleTs, raw);
      const stale = await fetch(`${started.url}/slack/events`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-slack-request-timestamp": staleTs,
          "x-slack-signature": staleSig,
        },
        body: raw,
      });
      assert.equal(stale.status, 401);
    } finally {
      if (started) await started.close();
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test("duplicate delivery after completion does not requeue or redispatch", async () => {
    const dataDir = mkdtempSync(path.join(tmpdir(), "alice-bot-dup-"));
    const config = tempConfig(dataDir, { BOT_ENABLED: "true" });
    resetMockModelDispatchCount();
    const runtime = startRuntime(config, path.join(ROOT, "schema.sql"));
    try {
      const job = {
        teamId: "TLOCAL",
        eventId: "EvDupDone",
        channelId: "CLOCAL",
        userId: "ULOCAL",
        rootTs: "3.0",
        eventTs: "3.0",
        question: "dup",
      };
      assert.equal(recordReceivedJob(runtime.db, job, Date.now(), config.dedupTtlMs), true);
      await waitFor(() => getJob(runtime.db, "TLOCAL", "EvDupDone")?.status === "sent", "dup-sent");
      assert.equal(recordReceivedJob(runtime.db, job, Date.now(), config.dedupTtlMs), false);
      await runtime.drain();
      assert.equal(queueDepth(runtime.db), 0);
      assert.equal(getMockModelDispatchCount(), 1);
    } finally {
      runtime.stop();
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test("two connections cannot lease the same queue row", async () => {
    const dataDir = mkdtempSync(path.join(tmpdir(), "alice-bot-lease2-"));
    const config = tempConfig(dataDir);
    const first = openDatabase(dataDir, path.join(ROOT, "schema.sql"));
    const second = openDatabase(dataDir, path.join(ROOT, "schema.sql"));
    try {
      recordReceivedJob(
        first,
        {
          teamId: "TLOCAL",
          eventId: "EvLease2",
          channelId: "CLOCAL",
          userId: "ULOCAL",
          rootTs: "4.0",
          eventTs: "4.0",
          question: "lease2",
        },
        Date.now(),
        config.dedupTtlMs,
      );
      first.close();
      second.close();
      const [a, b] = await Promise.all([
        leaseInChild(dataDir, config.queueLeaseMs),
        leaseInChild(dataDir, config.queueLeaseMs),
      ]);
      assert.equal(a + b, 1);
      const check = openDatabase(dataDir, path.join(ROOT, "schema.sql"));
      assert.equal(leaseDueQueueJobs(check, Date.now(), 10, config.queueLeaseMs).length, 0);
      check.close();
    } finally {
      try { first.close(); } catch { /* already closed */ }
      try { second.close(); } catch { /* already closed */ }
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test("crash recovery reclaims a processing job with a live lock", async () => {
    const dataDir = mkdtempSync(path.join(tmpdir(), "alice-bot-crash-"));
    const config = tempConfig(dataDir, { BOT_ENABLED: "true" });
    resetMockModelDispatchCount();
    const db = openDatabase(dataDir, path.join(ROOT, "schema.sql"));
    const job = {
      teamId: "TLOCAL",
      eventId: "EvCrash1",
      channelId: "CLOCAL",
      userId: "ULOCAL",
      rootTs: "5.0",
      eventTs: "5.0",
      question: "crash",
    };
    try {
      recordReceivedJob(db, job, Date.now(), config.dedupTtlMs);
      const claimed = claimJob(db, job, Date.now(), config.lockTtlMs, config.dedupTtlMs);
      assert.equal(claimed.state, "claimed");
      assert.equal(getJob(db, "TLOCAL", "EvCrash1")?.status, "processing");
    } finally {
      db.close();
    }
    const restarted = startRuntime(config, path.join(ROOT, "schema.sql"));
    try {
      await waitFor(() => getJob(restarted.db, "TLOCAL", "EvCrash1")?.status === "sent", "crash-sent");
      assert.equal(getMockModelDispatchCount(), 1);
    } finally {
      restarted.stop();
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test("order-wait retries do not exhaust the dead letter budget", async () => {
    const dataDir = mkdtempSync(path.join(tmpdir(), "alice-bot-order-"));
    const config = tempConfig(dataDir, { BOT_ENABLED: "true", MAX_QUEUE_ATTEMPTS: "2" });
    const db = openDatabase(dataDir, path.join(ROOT, "schema.sql"));
    try {
      recordReceivedJob(
        db,
        {
          teamId: "TLOCAL",
          eventId: "EvEarly",
          channelId: "CLOCAL",
          userId: "ULOCAL",
          rootTs: "6.0",
          eventTs: "6.0",
          question: "early",
        },
        Date.now(),
        config.dedupTtlMs,
      );
      recordReceivedJob(
        db,
        {
          teamId: "TLOCAL",
          eventId: "EvLate",
          channelId: "CLOCAL",
          userId: "ULOCAL",
          rootTs: "6.0",
          eventTs: "7.0",
          question: "late",
        },
        Date.now(),
        config.dedupTtlMs,
      );
      setJobStatus(db, "TLOCAL", "EvEarly", "processing", Date.now(), { lockUntil: Date.now() + 60_000 });
      const runtimeState = {
        db,
        config,
        botEnabled: true,
        secrets: { values: {}, filePath: path.join(dataDir, "runtime.secrets") },
      };
      for (let i = 0; i < 4; i += 1) {
        await drainQueue(runtimeState);
        db.run(`UPDATE queue_jobs SET available_at = 0, leased_until = 0`);
      }
      assert.equal(getJob(db, "TLOCAL", "EvLate")?.status === "failed", false);
      assert.equal(queueAttempts(db, "TLOCAL", "EvLate") < 2, true);
    } finally {
      db.close();
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test("counted retries reach dead letter and do not overwrite a sent job", async () => {
    const dataDir = mkdtempSync(path.join(tmpdir(), "alice-bot-dlq-"));
    const config = tempConfig(dataDir, { BOT_ENABLED: "true", MAX_QUEUE_ATTEMPTS: "2" });
    const primed = openDatabase(dataDir, path.join(ROOT, "schema.sql"));
    recordReceivedJob(
      primed,
      {
        teamId: "TLOCAL",
        eventId: "EvDlq1",
        channelId: "CLOCAL",
        userId: "ULOCAL",
        rootTs: "8.0",
        eventTs: "8.0",
        question: "dlq",
      },
      Date.now(),
      config.dedupTtlMs,
    );
    primed.run(`UPDATE queue_jobs SET attempts = 2 WHERE event_id = 'EvDlq1'`);
    primed.close();
    const runtime = startRuntime(config, path.join(ROOT, "schema.sql"));
    try {
      await runtime.drain();
      assert.equal(getJob(runtime.db, "TLOCAL", "EvDlq1")?.status, "failed");
      const dlq = runtime.db.get<{ event_id: string }>(
        `SELECT event_id FROM dlq_events WHERE event_id = ?`,
        ["EvDlq1"],
      );
      assert.equal(dlq?.event_id, "EvDlq1");

      recordReceivedJob(
        runtime.db,
        {
          teamId: "TLOCAL",
          eventId: "EvSentKeep",
          channelId: "CLOCAL",
          userId: "ULOCAL",
          rootTs: "9.0",
          eventTs: "9.0",
          question: "keep",
        },
        Date.now(),
        config.dedupTtlMs,
      );
      await waitFor(() => getJob(runtime.db, "TLOCAL", "EvSentKeep")?.status === "sent", "keep-sent");
      handleDeadLetter(runtime, {
        teamId: "TLOCAL",
        eventId: "EvSentKeep",
        channelId: "CLOCAL",
        userId: "ULOCAL",
        rootTs: "9.0",
        eventTs: "9.0",
        question: "keep",
      });
      assert.equal(getJob(runtime.db, "TLOCAL", "EvSentKeep")?.status, "sent");
    } finally {
      runtime.stop();
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test("backup stays consistent with an active reader and restore keeps queue rows", async () => {
    const dataDir = mkdtempSync(path.join(tmpdir(), "alice-bot-bak2-"));
    const backupDir = mkdtempSync(path.join(tmpdir(), "alice-bot-bak2-file-"));
    const config = tempConfig(dataDir);
    const backupPath = path.join(backupDir, "candidate-backup.sqlite");
    const db = openDatabase(dataDir, path.join(ROOT, "schema.sql"));
    const reader = openDatabase(dataDir, path.join(ROOT, "schema.sql"));
    try {
      recordReceivedJob(
        db,
        {
          teamId: "TLOCAL",
          eventId: "EvBakQ",
          channelId: "CLOCAL",
          userId: "ULOCAL",
          rootTs: "10.0",
          eventTs: "10.0",
          question: "bak",
        },
        Date.now(),
        config.dedupTtlMs,
      );
      reader.raw.exec("BEGIN");
      reader.get(`SELECT event_id FROM jobs WHERE event_id = ?`, ["EvBakQ"]);
      backupDatabase(db, dataDir, backupPath);
      reader.raw.exec("ROLLBACK");
      db.close();
      reader.close();
      restoreDatabase(dataDir, backupPath);
      const restored = openDatabase(dataDir, path.join(ROOT, "schema.sql"));
      assert.equal(getJob(restored, "TLOCAL", "EvBakQ")?.status, "queued");
      assert.equal(queueDepth(restored), 1);
      restored.close();
    } finally {
      try { reader.close(); } catch { /* already closed */ }
      try { db.close(); } catch { /* already closed */ }
      rmSync(dataDir, { recursive: true, force: true });
      rmSync(backupDir, { recursive: true, force: true });
    }
  });

  test("cleanup removes orphan queue rows", async () => {
    const dataDir = mkdtempSync(path.join(tmpdir(), "alice-bot-clean-"));
    const config = tempConfig(dataDir);
    const db = openDatabase(dataDir, path.join(ROOT, "schema.sql"));
    try {
      recordReceivedJob(
        db,
        {
          teamId: "TLOCAL",
          eventId: "EvClean1",
          channelId: "CLOCAL",
          userId: "ULOCAL",
          rootTs: "11.0",
          eventTs: "11.0",
          question: "clean",
        },
        Date.now(),
        config.dedupTtlMs,
      );
      db.run(`DELETE FROM jobs WHERE event_id = 'EvClean1'`);
      assert.equal(queueDepth(db), 1);
      cleanupExpired(db, Date.now());
      assert.equal(queueDepth(db), 0);
    } finally {
      db.close();
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test("empty paid config fails closed for reservations", async () => {
    const config = loadConfig({
      MODEL: "",
      INPUT_USD_PER_1M: "",
      OUTPUT_USD_PER_1M: "",
      DAILY_BUDGET_USD: "",
      DAILY_TOKEN_LIMIT: "",
      PROVIDER_MOCK: "false",
    });
    assert.equal(config.providerMock, false);
    assert.equal(config.model, "", "empty MODEL must not fall back to a default");
    assert.equal(config.inputUsdPer1M, null);
    assert.equal(paidConfigReady(config), false);
    assert.equal(hardCapEstablished(config), false);
    assert.equal(liveCallsAllowed(config), false);
    const missing = loadConfig({ PROVIDER_MOCK: "false" });
    assert.equal(missing.inputUsdPer1M, null);
    assert.equal(paidConfigReady(missing), false);
    assert.equal(liveCallsAllowed(missing), false);
  });

  test("missing signing secret rejects an otherwise signed Slack request", async () => {
    const dataDir = mkdtempSync(path.join(tmpdir(), "alice-bot-nosecret-"));
    let started: StartedServer | undefined;
    try {
      started = await startServer(tempConfig(dataDir));
      writeFileSync(path.join(dataDir, "runtime.secrets"), "", { mode: 0o600 });
      started.runtime.secrets.values = {};
      const raw = JSON.stringify({ type: "url_verification", challenge: "abc" });
      const timestamp = String(Math.floor(Date.now() / 1000));
      const signature = await signSlackRequest(FAKE_SIGNING, timestamp, raw);
      const res = await fetch(`${started.url}/slack/events`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-slack-request-timestamp": timestamp,
          "x-slack-signature": signature,
        },
        body: raw,
      });
      assert.equal(res.status, 401);
    } finally {
      if (started) await started.close();
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test("crash during posting becomes unknown and does not redispatch", async () => {
    const dataDir = mkdtempSync(path.join(tmpdir(), "alice-bot-posting-"));
    const config = tempConfig(dataDir, { BOT_ENABLED: "true" });
    resetMockModelDispatchCount();
    const db = openDatabase(dataDir, path.join(ROOT, "schema.sql"));
    const job = {
      teamId: "TLOCAL",
      eventId: "EvPostCrash",
      channelId: "CLOCAL",
      userId: "ULOCAL",
      rootTs: "12.0",
      eventTs: "12.0",
      question: "posting-crash",
    };
    try {
      recordReceivedJob(db, job, Date.now(), config.dedupTtlMs);
      const claimed = claimJob(db, job, Date.now(), config.lockTtlMs, config.dedupTtlMs);
      assert.equal(claimed.state, "claimed");
      setJobStatus(db, "TLOCAL", "EvPostCrash", "posting", Date.now(), {
        generatedText: "already generated",
        lockUntil: Date.now() + config.lockTtlMs,
      });
    } finally {
      db.close();
    }
    const restarted = startRuntime(config, path.join(ROOT, "schema.sql"));
    try {
      await waitFor(() => getJob(restarted.db, "TLOCAL", "EvPostCrash")?.status === "unknown", "posting-unknown");
      assert.equal(getMockModelDispatchCount(), 0);
      assert.equal(queueDepth(restarted.db), 0);
    } finally {
      restarted.stop();
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test("tampered Slack HTTP signature stays unauthorized", async () => {
    const dataDir = mkdtempSync(path.join(tmpdir(), "alice-bot-tamper-"));
    let started: StartedServer | undefined;
    try {
      started = await startServer(tempConfig(dataDir));
      const raw = JSON.stringify({ type: "url_verification", challenge: "abc" });
      const timestamp = String(Math.floor(Date.now() / 1000));
      const signature = await signSlackRequest(FAKE_SIGNING, timestamp, raw);
      const tampered = await fetch(`${started.url}/slack/events`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-slack-request-timestamp": timestamp,
          "x-slack-signature": signature,
        },
        body: `${raw} `,
      });
      assert.equal(tampered.status, 401);
    } finally {
      if (started) await started.close();
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test("second process cannot recover or steal an active lease", async () => {
    const dataDir = mkdtempSync(path.join(tmpdir(), "alice-bot-instance-"));
    const config = tempConfig(dataDir);
    const readyPath = path.join(dataDir, "holder.ready");
    const holder = spawn(
      process.execPath,
      ["--experimental-strip-types", "--input-type=module", "-e", holderScript(dataDir, readyPath)],
      { stdio: ["ignore", "pipe", "pipe"] },
    );
    try {
      await waitForFile(readyPath, "holder-ready");
      assert.equal(holder.exitCode, null);
      assert.throws(() => startRuntime(config, path.join(ROOT, "schema.sql")), /instance_already_running/);
      assert.equal(holder.exitCode, null);
    } finally {
      holder.kill("SIGKILL");
      await new Promise((resolve) => holder.on("close", resolve));
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test("after the holder exits, restart recovery can reclaim the lease", async () => {
    const dataDir = mkdtempSync(path.join(tmpdir(), "alice-bot-reclaim-"));
    const config = tempConfig(dataDir, { BOT_ENABLED: "true" });
    const readyPath = path.join(dataDir, "holder.ready");
    resetMockModelDispatchCount();
    const holder = spawn(
      process.execPath,
      ["--experimental-strip-types", "--input-type=module", "-e", holderScript(dataDir, readyPath)],
      { stdio: ["ignore", "pipe", "pipe"] },
    );
    try {
      await waitForFile(readyPath, "reclaim-ready");
      holder.kill("SIGKILL");
      await new Promise((resolve) => holder.on("close", resolve));
      const restarted = startRuntime(config, path.join(ROOT, "schema.sql"));
      try {
        await waitFor(() => getJob(restarted.db, "TLOCAL", "EvHold")?.status === "sent", "reclaim-sent");
        assert.equal(getMockModelDispatchCount(), 1);
      } finally {
        restarted.stop();
      }
    } finally {
      if (holder.exitCode === null) holder.kill("SIGKILL");
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test("backup snapshot excludes an uncommitted writer and stays readable", async () => {
    const dataDir = mkdtempSync(path.join(tmpdir(), "alice-bot-writer-"));
    const backupDir = mkdtempSync(path.join(tmpdir(), "alice-bot-writer-bak-"));
    const config = tempConfig(dataDir);
    const backupPath = path.join(backupDir, "candidate-backup.sqlite");
    const readyPath = path.join(dataDir, "writer.ready");
    const donePath = path.join(dataDir, "writer.done");
    const db = openDatabase(dataDir, path.join(ROOT, "schema.sql"));
    recordReceivedJob(
      db,
      {
        teamId: "TLOCAL",
        eventId: "EvBakA",
        channelId: "CLOCAL",
        userId: "ULOCAL",
        rootTs: "13.0",
        eventTs: "13.0",
        question: "committed",
      },
      Date.now(),
      config.dedupTtlMs,
    );
    const writer = spawn(
      process.execPath,
      [
        "--experimental-strip-types",
        "--input-type=module",
        "-e",
        uncommittedWriterScript(dataDir, readyPath, donePath),
      ],
      { stdio: ["ignore", "pipe", "pipe"] },
    );
    try {
      await waitForFile(readyPath, "writer-ready");
      backupDatabase(db, dataDir, backupPath);
      writeFileSync(donePath, "done");
      await new Promise((resolve, reject) => {
        writer.on("close", (code) => (code === 0 ? resolve(undefined) : reject(new Error(`writer-${code}`))));
      });
      db.close();
      restoreDatabase(dataDir, backupPath);
      const restored = openDatabase(dataDir, path.join(ROOT, "schema.sql"));
      assert.equal(restored.get<{ integrity_check: string }>("PRAGMA integrity_check")?.integrity_check, "ok");
      assert.equal(getJob(restored, "TLOCAL", "EvBakA")?.status, "queued");
      assert.equal(getJob(restored, "TLOCAL", "EvBakB"), null);
      restored.close();
    } finally {
      if (writer.exitCode === null) writer.kill("SIGKILL");
      try { db.close(); } catch { /* already closed */ }
      rmSync(dataDir, { recursive: true, force: true });
      rmSync(backupDir, { recursive: true, force: true });
    }
  });

  test("backup during an active writer process remains consistent", async () => {
    const dataDir = mkdtempSync(path.join(tmpdir(), "alice-bot-livewrite-"));
    const backupDir = mkdtempSync(path.join(tmpdir(), "alice-bot-livewrite-bak-"));
    const config = tempConfig(dataDir);
    const backupPath = path.join(backupDir, "candidate-backup.sqlite");
    const readyPath = path.join(dataDir, "live.ready");
    const stopPath = path.join(dataDir, "live.stop");
    const db = openDatabase(dataDir, path.join(ROOT, "schema.sql"));
    const writer = spawn(
      process.execPath,
      [
        "--experimental-strip-types",
        "--input-type=module",
        "-e",
        loopingWriterScript(dataDir, readyPath, stopPath),
      ],
      { stdio: ["ignore", "pipe", "pipe"] },
    );
    try {
      await waitForFile(readyPath, "live-writer-ready");
      backupDatabase(db, dataDir, backupPath);
      writeFileSync(stopPath, "stop");
      await new Promise((resolve, reject) => {
        writer.on("close", (code) => (code === 0 ? resolve(undefined) : reject(new Error(`live-writer-${code}`))));
      });
      const snapshot = new DatabaseSync(backupPath);
      const integrity = snapshot.prepare("PRAGMA integrity_check").get() as { integrity_check?: string };
      const jobs = snapshot.prepare("SELECT COUNT(*) AS count FROM jobs").get() as { count?: number };
      snapshot.close();
      assert.equal(integrity.integrity_check, "ok");
      assert.equal((jobs.count ?? 0) >= 1, true);
    } catch (error) {
      writeFileSync(stopPath, "stop");
      throw error;
    } finally {
      if (writer.exitCode === null) writer.kill("SIGKILL");
      db.close();
      rmSync(dataDir, { recursive: true, force: true });
      rmSync(backupDir, { recursive: true, force: true });
    }
  });
});

async function waitForFile(filePath: string, label: string): Promise<void> {
  for (let i = 0; i < 80; i += 1) {
    if (existsSync(filePath)) return;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error(`timeout:${label}`);
}

function holderScript(dataDir: string, readyPath: string): string {
  return `
    import { writeFileSync } from "node:fs";
    import { openDatabase } from ${JSON.stringify(pathToFileURL(path.join(ROOT, "src/db.ts")).href)};
    import { leaseDueQueueJobs, recordReceivedJob } from ${JSON.stringify(pathToFileURL(path.join(ROOT, "src/store.ts")).href)};
    const db = openDatabase(${JSON.stringify(dataDir)}, ${JSON.stringify(path.join(ROOT, "schema.sql"))}, { exclusive: true, busyTimeoutMs: 0 });
    recordReceivedJob(db, {
      teamId: "TLOCAL",
      eventId: "EvHold",
      channelId: "CLOCAL",
      userId: "ULOCAL",
      rootTs: "14.0",
      eventTs: "14.0",
      question: "hold",
    }, Date.now(), 60000);
    const leased = leaseDueQueueJobs(db, Date.now(), 10, 60000);
    if (leased.length !== 1) throw new Error("holder-lease-failed");
    writeFileSync(${JSON.stringify(readyPath)}, String(leased[0] ? "ready" : "missing"));
    setInterval(() => {}, 1000);
    void db;
  `;
}

function uncommittedWriterScript(dataDir: string, readyPath: string, donePath: string): string {
  return `
    import { existsSync, writeFileSync } from "node:fs";
    import { openDatabase } from ${JSON.stringify(pathToFileURL(path.join(ROOT, "src/db.ts")).href)};
    const db = openDatabase(${JSON.stringify(dataDir)}, ${JSON.stringify(path.join(ROOT, "schema.sql"))});
    db.raw.exec("BEGIN IMMEDIATE");
    db.run(
      \`INSERT INTO jobs (
          team_id, event_id, channel_id, user_id, root_ts, event_ts, question,
          status, lock_until, created_at, updated_at, expires_at
        ) VALUES ('TLOCAL', 'EvBakB', 'CLOCAL', 'ULOCAL', '13.0', '13.1', 'uncommitted',
          'queued', 0, ?, ?, ?)\`,
      [Date.now(), Date.now(), Date.now() + 60000],
    );
    writeFileSync(${JSON.stringify(readyPath)}, "ready");
    while (!existsSync(${JSON.stringify(donePath)})) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    db.raw.exec("COMMIT");
    db.close();
  `;
}

function loopingWriterScript(dataDir: string, readyPath: string, stopPath: string): string {
  return `
    import { existsSync, writeFileSync } from "node:fs";
    import { openDatabase } from ${JSON.stringify(pathToFileURL(path.join(ROOT, "src/db.ts")).href)};
    import { recordReceivedJob } from ${JSON.stringify(pathToFileURL(path.join(ROOT, "src/store.ts")).href)};
    const db = openDatabase(${JSON.stringify(dataDir)}, ${JSON.stringify(path.join(ROOT, "schema.sql"))});
    let n = 0;
    while (!existsSync(${JSON.stringify(stopPath)})) {
      n += 1;
      recordReceivedJob(db, {
        teamId: "TLOCAL",
        eventId: "EvLive" + n,
        channelId: "CLOCAL",
        userId: "ULOCAL",
        rootTs: "15.0",
        eventTs: String(15 + n / 1000),
        question: "live",
      }, Date.now(), 60000);
      if (n === 1) writeFileSync(${JSON.stringify(readyPath)}, "ready");
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    db.close();
  `;
}

function leaseInChild(dataDir: string, leaseMs: number): Promise<number> {
  const script = `
    import { openDatabase } from ${JSON.stringify(pathToFileURL(path.join(ROOT, "src/db.ts")).href)};
    import { leaseDueQueueJobs } from ${JSON.stringify(pathToFileURL(path.join(ROOT, "src/store.ts")).href)};
    const db = openDatabase(${JSON.stringify(dataDir)}, ${JSON.stringify(path.join(ROOT, "schema.sql"))});
    const leased = leaseDueQueueJobs(db, Date.now(), 10, ${leaseMs});
    process.stdout.write(String(leased.length));
    db.close();
  `;
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["--experimental-strip-types", "--input-type=module", "-e", script], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    let out = "";
    let err = "";
    child.stdout.on("data", (chunk) => {
      out += String(chunk);
    });
    child.stderr.on("data", (chunk) => {
      err += String(chunk);
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) reject(new Error(err || `lease-child-${code}`));
      else resolve(Number(out));
    });
  });
}

