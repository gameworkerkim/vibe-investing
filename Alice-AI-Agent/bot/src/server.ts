import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bindHostAllowed, loadConfig, type LocalConfig } from "./config.ts";
import { AccessVerifier, accessConfigured, remoteRouteAllowed } from "./access.ts";
import { createBackup, listBackups } from "./backup.ts";
import { DEV_RESULT_MAX_BYTES, claimNextDevJob, devCounts, ensureRunnerToken, finishDevJob, getDevJob, normaliseResult, postDevResult, publicJob, runnerAuthorized, runnerIdFrom } from "./dev.ts";
import { parseSlackPayload } from "./events.ts";
import { SlackIngress } from "./ingress/receiver.ts";
import { openIngress, type SdkClientLike } from "./ingress/sdk-transport.ts";
import { startSocketAdapter, type SocketDeps, type SocketHandle, type SocketStatus } from "./ingress/ws-transport.ts";
import { ensureServiceToken, handleInternal, serviceAuthorized } from "./internal.ts";
import { logEvent } from "./log.ts";
import { MSG_DISABLED } from "./messages.ts";
import { startRuntime, setBotEnabled, type LocalRuntime } from "./runtime.ts";
import { deleteSecret, getSecret, saveSecret, secretStatus } from "./secrets.ts";
import { createCsrfToken, csrfOk, hostAllowed, mutatingMethod, originAllowed } from "./security.ts";
import { verifySlackRequest } from "./slack-verify.ts";
import { loadUserConversation, recordReceivedJob } from "./store.ts";
import { checkAccount } from "./providers/account.ts";
import { getAdapter } from "./providers/index.ts";
import { DEFAULT_API_BASE, PROVIDER_IDS, type ProviderId } from "./config.ts";
import type { QueueJob } from "./types.ts";

// Files this process creates (db, wal, secrets) are owner-only by default.
process.umask(0o077);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Requests that arrive through Cloudflare carry these headers. Until Access
// JWT verification exists (D8), everything but /health and the signed Slack
// path is refused on that route, regardless of Host.
// No inline scripts: page scripts are served from /static. Inline styles stay
// (static markup only). Nothing may frame, embed or be fetched cross-origin.
const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'unsafe-inline'",
  "connect-src 'self'",
  "img-src 'self' data:",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "base-uri 'none'",
].join("; ");

const STATIC_FILES: Record<string, string> = {
  "/static/admin.js": "admin.js",
  "/static/chat.js": "chat.js",
};

const TUNNEL_HEADERS = ["cf-access-jwt-assertion", "cf-connecting-ip", "cf-ray"] as const;

export function viaTunnel(headers: IncomingMessage["headers"]): boolean {
  return TUNNEL_HEADERS.some((name) => headers[name] !== undefined);
}

function send(
  res: ServerResponse,
  status: number,
  body: unknown,
  type = "application/json; charset=utf-8",
  extra: Record<string, string> = {},
): void {
  res.writeHead(status, {
    "content-type": type,
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
    "x-frame-options": "DENY",
    "cross-origin-opener-policy": "same-origin",
    "cross-origin-resource-policy": "same-origin",
    "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    ...(type.startsWith("text/html") ? { "content-security-policy": CSP } : {}),
    ...extra,
  });
  res.end(typeof body === "string" ? body : JSON.stringify(body));
}

async function readBody(req: IncomingMessage, limit: number): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buf.length;
    if (size > limit) throw new Error("too_large");
    chunks.push(buf);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function localEventId(): string {
  return `EvLocal${Date.now()}${Math.floor(Math.random() * 1000)}`;
}

export type StartedServer = {
  url: string;
  port: number;
  // Remote (Access-protected) listener, when ACCESS_PORT is set.
  accessUrl: string | null;
  accessPort: number | null;
  runtime: LocalRuntime;
  ingress: SlackIngress;
  close: () => Promise<void>;
};

export type ServerDeps = {
  socket?: SocketDeps;
  // Required when SOCKET_TRANSPORT=sdk: a constructed @slack/socket-mode client.
  createSdkClient?: (appToken: string) => SdkClientLike;
  // Test seam for provider account checks (balance/usage). Live fetch otherwise.
  accountFetch?: typeof fetch;
  // Test seam for the Cloudflare Access JWKS fetch. Live fetch otherwise.
  accessFetch?: typeof fetch;
  // Test seam for the Access clock.
  accessNow?: () => number;
};

export async function startServer(config: LocalConfig = loadConfig(), deps: ServerDeps = {}): Promise<StartedServer> {
  if (!bindHostAllowed(config.host)) {
    throw new Error("bind_host_rejected");
  }

  const runtime = startRuntime(config, path.join(ROOT, "schema.sql"));
  const ingress = new SlackIngress({ db: runtime.db, config, isBotEnabled: () => runtime.botEnabled });

  let socket: SocketHandle;
  if (config.socketMode && config.socketTransport === "sdk") {
    socket = await startSdkSocket(config, runtime, ingress, deps.createSdkClient);
  } else {
    socket = startSocketAdapter({ config, secrets: runtime.secrets, ingress }, deps.socket ?? {});
  }
  const baseStatus = runtime.status.bind(runtime);
  runtime.status = () => ({ ...baseStatus(), socket: socket.status(), ingress: { ...ingress.counts } });
  // Two listeners, two trust boundaries. The local listener keeps the loopback
  // rules below and refuses anything that looks tunnelled. The remote listener
  // (ACCESS_PORT) is the only thing a tunnel may point at: it never consults
  // Host/Origin/CF headers for privilege, requires a valid Access JWT on every
  // request, and serves only the remote route table. Nothing on it can fall
  // back to local behaviour.
  if (config.accessPort !== null && !accessConfigured(config)) {
    await socket.stop();
    runtime.stop();
    throw new Error("access_config_incomplete");
  }
  const verifier = config.accessPort !== null ? new AccessVerifier(config, { fetchImpl: deps.accessFetch, now: deps.accessNow }) : null;
  const csrfTokens = { local: createCsrfToken(), remote: createCsrfToken() };
  // D12/P2: the host runner's shared secret, created once in DATA_DIR (0600).
  // Only the bot that owns the dev queue has one.
  const runnerToken = config.devQueue ? ensureRunnerToken(config.dataDir) : null;
  const serviceToken = config.internalDir ? ensureServiceToken(config.internalDir) : null;

  const handler = (mode: "local" | "remote") => async (req: IncomingMessage, res: ServerResponse) => {
    const csrfToken = csrfTokens[mode];
    try {
      const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "127.0.0.1"}`);
      const slackPath = mode === "local" && url.pathname === "/slack/events";
      const tunnel = viaTunnel(req.headers);

      if (mode === "remote") {
        const header = req.headers["cf-access-jwt-assertion"];
        const verdict = await verifier!.verify(Array.isArray(header) ? undefined : header);
        if (!verdict.ok) {
          logEvent("access_denied", { status: verdict.reason });
          send(res, 403, { ok: false, error: "access_denied" });
          return;
        }
        if (!remoteRouteAllowed(req.method, url.pathname)) {
          logEvent("access_denied", { status: "route" });
          send(res, 403, { ok: false, error: "tunnel_blocked" });
          return;
        }
      } else {
        if (tunnel && !slackPath && url.pathname !== "/health") {
          send(res, 403, { ok: false, error: "tunnel_blocked" });
          return;
        }

        if (serviceToken !== null && !tunnel && url.pathname.startsWith("/internal/")) {
          // Container-to-container: token instead of the loopback Host rule. A
          // browser never has a reason to be here, so any Origin is refused.
          if (req.headers.origin !== undefined || !serviceAuthorized(req, serviceToken)) {
            logEvent("internal_denied", { status: "auth" });
            send(res, 401, { ok: false, error: "service_auth" });
            return;
          }
          const result = await handleInternal(runtime, req.method, url.pathname, async (limit) => JSON.parse(await readBody(req, limit)));
          send(res, result.status, result.body);
          return;
        }

        if (!slackPath && !tunnel && (!hostAllowed(req.headers.host) || !originAllowed(req.headers.origin, req.headers.host))) {
          send(res, 403, { ok: false, error: "local_only" });
          return;
        }
      }

      if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/chat")) {
        send(res, 200, await readFile(path.join(ROOT, "public", "chat.html"), "utf8"), "text/html; charset=utf-8");
        return;
      }
      if (req.method === "GET" && url.pathname === "/admin") {
        send(res, 200, await readFile(path.join(ROOT, "public", "admin.html"), "utf8"), "text/html; charset=utf-8");
        return;
      }
      if (req.method === "GET" && STATIC_FILES[url.pathname]) {
        send(res, 200, await readFile(path.join(ROOT, "public", STATIC_FILES[url.pathname]!), "utf8"), "text/javascript; charset=utf-8");
        return;
      }
      if (req.method === "GET" && url.pathname === "/health") {
        send(res, 200, { ok: true, variant: "alice-bot", provider: config.provider, productionReady: false });
        return;
      }
      if (req.method === "GET" && url.pathname === "/api/csrf") {
        send(res, 200, { ok: true, csrf: csrfToken }, "application/json; charset=utf-8", {
          "set-cookie": `kv_csrf=${csrfToken}; Path=/; SameSite=Strict; HttpOnly${mode === "remote" ? "; Secure" : ""}`,
        });
        return;
      }
      if (req.method === "GET" && url.pathname === "/api/chat/history") {
        send(res, 200, {
          ok: true,
          turns: loadUserConversation(runtime.db, config.teamId, config.localChannelId, config.localUserId, Date.now()),
        });
        return;
      }
      if (req.method === "GET" && url.pathname === "/api/admin/status") {
        const status = runtime.status() as Record<string, unknown>;
        if (mode === "remote") {
          // No key metadata (even fingerprints) leaves the machine.
          delete status.keys;
          status.remote = true;
        }
        send(res, 200, status);
        return;
      }
      if (req.method === "GET" && url.pathname === "/api/admin/keys") {
        send(res, 200, { ok: true, keys: secretStatus(runtime.secrets) });
        return;
      }
      if (req.method === "GET" && url.pathname === "/api/admin/role") {
        send(res, 200, { ok: true, role: runtime.role });
        return;
      }
      if (req.method === "GET" && url.pathname === "/api/admin/slack/identity") {
        // auth.test with the stored bot token: returns only identities (team, bot user,
        // bot id). Allowed only when live Slack is already permitted for this bot.
        if (!config.allowLiveSocket) {
          send(res, 403, { ok: false, error: "live_socket_blocked" });
          return;
        }
        const token = getSecret(runtime.secrets, "SLACK_BOT_TOKEN");
        if (!token) {
          send(res, 400, { ok: false, error: "missing_bot_token" });
          return;
        }
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 10000);
          const response = await (deps.accountFetch ?? fetch)(`${config.slackApiBase}/auth.test`, {
            method: "POST",
            headers: { authorization: `Bearer ${token}`, "content-type": "application/x-www-form-urlencoded" },
            body: "",
            redirect: "error",
            signal: controller.signal,
          });
          clearTimeout(timer);
          const data = (await response.json()) as { ok?: boolean; error?: string; team_id?: string; user_id?: string; bot_id?: string; team?: string; user?: string };
          if (!data.ok) {
            send(res, 200, { ok: false, error: data.error ?? `http_${response.status}` });
            return;
          }
          send(res, 200, {
            ok: true,
            teamId: data.team_id ?? null,
            botUserId: data.user_id ?? null,
            botId: data.bot_id ?? null,
            botName: data.user ?? null,
            configuredBotUserId: config.botUserId,
            matches: data.user_id === config.botUserId,
          });
        } catch {
          send(res, 200, { ok: false, error: "network" });
        }
        return;
      }
      if (req.method === "GET" && url.pathname === "/api/admin/backups") {
        // Local only (not in the remote route table). Manifests carry sizes and
        // hashes, never file contents.
        send(res, 200, { ok: true, dir: config.backupDir, keep: config.backupKeep, backups: listBackups(config) });
        return;
      }
      if (req.method === "GET" && url.pathname === "/api/admin/usage") {
        // Local ledger only (usage_daily); provider-side balances come from /api/admin/keys/check.
        const days = runtime.db.all<{ date_kst: string; calls: number; tokens: number; reserved_usd: number; actual_usd: number }>(
          `SELECT date_kst, calls, tokens, reserved_usd, actual_usd FROM usage_daily ORDER BY date_kst DESC LIMIT 14`,
        );
        send(res, 200, {
          ok: true,
          provider: config.provider,
          model: config.model,
          dailyBudgetUsd: config.dailyBudgetUsd,
          dailyTokenLimit: config.dailyTokenLimit,
          days,
        });
        return;
      }

      if (req.method === "POST" && slackPath) {
        const raw = await readBody(req, config.maxBodyBytes);
        const verified = await verifySlackRequest({
          signingSecret: getSecret(runtime.secrets, "SLACK_SIGNING_SECRET"),
          timestampHeader: req.headers["x-slack-request-timestamp"]?.toString() ?? null,
          signatureHeader: req.headers["x-slack-signature"]?.toString() ?? null,
          rawBody: raw,
        });
        if (!verified) {
          send(res, 401, "unauthorized", "text/plain; charset=utf-8");
          return;
        }
        const parsed = parseSlackPayload(raw, config);
        if (parsed.kind === "invalid") {
          send(res, 400, "bad request", "text/plain; charset=utf-8");
          return;
        }
        if (parsed.kind === "challenge") {
          send(res, 200, parsed.challenge, "text/plain; charset=utf-8");
          return;
        }
        // The 200 response is the acknowledgement: it is written only after the
        // job row is committed. A storage failure answers 503 so Slack retries.
        let acked = false;
        try {
          await ingress.receive(JSON.parse(raw), async () => {
            acked = true;
            send(res, 200, "ok", "text/plain; charset=utf-8");
          });
        } catch {
          if (!acked) send(res, 503, "unavailable", "text/plain; charset=utf-8");
        }
        return;
      }

      if (url.pathname === "/api/dev" || url.pathname.startsWith("/api/dev/")) {
        // D12/P2 runner API. Local listener only: never in the remote route
        // table, and refused here again. The runner is not a browser, so it
        // authenticates with the runner token instead of the CSRF cookie.
        if (mode === "remote" || !config.devQueue || runnerToken === null) {
          send(res, 404, { ok: false, error: "not_found" });
          return;
        }
        if (!runnerAuthorized(req, runnerToken)) {
          logEvent("dev_runner_denied", { status: url.pathname });
          send(res, 401, { ok: false, error: "runner_auth" });
          return;
        }
        const runnerId = runnerIdFrom(req);
        const now = Date.now();
        if (req.method === "GET" && url.pathname === "/api/dev/status") {
          send(res, 200, { ok: true, runner: runnerId, counts: devCounts(runtime.db, now), limits: { daily: config.devDailyJobs, running: config.devMaxRunning, timeoutMin: config.devJobTimeoutMin }, agents: [...config.devAgents], repos: Object.fromEntries(config.devRepos) });
          return;
        }
        if (req.method === "POST" && url.pathname === "/api/dev/claim") {
          await readBody(req, config.maxBodyBytes);
          const job = claimNextDevJob(runtime.db, config, runnerId, now);
          send(res, 200, { ok: true, job: job ? publicJob(job) : null });
          return;
        }
        const jobMatch = /^\/api\/dev\/jobs\/(dev-\d{8}-[a-f0-9]{4})(\/result)?$/.exec(url.pathname);
        if (jobMatch && req.method === "GET" && !jobMatch[2]) {
          const job = getDevJob(runtime.db, jobMatch[1]!);
          if (!job) {
            send(res, 404, { ok: false, error: "not_found" });
            return;
          }
          send(res, 200, { ok: true, job: publicJob(job) });
          return;
        }
        if (jobMatch && req.method === "POST" && jobMatch[2]) {
          let parsed: unknown;
          try {
            parsed = JSON.parse(await readBody(req, DEV_RESULT_MAX_BYTES));
          } catch {
            send(res, 400, { ok: false, error: "bad_json" });
            return;
          }
          const result = normaliseResult(parsed);
          if (!result) {
            send(res, 400, { ok: false, error: "bad_result" });
            return;
          }
          const outcome = finishDevJob(runtime.db, jobMatch[1]!, runnerId, result, now);
          if (outcome !== "done" && outcome !== "failed") {
            send(res, outcome === "not_found" ? 404 : 409, { ok: false, error: outcome });
            return;
          }
          const row = getDevJob(runtime.db, jobMatch[1]!)!;
          try {
            await postDevResult({ config, db: runtime.db, secrets: runtime.secrets }, row);
          } catch {
            logEvent("dev_result_posted", { status: `${row.id}:error` });
          }
          send(res, 200, { ok: true, job: publicJob(getDevJob(runtime.db, row.id)!) });
          return;
        }
        send(res, 404, { ok: false, error: "not_found" });
        return;
      }

      if (mutatingMethod(req.method) && !csrfOk(req, csrfToken)) {
        send(res, 403, { ok: false, error: "csrf" });
        return;
      }

      if (req.method === "POST" && url.pathname === "/api/chat") {
        const payload = JSON.parse(await readBody(req, config.maxBodyBytes)) as { question?: string; eventId?: string };
        const question = typeof payload.question === "string" ? payload.question.trim() : "";
        if (!runtime.botEnabled) {
          send(res, 200, { ok: true, disabled: true, reply: MSG_DISABLED });
          return;
        }
        const now = Date.now();
        const eventId =
          typeof payload.eventId === "string" && payload.eventId.trim() ? payload.eventId.trim() : localEventId();
        const job: QueueJob = {
          teamId: config.teamId,
          eventId,
          channelId: config.localChannelId,
          userId: config.localUserId,
          rootTs: "local",
          eventTs: `${now / 1000}`,
          question,
        };
        const inserted = recordReceivedJob(runtime.db, job, now, config.dedupTtlMs);
        await runtime.drain();
        const turns = loadUserConversation(runtime.db, config.teamId, config.localChannelId, config.localUserId, Date.now());
        const mine = turns.find((turn) => turn.eventId === eventId);
        send(res, 200, { ok: true, duplicate: !inserted, eventId, reply: mine?.assistantText ?? "" });
        return;
      }

      if (req.method === "POST" && url.pathname === "/api/admin/bot") {
        const payload = JSON.parse(await readBody(req, config.maxBodyBytes)) as { enabled?: boolean };
        setBotEnabled(runtime, payload.enabled === true);
        send(res, 200, { ok: true, botEnabled: runtime.botEnabled });
        return;
      }
      if (req.method === "POST" && url.pathname === "/api/admin/stop") {
        setBotEnabled(runtime, false);
        send(res, 200, { ok: true, botEnabled: false, emergencyStop: true });
        return;
      }
      if (req.method === "POST" && url.pathname === "/api/admin/role") {
        const payload = JSON.parse(await readBody(req, config.maxBodyBytes)) as { text?: string };
        try {
          const role = runtime.updateRole(payload.text ?? "", config.localUserId);
          send(res, 200, { ok: true, role });
        } catch (error) {
          send(res, 400, { ok: false, error: error instanceof Error ? error.message : "role_invalid" });
        }
        return;
      }
      if (req.method === "POST" && url.pathname === "/api/admin/keys") {
        const payload = JSON.parse(await readBody(req, config.maxBodyBytes)) as { id?: string; value?: string };
        const saved = saveSecret(runtime.secrets, payload.id ?? "", payload.value ?? "");
        payload.value = "";
        if (!saved.ok) {
          logEvent("secret_rejected", { status: saved.reason });
          send(res, 400, saved);
          return;
        }
        logEvent("secret_saved", { status: payload.id ?? "" });
        send(res, 200, { ok: true, keys: secretStatus(runtime.secrets) });
        return;
      }
      if (req.method === "POST" && url.pathname === "/api/admin/keys/delete") {
        const payload = JSON.parse(await readBody(req, config.maxBodyBytes)) as { id?: string };
        const removed = deleteSecret(runtime.secrets, payload.id ?? "");
        if (!removed.ok) {
          send(res, 400, removed);
          return;
        }
        logEvent("secret_deleted", { status: payload.id ?? "" });
        send(res, 200, { ok: true, keys: secretStatus(runtime.secrets) });
        return;
      }
      if (req.method === "POST" && url.pathname === "/api/admin/backup") {
        // Local only. Online SQLite copy + secrets.enc into BACKUP_DIR/<id>/;
        // the data key stays out, so the folder alone reveals nothing.
        await readBody(req, config.maxBodyBytes);
        try {
          const manifest = await createBackup(runtime.db, config);
          send(res, 200, { ok: true, backup: manifest, backups: listBackups(config) });
        } catch (error) {
          const busy = error instanceof Error && error.message === "backup_in_progress";
          logEvent("backup_failed", { status: busy ? "in_progress" : "error" });
          send(res, busy ? 409 : 500, { ok: false, error: busy ? "backup_in_progress" : "backup_failed" });
        }
        return;
      }
      if (req.method === "POST" && url.pathname === "/api/admin/keys/check") {
        // Provider account check: one GET per provider with its stored key.
        // Closed unless ALLOW_LIVE_KEY_CHECK=true; the key is never echoed.
        if (!config.allowLiveKeyCheck) {
          send(res, 403, { ok: false, error: "live_check_disabled" });
          return;
        }
        const payload = JSON.parse(await readBody(req, config.maxBodyBytes)) as { provider?: string };
        const requested = typeof payload.provider === "string" ? payload.provider : config.provider;
        if (!(PROVIDER_IDS as readonly string[]).includes(requested)) {
          send(res, 400, { ok: false, error: "unknown_provider" });
          return;
        }
        const provider = requested as ProviderId;
        const adapter = getAdapter(provider);
        const apiBase = provider === config.provider ? config.providerApiBase : DEFAULT_API_BASE[provider];
        const result = await checkAccount({
          config,
          provider,
          apiKey: getSecret(runtime.secrets, adapter.secretId),
          apiBase,
          fetchImpl: deps.accountFetch,
        });
        logEvent("account_check", { status: result.ok ? result.kind : result.errorClass });
        send(res, 200, { ok: true, secretId: adapter.secretId, result });
        return;
      }

      send(res, 404, { ok: false, error: "not_found" });
    } catch (error) {
      const tooLarge = error instanceof Error && error.message === "too_large";
      send(res, tooLarge ? 413 : 400, { ok: false, error: tooLarge ? "too_large" : "bad_request" });
    }
  };

  const server = createServer(handler("local"));
  const remoteServer = verifier ? createServer(handler("remote")) : null;

  const listen = (srv: ReturnType<typeof createServer>, port: number) =>
    new Promise<void>((resolve, reject) => {
      srv.listen(port, config.host, () => resolve());
      srv.on("error", reject);
    });
  try {
    await listen(server, config.port);
    if (remoteServer) await listen(remoteServer, config.accessPort!);
  } catch (error) {
    server.close();
    remoteServer?.close();
    await socket.stop();
    runtime.stop();
    throw error;
  }

  const address = server.address();
  const port = typeof address === "object" && address ? address.port : config.port;
  const listenUrl = `http://127.0.0.1:${port}`;
  logEvent("alice_bot_listen", { status: listenUrl });
  let accessPort: number | null = null;
  if (remoteServer) {
    const a = remoteServer.address();
    accessPort = typeof a === "object" && a ? a.port : config.accessPort;
    logEvent("alice_bot_access_listen", { status: `http://127.0.0.1:${accessPort}` });
  }
  const baseStatus2 = runtime.status.bind(runtime);
  runtime.status = () => ({ ...baseStatus2(), access: { listener: accessPort !== null, port: accessPort, teamDomain: config.accessTeamDomain || null } });

  const closeOne = (srv: ReturnType<typeof createServer> | null) =>
    new Promise<void>((resolve, reject) => {
      if (!srv) return resolve();
      srv.closeAllConnections();
      srv.close((error) => (error ? reject(error) : resolve()));
    });

  return {
    url: listenUrl,
    port,
    accessUrl: accessPort !== null ? `http://127.0.0.1:${accessPort}` : null,
    accessPort,
    runtime,
    ingress,
    close: () =>
      socket
        .stop()
        .finally(() => undefined)
        .then(() => Promise.all([closeOne(server), closeOne(remoteServer)]))
        .then(() => runtime.stop()),
  };
}

async function startSdkSocket(
  config: LocalConfig,
  runtime: LocalRuntime,
  ingress: SlackIngress,
  createSdkClient: ServerDeps["createSdkClient"],
): Promise<SocketHandle> {
  const stats = { connected: false, reason: "not_started", failures: 0 };
  const status = (): SocketStatus => ({
    requested: true,
    connected: stats.connected,
    reason: stats.reason,
    reconnects: 0,
    received: ingress.counts.queued + ingress.counts.duplicate + ingress.counts.ignored + ingress.counts.disabled,
    acked: 0,
    failures: stats.failures,
    hellos: 0,
  });
  if (!config.allowLiveSocket) {
    stats.reason = "live_socket_blocked";
    logEvent("socket_adapter", { status: stats.reason });
    return { status, stop: async () => undefined };
  }
  const token = getSecret(runtime.secrets, "SLACK_APP_TOKEN");
  if (!token) {
    stats.reason = "missing_app_token";
    logEvent("socket_adapter", { status: stats.reason });
    return { status, stop: async () => undefined };
  }
  if (!createSdkClient) {
    stats.reason = "sdk_client_missing";
    logEvent("socket_adapter", { status: stats.reason });
    return { status, stop: async () => undefined };
  }
  const client = createSdkClient(token);
  const stop = await openIngress(
    client,
    ingress,
    (kind) => {
      stats.failures += 1;
      logEvent("socket_ingress", { status: kind });
    },
    config.socketInflightLimit,
    config.socketAckTimeoutMs,
  );
  stats.connected = true;
  stats.reason = "connected";
  return {
    status,
    stop: async () => {
      stats.connected = false;
      stats.reason = "stopped";
      await stop();
    },
  };
}

const isDirect = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) {
  const started = await startServer();
  console.log(JSON.stringify({ message: "alice_bot_ready", url: started.url }));
}
