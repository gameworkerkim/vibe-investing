import assert from "node:assert/strict";
import { rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { loadConfig } from "../src/config.ts";
import { buildInstructions, commonPreamble, getActiveRole, loadRoleFile, setRole } from "../src/role.ts";
import { startServer, viaTunnel } from "../src/server.ts";
import { signSlackRequest } from "../src/slack-verify.ts";
import { FAKE, ROOT, jobCount, mention, openTestDb, tempDir, testConfig, writeFakeSecrets } from "./helpers.ts";

describe("role prompt", () => {
  test("file role is used until a db version exists; db version wins afterwards", () => {
    const dir = tempDir();
    try {
      const rolePath = path.join(dir, "role.md");
      writeFileSync(rolePath, "# 역할\n파일 역할 본문\n");
      const config = testConfig(dir, { ROLE_FILE: rolePath, ROLE_NAME: "develop" });
      const db = openTestDb(dir);
      const fileText = loadRoleFile(config.roleFile);
      let role = getActiveRole(db, fileText);
      assert.equal(role.source, "file");
      assert.equal(role.version, 0);
      const instructions = buildInstructions(config, role);
      assert.ok(instructions.startsWith(commonPreamble(config)));
      assert.match(instructions, /파일 역할 본문/);
      assert.match(instructions, /"Alice-Test"/);
      assert.match(instructions, /develop 담당/);
      assert.match(instructions, /Anthropic Claude/);
      role = setRole(db, "DB 역할 v1", "ULOCAL", Date.now());
      assert.equal(role.version, 1);
      assert.equal(getActiveRole(db, fileText).text, "DB 역할 v1");
      role = setRole(db, "DB 역할 v2", "ULOCAL", Date.now());
      assert.equal(role.version, 2);
      assert.throws(() => setRole(db, "   ", "ULOCAL", Date.now()), /role_empty/);
      assert.throws(() => setRole(db, "x", "not-a-user", Date.now()), /role_changed_by_invalid/);
      db.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("missing role file fails startup closed; empty ROLE_FILE means no role body", () => {
    assert.throws(() => loadRoleFile("/nonexistent/role.md"), /role_file_missing/);
    assert.equal(loadRoleFile(""), "");
    for (const provider of ["claude", "grok", "opengateway", "openrouter", "openai"] as const) {
      const text = loadRoleFile(path.join(ROOT, "roles", `${provider}.md`));
      assert.ok(text.length > 20, `${provider} role file present`);
    }
  });

  test("config rejects unknown providers and transports", () => {
    assert.throws(() => loadConfig({ PROVIDER: "gemini" }), /invalid_provider/);
    assert.throws(() => loadConfig({ PROVIDER: "claude", SOCKET_TRANSPORT: "bolt" }), /invalid_socket_transport/);
    const legacy = loadConfig({ PROVIDER: "openai", OPENAI_MOCK: "false", OPENAI_MODEL: "gpt-x", OPENAI_INPUT_USD_PER_1M: "3" });
    assert.equal(legacy.providerMock, false);
    assert.equal(legacy.model, "gpt-x");
    assert.equal(legacy.inputUsdPer1M, 3);
    assert.equal(loadConfig({ PROVIDER: "grok" }).botName, "Alice-grok");
    assert.equal(loadConfig({ PROVIDER: "grok" }).roleName, "research");
  });
});

describe("server: tunnel guard, role endpoint, HTTP ack ordering", () => {
  test("requests carrying Cloudflare headers are refused except /health and the Slack path", async () => {
    assert.equal(viaTunnel({ "cf-ray": "abc" }), true);
    assert.equal(viaTunnel({}), false);
    const dir = tempDir();
    writeFakeSecrets(dir);
    const server = await startServer(testConfig(dir));
    try {
      const blocked = await fetch(`${server.url}/api/admin/status`, { headers: { "cf-connecting-ip": "1.2.3.4" } });
      assert.equal(blocked.status, 403);
      assert.equal(((await blocked.json()) as { error: string }).error, "tunnel_blocked");
      const keys = await fetch(`${server.url}/api/admin/keys`, { method: "POST", headers: { "cf-access-jwt-assertion": "x", "content-type": "application/json" }, body: "{}" });
      assert.equal(keys.status, 403);
      const admin = await fetch(`${server.url}/admin`, { headers: { "cf-ray": "r" } });
      assert.equal(admin.status, 403);
      const health = await fetch(`${server.url}/health`, { headers: { "cf-ray": "r" } });
      assert.equal(health.status, 200);
      const local = await fetch(`${server.url}/api/admin/status`);
      assert.equal(local.status, 200);
      const status = (await local.json()) as Record<string, unknown>;
      assert.equal(status.variant, "alice-bot");
      assert.equal(status.provider, "claude");
      assert.equal(status.liveCallsAllowed, false);
    } finally {
      await server.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("role endpoint reads and versions the role", async () => {
    const dir = tempDir();
    writeFakeSecrets(dir);
    const server = await startServer(testConfig(dir));
    try {
      const before = (await (await fetch(`${server.url}/api/admin/role`)).json()) as { role: { version: number; source: string } };
      assert.equal(before.role.version, 0);
      assert.equal(before.role.source, "none");
      const csrfRes = await fetch(`${server.url}/api/csrf`);
      const csrf = ((await csrfRes.json()) as { csrf: string }).csrf;
      const cookie = (csrfRes.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
      const saved = await fetch(`${server.url}/api/admin/role`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-csrf-token": csrf, cookie },
        body: JSON.stringify({ text: "새 역할" }),
      });
      assert.equal(saved.status, 200);
      const after = (await (await fetch(`${server.url}/api/admin/role`)).json()) as { role: { version: number; text: string } };
      assert.equal(after.role.version, 1);
      assert.equal(after.role.text, "새 역할");
      const noCsrf = await fetch(`${server.url}/api/admin/role`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
      assert.equal(noCsrf.status, 403);
    } finally {
      await server.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("HTTP Slack path answers 200 only after commit and 503 on storage failure", async () => {
    const dir = tempDir();
    writeFakeSecrets(dir);
    const server = await startServer(testConfig(dir, { BOT_ENABLED: "true" }));
    try {
      const post = async (payload: unknown) => {
        const raw = JSON.stringify(payload);
        const timestamp = String(Math.floor(Date.now() / 1000));
        const signature = await signSlackRequest(FAKE.signing, timestamp, raw);
        return fetch(`${server.url}/slack/events`, {
          method: "POST",
          headers: { "content-type": "application/json", "x-slack-request-timestamp": timestamp, "x-slack-signature": signature },
          body: raw,
        });
      };
      const ok = await post(mention("EvH1", "<@UBOTLOCAL> hi", "1700000000.000001"));
      assert.equal(ok.status, 200);
      assert.equal(jobCount(server.runtime.db), 1);
      server.runtime.db.exec("CREATE TRIGGER fail_jobs BEFORE INSERT ON jobs BEGIN SELECT RAISE(ABORT, 'synthetic_failure'); END");
      const failed = await post(mention("EvH2", "<@UBOTLOCAL> hi", "1700000000.000002"));
      assert.equal(failed.status, 503);
      assert.equal(jobCount(server.runtime.db), 1);
      server.runtime.db.exec("DROP TRIGGER fail_jobs");
      const ignored = await post({ ...mention("EvH3", "<@UBOTLOCAL> hi", "1700000000.000003"), team_id: "TOTHER" });
      assert.equal(ignored.status, 200);
      assert.equal(jobCount(server.runtime.db), 1);
    } finally {
      await server.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
