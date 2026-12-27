import assert from "node:assert/strict";
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { parseCommand } from "../src/commands.ts";
import { loadConfig } from "../src/config.ts";
import {
  DEV_JOB_RETENTION_MS,
  claimNextDevJob,
  createDevJob,
  devCounts,
  ensureRunnerToken,
  expireRunningDevJobs,
  finishDevJob,
  getDevJob,
  normaliseResult,
  pruneDevJobs,
  runnerTokenPath,
} from "../src/dev.ts";
import { processJob, type RuntimeState } from "../src/engine.ts";
import { getActiveRole, loadRoleFile } from "../src/role.ts";
import { loadSecrets } from "../src/secrets.ts";
import { startServer } from "../src/server.ts";
import { getJob, recordReceivedJob } from "../src/store.ts";
import type { QueueJob } from "../src/types.ts";
import { openTestDb, tempDir, testConfig, writeFakeSecrets } from "./helpers.ts";

const ADMIN = "UADMIN";
const USER = "ULOCAL";
const REPOS = "vibe=https://github.com/example/vibe-investing,cti=https://github.com/example/cti-report";

function setup(extra: Record<string, string> = {}) {
  const dir = tempDir("alice-dev-");
  writeFakeSecrets(dir);
  const rolePath = path.join(dir, "role.md");
  writeFileSync(rolePath, "# 역할\n");
  const config = testConfig(dir, {
    BOT_ENABLED: "true",
    ALLOWED_USER_IDS: `${USER},${ADMIN}`,
    ADMIN_USER_IDS: ADMIN,
    ROLE_FILE: rolePath,
    MODEL: "mock-model",
    USER_PER_MINUTE_LIMIT: "1000",
    DEV_QUEUE: "true",
    DEV_REPOS: REPOS,
    DEV_AGENTS: "echo",
    DEV_DAILY_JOBS: "3",
    DEV_MAX_RUNNING: "1",
    DEV_JOB_TIMEOUT_MIN: "30",
    ...extra,
  });
  const db = openTestDb(dir);
  const state: RuntimeState = { db, config, botEnabled: true, secrets: loadSecrets(dir), role: getActiveRole(db, loadRoleFile(config.roleFile)) };
  let seq = 0;
  const say = async (text: string, userId = ADMIN): Promise<string> => {
    seq += 1;
    const eventId = `EvDev${seq}`;
    const ts = `1700000000.${String(seq).padStart(6, "0")}`;
    const job: QueueJob = { teamId: "TLOCAL", eventId, channelId: "CLOCAL", userId, rootTs: ts, eventTs: ts, question: text };
    assert.equal(recordReceivedJob(db, job, Date.now(), config.dedupTtlMs), true);
    const result = await processJob(state, job);
    assert.equal(result.outcome, "ack");
    return getJob(db, "TLOCAL", eventId)?.generated_text ?? "";
  };
  const queueJob = (n: number): QueueJob => ({ teamId: "TLOCAL", eventId: `Q${n}`, channelId: "CLOCAL", userId: ADMIN, rootTs: `1.${n}`, eventTs: `1.${n}`, question: "" });
  return { dir, db, config, state, say, queueJob, close: () => { db.close(); rmSync(dir, { recursive: true, force: true }); } };
}

const ID = /dev-\d{8}-[a-f0-9]{4}/;

describe("D12/P2 config", () => {
  test("DEV_REPOS accepts only github https URLs with an alias; DEV_AGENTS only known names", () => {
    const base = { HOST: "127.0.0.1", PORT: "0", DATA_DIR: "/tmp/x", PROVIDER: "claude", BOT_NAME: "t" };
    const ok = loadConfig({ ...base, DEV_REPOS: "Vibe=https://github.com/o/r.git" });
    assert.deepEqual([...ok.devRepos], [["vibe", "https://github.com/o/r"]]);
    assert.deepEqual([...loadConfig(base).devAgents], ["echo"]);
    assert.equal(loadConfig(base).devQueue, false);
    assert.equal(loadConfig(base).devDailyJobs, 100);
    assert.equal(loadConfig(base).devMaxRunning, 10);
    for (const bad of ["vibe=http://github.com/o/r", "vibe=https://gitlab.com/o/r", "=https://github.com/o/r", "a b=https://github.com/o/r", "https://github.com/o/r"]) {
      assert.throws(() => loadConfig({ ...base, DEV_REPOS: bad }), /invalid_dev_repos/, bad);
    }
    assert.throws(() => loadConfig({ ...base, DEV_AGENTS: "echo,bash" }), /invalid_dev_agents/);
  });

  test("runner token is created once, 0600, hex64, and reused", () => {
    const dir = tempDir("alice-tok-");
    try {
      const a = ensureRunnerToken(dir);
      assert.match(a, /^[a-f0-9]{64}$/);
      assert.equal(statSync(runnerTokenPath(dir)).mode & 0o777, 0o600);
      assert.equal(ensureRunnerToken(dir), a);
      assert.equal(readFileSync(runnerTokenPath(dir), "utf8").trim(), a);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("!dev command (bot side)", () => {
  test("parses; admin-only; only the queue bot accepts it", async () => {
    assert.deepEqual(parseCommand("!dev echo vibe 안녕"), { name: "dev", args: "echo vibe 안녕" });
    assert.deepEqual(parseCommand("!개발 status"), { name: "dev", args: "status" });
    const h = setup();
    try {
      assert.match(await h.say("!dev echo vibe 테스트", USER), /관리자만/);
      assert.match(await h.say("!dev"), /사용법/);
      assert.match(await h.say("!help"), /!dev/);
    } finally {
      h.close();
    }
    const other = setup({ DEV_QUEUE: "false" });
    try {
      assert.match(await other.say("!dev echo vibe 테스트"), /받지 않습니다/);
      assert.doesNotMatch(await other.say("!help"), /!dev/);
    } finally {
      other.close();
    }
  });

  test("queues within the allowlists and caps; refuses deletions, unknown repos and unconnected agents", async () => {
    const h = setup();
    try {
      const r1 = await h.say("!dev echo vibe README 오탈자 점검");
      assert.match(r1, /접수/);
      const id = ID.exec(r1)![0];
      const row = getDevJob(h.db, id)!;
      assert.equal(row.status, "queued");
      assert.equal(row.repo_url, "https://github.com/example/vibe-investing");
      assert.equal(row.instruction, "README 오탈자 점검");
      assert.equal(row.requested_by, ADMIN);

      assert.match(await h.say("!dev echo other 뭔가"), /허용되지 않은 저장소/);
      assert.match(await h.say("!dev claude vibe 뭔가"), /연결되지 않았습니다/);
      assert.match(await h.say("!dev bash vibe 뭔가"), /알 수 없는 에이전트/);
      assert.match(await h.say("!dev echo vibe 오래된 로그 폴더 삭제해 줘"), /삭제 작업은 Slack에서 받지 않습니다/);
      assert.match(await h.say("!dev echo vibe rm -rf build"), /삭제 작업은/);
      assert.match(await h.say("!dev echo vibe"), /비어 있습니다/);
      assert.match(await h.say(`!dev echo vibe ${"x".repeat(4001)}`), /너무 깁니다/);
      assert.equal(devCounts(h.db, Date.now()).today, 1, "refused requests are not counted");

      await h.say("!dev echo cti 두 번째");
      await h.say("!dev echo vibe 세 번째");
      assert.match(await h.say("!dev echo vibe 네 번째"), /상한\(3건\)/);
      assert.equal(devCounts(h.db, Date.now()).queued, 3);

      const status = await h.say("!dev status");
      assert.match(status, /대기 3 · 실행 0 · 오늘 3\/3/);
      assert.match(await h.say(`!dev status ${id}`), new RegExp(`${id}.*queued`));
      assert.match(await h.say(`!dev log ${id}`), /아직 결과가 없습니다/);
      assert.match(await h.say("!dev status dev-20000101-zzzz"), /찾을 수 없습니다/);
      assert.match(await h.say("!dev push x"), /아직 제공되지 않습니다/);

      assert.match(await h.say(`!dev cancel ${id}`), /대기 취소됨/);
      assert.equal(getDevJob(h.db, id)!.status, "cancelled");
      assert.match(await h.say(`!dev cancel ${id}`), /이미 끝난/);
    } finally {
      h.close();
    }
  });
});

describe("dev job store", () => {
  test("claim respects DEV_MAX_RUNNING and FIFO; finish checks runner and state; timeout expires; prune", () => {
    const h = setup();
    try {
      const t0 = Date.UTC(2026, 11, 27, 3, 0, 0);
      const a = createDevJob(h.db, h.config, h.queueJob(1), "echo", "vibe", "first", t0);
      const b = createDevJob(h.db, h.config, h.queueJob(2), "echo", "cti", "second", t0 + 1);
      assert.ok(a.ok && b.ok);
      assert.throws(() => createDevJob(h.db, h.config, h.queueJob(3), "echo", "nope", "x", t0), /repo_not_allowed/);

      const first = claimNextDevJob(h.db, h.config, "runner-a", t0 + 10)!;
      assert.equal(first.id, a.ok ? a.id : "");
      assert.equal(first.status, "running");
      assert.equal(first.runner_id, "runner-a");
      assert.equal(claimNextDevJob(h.db, h.config, "runner-a", t0 + 11), null, "max running = 1");

      const result = normaliseResult({ ok: true, summary: "done", branch: "alice/dev-x", changedFiles: ["a.ts", 3], testsOk: true, logTail: "tail", extra: 1 })!;
      assert.deepEqual(result, { ok: true, summary: "done", branch: "alice/dev-x", changedFiles: ["a.ts"], testsOk: true, logTail: "tail" });
      assert.equal(normaliseResult({ summary: "x" }), null);
      assert.equal(normaliseResult({ ok: true, summary: "x", branch: "bad branch;rm" })!.branch, null);

      assert.equal(finishDevJob(h.db, first.id, "runner-b", result, t0 + 20), "runner_mismatch");
      assert.equal(finishDevJob(h.db, first.id, "runner-a", result, t0 + 20), "done");
      assert.equal(finishDevJob(h.db, first.id, "runner-a", result, t0 + 21), "not_running");
      assert.equal(finishDevJob(h.db, "dev-20000101-0000", "runner-a", result, t0 + 21), "not_found");
      assert.equal(getDevJob(h.db, first.id)!.status, "done");

      const second = claimNextDevJob(h.db, h.config, "runner-a", t0 + 30)!;
      assert.equal(second.id, b.ok ? b.id : "");
      assert.equal(expireRunningDevJobs(h.db, h.config, t0 + 30 + 29 * 60_000), 0);
      assert.equal(expireRunningDevJobs(h.db, h.config, t0 + 30 + 31 * 60_000), 1);
      assert.equal(getDevJob(h.db, second.id)!.status, "timeout");
      assert.equal(finishDevJob(h.db, second.id, "runner-a", result, t0 + 40), "not_running", "late result after timeout is ignored");

      assert.equal(pruneDevJobs(h.db, t0 + DEV_JOB_RETENTION_MS - 1), 0);
      assert.equal(pruneDevJobs(h.db, t0 + DEV_JOB_RETENTION_MS + 1), 2);
    } finally {
      h.close();
    }
  });
});

describe("/api/dev/* runner API", () => {
  test("404 without DEV_QUEUE; 401 without the runner token; claim/result round trip; CSRF not required", async () => {
    const off = tempDir("alice-devsrv-off-");
    writeFakeSecrets(off);
    const offServer = await startServer(testConfig(off));
    try {
      assert.equal((await fetch(`${offServer.url}/api/dev/status`)).status, 404);
      assert.equal(existsSync(runnerTokenPath(off)), false, "no token file unless the bot owns the queue");
    } finally {
      await offServer.close();
      rmSync(off, { recursive: true, force: true });
    }

    // The server opens its own db (exclusive runtime lock), so the Slack side
    // goes through /api/chat as the local user, who is an admin here.
    const dir = tempDir("alice-devsrv-");
    writeFakeSecrets(dir);
    const config = testConfig(dir, { BOT_ENABLED: "true", ALLOWED_USER_IDS: `${USER},${ADMIN}`, ADMIN_USER_IDS: `${ADMIN},${USER}`, MODEL: "mock-model", DEV_QUEUE: "true", DEV_REPOS: REPOS, DEV_AGENTS: "echo" });
    const server = await startServer(config);
    try {
      const token = readFileSync(runnerTokenPath(dir), "utf8").trim();
      const auth = { "x-alice-runner-token": token, "x-alice-runner-id": "imac-1", "content-type": "application/json" };
      assert.equal((await fetch(`${server.url}/api/dev/status`)).status, 401);
      assert.equal((await fetch(`${server.url}/api/dev/status`, { headers: { "x-alice-runner-token": "nope" } })).status, 401);
      assert.equal((await fetch(`${server.url}/api/dev/claim`, { method: "POST", headers: { ...auth, "x-alice-runner-token": token.slice(1) + "0" } })).status, 401);

      const status = (await (await fetch(`${server.url}/api/dev/status`, { headers: auth })).json()) as { ok: boolean; runner: string; repos: Record<string, string>; agents: string[] };
      assert.equal(status.ok, true);
      assert.equal(status.runner, "imac-1");
      assert.deepEqual(status.agents, ["echo"]);
      assert.equal(status.repos.vibe, "https://github.com/example/vibe-investing");

      const empty = (await (await fetch(`${server.url}/api/dev/claim`, { method: "POST", headers: auth, body: "{}" })).json()) as { job: unknown };
      assert.equal(empty.job, null);

      const csrfRes = await fetch(`${server.url}/api/csrf`);
      const csrf = ((await csrfRes.json()) as { csrf: string }).csrf;
      const cookie = (csrfRes.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
      const chat = await fetch(`${server.url}/api/chat`, { method: "POST", headers: { "content-type": "application/json", "x-csrf-token": csrf, cookie }, body: JSON.stringify({ question: "!dev echo vibe echo me" }) });
      const reply = (await chat.json()) as { reply: string };
      assert.match(reply.reply, /접수/);
      const createdId = ID.exec(reply.reply)![0];

      const claimed = (await (await fetch(`${server.url}/api/dev/claim`, { method: "POST", headers: auth, body: "{}" })).json()) as { job: { id: string; status: string; repoUrl: string; instruction: string } };
      assert.equal(claimed.job.id, createdId);
      assert.equal(claimed.job.status, "running");
      assert.equal(claimed.job.instruction, "echo me");
      assert.equal(claimed.job.repoUrl, "https://github.com/example/vibe-investing");

      const bad = await fetch(`${server.url}/api/dev/jobs/${claimed.job.id}/result`, { method: "POST", headers: auth, body: "not json" });
      assert.equal(bad.status, 400);
      const wrongRunner = await fetch(`${server.url}/api/dev/jobs/${claimed.job.id}/result`, { method: "POST", headers: { ...auth, "x-alice-runner-id": "other" }, body: JSON.stringify({ ok: true, summary: "x" }) });
      assert.equal(wrongRunner.status, 409);
      const done = await fetch(`${server.url}/api/dev/jobs/${claimed.job.id}/result`, { method: "POST", headers: auth, body: JSON.stringify({ ok: true, summary: "echoed", changedFiles: [], testsOk: null, logTail: "l" }) });
      assert.equal(done.status, 200);
      const got = (await (await fetch(`${server.url}/api/dev/jobs/${claimed.job.id}`, { headers: auth })).json()) as { job: { status: string; postedTs: string | null; result: { summary: string } } };
      assert.equal(got.job.status, "done");
      assert.equal(got.job.result.summary, "echoed");
      assert.equal(got.job.postedTs, null, "SLACK_POST is off in tests: nothing posted, nothing failed");
      const again = await fetch(`${server.url}/api/dev/jobs/${claimed.job.id}/result`, { method: "POST", headers: auth, body: JSON.stringify({ ok: true, summary: "twice" }) });
      assert.equal(again.status, 409);
      const chatStatus = await fetch(`${server.url}/api/chat`, { method: "POST", headers: { "content-type": "application/json", "x-csrf-token": csrf, cookie }, body: JSON.stringify({ question: `!dev status ${createdId}` }) });
      assert.match(((await chatStatus.json()) as { reply: string }).reply, /완료[\s\S]*echoed/);
      assert.equal((await fetch(`${server.url}/api/dev/jobs/dev-20000101-0000`, { headers: auth })).status, 404);
      assert.equal((await fetch(`${server.url}/api/dev/jobs/../admin/keys`, { headers: auth })).status, 404);
    } finally {
      await server.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
