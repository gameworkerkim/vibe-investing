// Wires the pieces together: Slack ingress -> commands, scheduler, batches,
// usage monitor, outbox. One process, one database, serial ticks.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createBackup, listBackups } from "../../bot/src/backup.ts";
import { openDatabase, type LocalDb } from "../../bot/src/db.ts";
import { SlackIngress } from "../../bot/src/ingress/receiver.ts";
import { startSocketAdapter, type SocketDeps, type SocketHandle } from "../../bot/src/ingress/ws-transport.ts";
import { logEvent } from "../../bot/src/log.ts";
import { getSecret, loadSecrets, type SecretStore } from "../../bot/src/secrets.ts";
import { postThreadReply } from "../../bot/src/slack-post.ts";
import { ackQueueJob, cleanupExpired, leaseDueQueueJobs, recoverQueue, setJobStatus } from "../../bot/src/store.ts";
import { kstDate } from "../../bot/src/text.ts";
import { HttpBotClient, MockBotClient, type BotClient } from "./bots.ts";
import { errorText, isPaused, runCommand, usageText, type Ctx } from "./commands.ts";
import type { OrchConfig } from "./config.ts";
import { LimitMonitor } from "./limits.ts";
import { Supervisor } from "./nl.ts";
import { alert, deliver, enqueue, recoverOutbox, type Sender } from "./outbox.ts";
import { tickSchedules } from "./schedules.ts";
import { TaskRunner } from "./tasks.ts";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RETENTION_MS = 30 * 86_400_000;

export type AppDeps = { client?: BotClient; send?: Sender; clock?: () => number; socket?: SocketDeps };
export type App = Ctx & {
  secrets: SecretStore;
  ingress: SlackIngress;
  socket: SocketHandle;
  now: () => number;
  /** One full pass. `poll` forces a usage poll. Passes never overlap. */
  tick(poll?: boolean): Promise<void>;
  start(): void;
  stop(): Promise<void>;
};

export function createApp(config: OrchConfig, deps: AppDeps = {}): App {
  const now = deps.clock ?? Date.now;
  const db: LocalDb = openDatabase(config.slack.dataDir, path.join(HERE, "../../bot/schema.sql"), { exclusive: true, busyTimeoutMs: 0 });
  db.exec(readFileSync(path.join(HERE, "../schema.sql"), "utf8"));
  recoverQueue(db, now());
  const lost = recoverOutbox(db);
  if (lost > 0) logEvent("outbox_recovered", { status: String(lost) });
  const secrets = loadSecrets(config.slack.dataDir);

  const client = deps.client ?? (config.mock ? new MockBotClient(config.bots.keys(), () => kstDate(now())) : new HttpBotClient(config));
  let mockTs = 0;
  const send: Sender = deps.send ?? (config.mock
    ? async (m) => {
        logEvent("mock_slack", { status: m.text.split("\n")[0]!.slice(0, 80) });
        return { kind: "sent", ts: `${Math.floor(now() / 1000)}.${String((mockTs += 1)).padStart(6, "0")}` };
      }
    : (m) => postThreadReply({ config: config.slack, botToken: getSecret(secrets, "SLACK_BOT_TOKEN"), channelId: m.channelId, ...(m.threadTs ? { rootTs: m.threadTs } : {}), text: m.text }));

  const monitor = new LimitMonitor(db, config, client);
  const runner = new TaskRunner(db, config, client, (alias) => (monitor.reachable(alias) ? monitor.last.get(alias)! : null));
  const ctx: Ctx = { db, config, monitor };
  const supervisor = new Supervisor(ctx, client);
  const ingress = new SlackIngress({ db, config: config.slack, isBotEnabled: () => true, now });
  const socket = startSocketAdapter({ config: config.slack, secrets, ingress }, deps.socket ?? {});

  const answerSlack = () => {
    for (const job of leaseDueQueueJobs(db, now(), 20, 60_000)) {
      // Command effect, reply and acknowledgement commit together: a crash
      // either repeats all of it or none.
      const answer = (text: string | null) => {
        if (text !== null) enqueue(db, { key: `reply:${job.eventId}`, kind: "reply", channelId: job.channelId, threadTs: job.rootTs, text }, now());
        setJobStatus(db, job.teamId, job.eventId, "sent", now());
        ackQueueJob(db, job.teamId, job.eventId);
      };
      try {
        db.transaction(() => answer(runCommand(ctx, job, now())));
      } catch (error) {
        const known = errorText(error);
        if (!known) logEvent("command_failed", { eventId: job.eventId, errorClass: "invalid" });
        db.transaction(() => answer(known ?? "명령을 처리하지 못했습니다. 로그를 확인해 주세요."));
      }
    }
  };

  let lastPoll = -Infinity;
  let lastCleanup = -Infinity;
  let lastBackupDay = listBackups(config.slack)[0]?.createdAt ?? "";
  /** A fault in one part must not keep the others, above all the alerts, from running. */
  const guard = async (part: string, run: () => unknown): Promise<void> => {
    try {
      await run();
    } catch (error) {
      logEvent("pass_failed", { status: part, errorClass: error instanceof Error ? error.name : "unknown" });
    }
  };
  const pass = async (poll: boolean) => {
    await guard("commands", answerSlack);
    if (poll || now() - lastPoll >= config.usagePollMs) {
      lastPoll = now();
      await guard("limits", () => monitor.poll(now()));
    }
    const paused = isPaused(db);
    if (!paused) await guard("schedules", () => tickSchedules(db, config, () => usageText(ctx, now()), now()));
    // A declaration says "starting now", so none is written while everything is stopped.
    if (!paused) await guard("tasks", () => runner.gate(now()));
    await deliver(db, send, now);
    if (!isPaused(db)) await guard("tasks", () => runner.gate(now()));
    await Promise.all([guard("tasks", () => runner.step(isPaused(db), now)), guard("supervisor", () => supervisor.step(now))]);
    await deliver(db, send, now);
    if (now() - lastCleanup > 3600_000) {
      lastCleanup = now();
      cleanupExpired(db, now());
      cleanup(db, now());
      // One copy per day (KST), like the bots' own backups; the data key stays out.
      const today = kstDate(now());
      if (!lastBackupDay || kstDate(Date.parse(lastBackupDay)) !== today) {
        lastBackupDay = new Date(now()).toISOString();
        await createBackup(db, config.slack, now()).catch(() => {
          alert(db, config.alertChannelId, `backup:${today}`, "error", "오케스트레이터 백업에 실패했습니다. 디스크 여유를 확인해 주세요.", now());
        });
      }
    }
  };

  let chain: Promise<void> = Promise.resolve();
  let timer: ReturnType<typeof setTimeout> | null = null;
  let stopped = false;
  const tick = (poll = false) => {
    const run = chain.then(() => (stopped ? undefined : pass(poll)));
    chain = run.catch(() => undefined);
    return run;
  };
  const loop = () => {
    if (stopped) return;
    timer = setTimeout(() => {
      tick().catch((error: unknown) => logEvent("tick_failed", { errorClass: error instanceof Error ? error.name : "unknown" })).finally(loop);
    }, config.tickMs);
  };
  return {
    ...ctx, secrets, ingress, socket, now, tick,
    start: loop,
    async stop() {
      stopped = true;
      if (timer) clearTimeout(timer);
      await socket.stop();
      await chain;
      db.close();
    },
  };
}

export function cleanup(db: LocalDb, now: number): void {
  const old = now - RETENTION_MS;
  db.transaction(() => {
    db.run(`DELETE FROM task_items WHERE task_id IN (SELECT id FROM tasks WHERE finished_at <= ?)`, [old]);
    db.run(`DELETE FROM assignments WHERE task_id IN (SELECT id FROM tasks WHERE finished_at <= ?)`, [old]);
    db.run(`DELETE FROM tasks WHERE finished_at <= ?`, [old]);
    db.run(`DELETE FROM outbox WHERE state != 'queued' AND created_at <= ?`, [old]);
    db.run(`DELETE FROM intents WHERE created_at <= ?`, [old]);
    db.run(`DELETE FROM alerts WHERE created_at <= ?`, [old]);
    db.run(`DELETE FROM schedule_runs WHERE created_at <= ?`, [old]);
    db.run(`DELETE FROM usage_steps WHERE date_kst < ?`, [kstDate(old)]);
  });
}
