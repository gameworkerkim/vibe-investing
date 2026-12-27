// Unified dashboard. Loopback only: Host and Origin must be loopback, tunnelled
// requests are refused, changes need the CSRF token. Like the bots' admin pages
// it has no login, so the port must never be published.
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bindHostAllowed } from "../../bot/src/config.ts";
import { logEvent } from "../../bot/src/log.ts";
import { deleteSecret, saveSecret, secretStatus, type SecretId } from "../../bot/src/secrets.ts";
import { createCsrfToken, csrfOk, hostAllowed, originAllowed } from "../../bot/src/security.ts";
import { kstDate } from "../../bot/src/text.ts";
import { createApp, type App, type AppDeps } from "./app.ts";
import { errorText, isPaused, setPaused, usageText } from "./commands.ts";
import { loadOrchConfig, type OrchConfig } from "./config.ts";
import { getPolicy, setPolicy } from "./limits.ts";
import { SCHEDULE_ACTIONS, createSchedule, listSchedules, scheduleAction } from "./schedules.ts";
import { TASK_ACTIONS, createTask, getTask, listTasks, taskAction, type TaskAction } from "./tasks.ts";
import { audit } from "./outbox.ts";

process.umask(0o077);
const PUBLIC = path.join(path.dirname(fileURLToPath(import.meta.url)), "../public");
const SLACK_KEYS: readonly string[] = ["SLACK_BOT_TOKEN", "SLACK_APP_TOKEN"];
const MAX_BODY = 4 * 1024 * 1024;
const ACTOR = "dashboard";
const HEADERS = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "x-frame-options": "DENY",
  "cross-origin-opener-policy": "same-origin",
  "cross-origin-resource-policy": "same-origin",
  "content-security-policy": "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'",
};

function send(res: ServerResponse, status: number, body: unknown, type = "application/json; charset=utf-8", extra: Record<string, string> = {}): void {
  res.writeHead(status, { ...HEADERS, "content-type": type, ...extra });
  res.end(typeof body === "string" ? body : JSON.stringify(body));
}

async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY) throw new Error("too_large");
    chunks.push(chunk as Buffer);
  }
  const value = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}") as unknown;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("bad_request");
  return value as Record<string, unknown>;
}

function stateBody(app: App): Record<string, unknown> {
  const { db, config, monitor } = app;
  return {
    ok: true,
    mock: config.mock,
    paused: isPaused(db),
    now: app.now(),
    today: kstDate(app.now()),
    stepUsd: config.alertStepUsd,
    channels: [...config.slack.allowedChannels],
    alertChannel: config.alertChannelId,
    supervisors: config.supervisors,
    supervisor: db.get<{ to_alias: string }>(`SELECT to_alias FROM supervisor_transitions ORDER BY id DESC LIMIT 1`)?.to_alias ?? null,
    policy: getPolicy(db),
    bots: [...config.bots.keys()].map((alias) => ({ alias, reachable: monitor.reachable(alias), status: monitor.last.get(alias) ?? null })),
    schedules: listSchedules(db),
    tasks: listTasks(db),
    alerts: db.all(`SELECT severity, text, created_at FROM alerts ORDER BY created_at DESC LIMIT 30`),
    outbox: db.all(`SELECT state, COUNT(*) AS n FROM outbox GROUP BY state`),
    socket: app.socket.status(),
    slackPost: config.slack.slackPost,
    keys: secretStatus(app.secrets).filter((k) => SLACK_KEYS.includes(k.id)),
  };
}

export async function startServer(config: OrchConfig = loadOrchConfig(), deps: AppDeps = {}): Promise<{ url: string; app: App; close: () => Promise<void> }> {
  if (!bindHostAllowed(config.slack.host)) throw new Error("bind_host_rejected");
  const app = createApp(config, deps);
  const csrf = createCsrfToken();
  const str = (v: unknown) => (typeof v === "string" ? v : "");

  const change = async (pathname: string, body: Record<string, unknown>): Promise<Record<string, unknown> | null> => {
    const { db } = app;
    const now = app.now();
    if (pathname === "/api/limits") {
      const policy = setPolicy(db, config, body, ACTOR, now);
      await app.tick(true);
      return { policy };
    }
    if (pathname === "/api/pause") {
      db.transaction(() => setPaused(db, body.paused === true, ACTOR, now));
      return { paused: isPaused(db) };
    }
    if (pathname === "/api/schedules") {
      return { schedule: db.transaction(() => createSchedule(db, config, { name: str(body.name), spec: str(body.spec), action: body.action, misfire: body.misfire, channelId: str(body.channelId) || config.alertChannelId, actor: ACTOR }, now)) };
    }
    if (pathname === "/api/tasks") {
      const items = Array.isArray(body.items) ? body.items.filter((i): i is string => typeof i === "string") : [];
      const channelId = str(body.channelId) || config.alertChannelId;
      if (!config.slack.allowedChannels.has(channelId)) throw new Error("channel_not_allowed");
      return { id: db.transaction(() => createTask(db, config, { title: str(body.title), bot: str(body.bot), instruction: str(body.instruction), items, channelId, source: "dashboard", requestedBy: ACTOR }, now)) };
    }
    if (pathname === "/api/keys") {
      const id = str(body.id);
      if (!SLACK_KEYS.includes(id)) throw new Error("bad_request");
      if (body.delete === true) deleteSecret(app.secrets, id as SecretId);
      else if (!saveSecret(app.secrets, id as SecretId, str(body.value)).ok) throw new Error("bad_key_format");
      db.transaction(() => audit(db, ACTOR, body.delete === true ? "key_delete" : "key_save", id, null, now));
      return {};
    }
    const m = /^\/api\/(schedules|tasks)\/([SB]-[a-f0-9-]{6,20})\/([a-z]+)$/.exec(pathname);
    if (m && m[1] === "schedules" && SCHEDULE_ACTIONS.includes(m[3]!)) return { applied: db.transaction(() => scheduleAction(db, config, () => usageText(app, now), m[2]!, m[3]!, ACTOR, now)) };
    if (m && m[1] === "tasks" && TASK_ACTIONS.includes(m[3]!)) return { applied: db.transaction(() => taskAction(db, m[2]!, m[3] as TaskAction, ACTOR, now)) };
    return null;
  };

  const server = createServer(async (req, res) => {
    try {
      const { pathname } = new URL(req.url ?? "/", "http://127.0.0.1");
      const tunnelled = ["cf-access-jwt-assertion", "cf-connecting-ip", "cf-ray", "x-forwarded-for"].some((h) => req.headers[h] !== undefined);
      if (tunnelled || !hostAllowed(req.headers.host) || !originAllowed(req.headers.origin, req.headers.host)) return send(res, 403, { ok: false, error: "local_only" });
      if (req.method === "GET") {
        if (pathname === "/health") return send(res, 200, { ok: true, variant: "alice-orchestrator", productionReady: false });
        if (pathname === "/") return send(res, 200, readFileSync(path.join(PUBLIC, "index.html"), "utf8"), "text/html; charset=utf-8");
        if (pathname === "/app.js") return send(res, 200, readFileSync(path.join(PUBLIC, "app.js"), "utf8"), "text/javascript; charset=utf-8");
        if (pathname === "/app.css") return send(res, 200, readFileSync(path.join(PUBLIC, "app.css"), "utf8"), "text/css; charset=utf-8");
        if (pathname === "/api/csrf") return send(res, 200, { ok: true, csrf }, undefined, { "set-cookie": `kv_csrf=${csrf}; Path=/; SameSite=Strict; HttpOnly` });
        if (pathname === "/api/state") return send(res, 200, stateBody(app));
        const t = /^\/api\/tasks\/(B-[a-f0-9-]{6,20})$/.exec(pathname);
        const task = t ? getTask(app.db, t[1]!) : null;
        if (task) return send(res, 200, { ok: true, task, items: app.db.all(`SELECT seq, input, state, result, error_class, model FROM task_items WHERE task_id = ? ORDER BY seq`, [task.id]) });
        return send(res, 404, { ok: false, error: "not_found" });
      }
      if (req.method !== "POST") return send(res, 405, { ok: false, error: "method" });
      if (!csrfOk(req, csrf)) return send(res, 403, { ok: false, error: "csrf" });
      const result = await change(pathname, await readJson(req));
      return result ? send(res, 200, { ok: true, ...result }) : send(res, 404, { ok: false, error: "not_found" });
    } catch (error) {
      const code = error instanceof Error ? error.message : "";
      const text = errorText(error);
      if (!text && !["too_large", "bad_request"].includes(code)) logEvent("dashboard_error", { errorClass: error instanceof Error ? error.name : "unknown" });
      send(res, code === "too_large" ? 413 : 400, { ok: false, error: text ?? "요청을 처리하지 못했습니다." });
    }
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(config.slack.port, config.slack.host, resolve);
  }).catch(async (error) => {
    await app.stop();
    throw error;
  });
  const address = server.address();
  const url = `http://127.0.0.1:${typeof address === "object" && address ? address.port : config.slack.port}`;
  app.start();
  logEvent("alice_orchestrator_ready", { status: `${url} ${config.mock ? "mock" : "live"}` });
  return {
    url,
    app,
    async close() {
      server.closeAllConnections();
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await app.stop();
    },
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const started = await startServer();
  const shutdown = () => void started.close().then(() => process.exit(0));
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}
