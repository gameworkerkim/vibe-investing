import { usageSnapshot } from "./budget.ts";
import { hardCapEstablished, liveCallsAllowed, type LocalConfig } from "./config.ts";
import { openDatabase, type LocalDb } from "./db.ts";
import { handleDeadLetter, processJob, type RuntimeState } from "./engine.ts";
import { logEvent } from "./log.ts";
import { getActiveRole, loadRoleFile, setRole, type ActiveRole } from "./role.ts";
import { loadSecrets, secretStatus, type SecretStore } from "./secrets.ts";
import { socketAdapterStatus, type SocketStatus } from "./ingress/ws-transport.ts";
import {
  ackQueueJob,
  cleanupExpired,
  enqueueRetry,
  getJob,
  getSetting,
  leaseDueQueueJobs,
  queueDepth,
  recoverQueue,
  setSetting,
} from "./store.ts";
import { kstDate } from "./text.ts";

export type LocalRuntime = RuntimeState & {
  db: LocalDb;
  config: LocalConfig;
  secrets: SecretStore;
  schemaPath: string;
  roleFileText: string;
  stop: () => void;
  drain: () => Promise<void>;
  status: () => Record<string, unknown>;
  updateRole: (text: string, changedBy: string) => ActiveRole;
};

export function applyPersistedBotFlag(db: LocalDb, config: LocalConfig): boolean {
  const stored = getSetting(db, "bot_enabled");
  if (stored === "true" || stored === "false") return stored === "true";
  setSetting(db, "bot_enabled", config.botEnabled ? "true" : "false");
  return config.botEnabled;
}

export { setBotEnabled } from "./bot-flag.ts";

const drainChains = new WeakMap<RuntimeState, Promise<void>>();

async function drainQueueUnlocked(state: RuntimeState): Promise<void> {
  for (let i = 0; i < 50; i += 1) {
    const jobs = leaseDueQueueJobs(state.db, Date.now(), 10, state.config.queueLeaseMs);
    if (jobs.length === 0) return;
    for (const job of jobs) {
      if (job.attempts >= state.config.maxQueueAttempts) {
        handleDeadLetter(state, job);
        ackQueueJob(state.db, job.teamId, job.eventId);
        continue;
      }
      try {
        const result = await processJob(state, job);
        if (result.outcome === "retry") {
          enqueueRetry(
            state.db,
            job.teamId,
            job.eventId,
            Date.now() + (result.delaySeconds ?? 1) * 1000,
            result.countAttempt !== false,
          );
        } else {
          ackQueueJob(state.db, job.teamId, job.eventId);
        }
      } catch {
        logEvent("consumer_exception", { eventId: job.eventId, errorClass: "transient" });
        enqueueRetry(state.db, job.teamId, job.eventId, Date.now() + 2000, true);
      }
    }
  }
}

export async function drainQueue(state: RuntimeState): Promise<void> {
  const previous = drainChains.get(state) ?? Promise.resolve();
  const current = previous.then(
    () => drainQueueUnlocked(state),
    () => drainQueueUnlocked(state),
  );
  const tracked = current.finally(() => {
    if (drainChains.get(state) === tracked) drainChains.delete(state);
  });
  drainChains.set(state, tracked);
  await tracked;
}

export function startRuntime(config: LocalConfig, schemaPath: string): LocalRuntime {
  let db: LocalDb | undefined;
  try {
    const roleFileText = loadRoleFile(config.roleFile);
    db = openDatabase(config.dataDir, schemaPath, { exclusive: true, busyTimeoutMs: 0 });
    const recovered = recoverQueue(db, Date.now());
    if (recovered > 0) logEvent("queue_recovered", { status: String(recovered) });

    const state: RuntimeState = {
      db,
      config,
      botEnabled: applyPersistedBotFlag(db, config),
      secrets: loadSecrets(config.dataDir),
      role: getActiveRole(db, roleFileText),
    };

    let stopped = false;
    const timer = setInterval(() => {
      if (stopped) return;
      void drainQueue(state);
      cleanupExpired(db!, Date.now());
    }, 250);
    timer.unref?.();

    void drainQueue(state);

    const runtime = state as LocalRuntime;
    runtime.schemaPath = schemaPath;
    runtime.roleFileText = roleFileText;
    runtime.stop = () => {
      if (stopped) return;
      stopped = true;
      clearInterval(timer);
      db?.close();
    };
    runtime.drain = () => drainQueue(state);
    runtime.updateRole = (text, changedBy) => {
      const role = setRole(db!, text, changedBy, Date.now());
      state.role = role;
      logEvent("role_updated", { status: String(role.version) });
      return role;
    };
    runtime.status = () => {
      const dateKst = kstDate(Date.now());
      const socket: SocketStatus = socketAdapterStatus(config);
      return {
        ok: true,
        variant: "alice-bot",
        productionReady: false,
        botName: config.botName,
        provider: config.provider,
        model: config.model,
        roleName: config.roleName,
        role: { version: state.role.version, source: state.role.source, chars: state.role.text.length },
        botEnabled: state.botEnabled,
        providerMock: config.providerMock,
        allowLiveProvider: config.allowLiveProvider,
        liveCallsAllowed: liveCallsAllowed(config),
        hardCapEstablished: hardCapEstablished(config),
        slackPost: config.slackPost,
        allowLiveKeyCheck: config.allowLiveKeyCheck,
        keys: secretStatus(state.secrets),
        socket,
        jobs: jobStatusCounts(db!),
        queueDepth: queueDepth(db!),
        usage: usageSnapshot(db!, dateKst),
        dateKst,
      };
    };
    return runtime;
  } catch (error) {
    db?.close();
    throw error;
  }
}

function jobStatusCounts(db: LocalDb): Record<string, number> {
  const rows = db.all<{ status: string; count: number }>(`SELECT status, COUNT(*) AS count FROM jobs GROUP BY status`);
  const counts: Record<string, number> = {};
  for (const row of rows) counts[row.status] = row.count;
  return counts;
}

export function existingJob(state: RuntimeState, teamId: string, eventId: string) {
  return getJob(state.db, teamId, eventId);
}
