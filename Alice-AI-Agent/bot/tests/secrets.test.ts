import assert from "node:assert/strict";
import { chmodSync, existsSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { deleteSecret, getSecret, loadSecrets, saveSecret, secretStatus } from "../src/secrets.ts";
import { startServer } from "../src/server.ts";
import { FAKE, tempDir, testConfig } from "./helpers.ts";

const KEY = "sk-or-v1-fake-local-openrouter-0123456789";

function fileHas(filePath: string, needle: string): boolean {
  return readFileSync(filePath).includes(Buffer.from(needle));
}

describe("encrypted secret store", () => {
  test("values are never on disk in plaintext; files are 600; reload decrypts", () => {
    const dir = tempDir("alice-sec-");
    try {
      const store = loadSecrets(dir, {});
      assert.deepEqual(saveSecret(store, "OPENROUTER_API_KEY", KEY), { ok: true });
      const enc = path.join(dir, "runtime.secrets.enc");
      const keyFile = path.join(dir, "runtime.secrets.key");
      assert.ok(existsSync(enc) && existsSync(keyFile));
      assert.equal(statSync(enc).mode & 0o777, 0o600);
      assert.equal(statSync(keyFile).mode & 0o777, 0o600);
      assert.equal(fileHas(enc, KEY), false, "ciphertext must not contain the value");
      assert.equal(fileHas(enc, "OPENROUTER_API_KEY"), false, "ciphertext must not contain the id either");
      assert.equal(existsSync(path.join(dir, "runtime.secrets")), false, "no plaintext file");
      const again = loadSecrets(dir, {});
      assert.equal(getSecret(again, "OPENROUTER_API_KEY"), KEY);
      const status = secretStatus(again).find((s) => s.id === "OPENROUTER_API_KEY")!;
      assert.equal(status.present, true);
      assert.equal(status.formatOk, true);
      assert.match(status.fingerprint!, /^[0-9a-f]{8}$/);
      assert.equal(status.length, KEY.length);
      assert.equal(JSON.stringify(status).includes(KEY), false);
      // fingerprint is stable for the same value and differs for another
      assert.equal(secretStatus(store).find((s) => s.id === "OPENROUTER_API_KEY")!.fingerprint, status.fingerprint);
      saveSecret(again, "OPENROUTER_API_KEY", `${KEY}x`);
      assert.notEqual(secretStatus(again).find((s) => s.id === "OPENROUTER_API_KEY")!.fingerprint, status.fingerprint);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("legacy plaintext file is migrated, shredded and removed", () => {
    const dir = tempDir("alice-sec-");
    try {
      const legacy = path.join(dir, "runtime.secrets");
      writeFileSync(legacy, `SLACK_BOT_TOKEN=${FAKE.bot}\nIGNORED=1\n`, { mode: 0o600 });
      const store = loadSecrets(dir, {});
      assert.equal(getSecret(store, "SLACK_BOT_TOKEN"), FAKE.bot);
      assert.equal(existsSync(legacy), false);
      assert.equal(existsSync(path.join(dir, "runtime.secrets.enc")), true);
      assert.equal(getSecret(loadSecrets(dir, {}), "SLACK_BOT_TOKEN"), FAKE.bot);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("missing or tampered key material fails closed", () => {
    const dir = tempDir("alice-sec-");
    try {
      const store = loadSecrets(dir, {});
      saveSecret(store, "SLACK_APP_TOKEN", FAKE.app);
      const keyFile = path.join(dir, "runtime.secrets.key");
      const saved = readFileSync(keyFile, "utf8");
      rmSync(keyFile);
      assert.throws(() => loadSecrets(dir, {}), /secrets_key_missing/);
      writeFileSync(keyFile, "00".repeat(32) + "\n", { mode: 0o600 });
      assert.throws(() => loadSecrets(dir, {}), /secrets_decrypt_failed/);
      writeFileSync(keyFile, saved, { mode: 0o600 });
      chmodSync(keyFile, 0o644);
      assert.throws(() => loadSecrets(dir, {}), /secrets_key_permissions/);
      chmodSync(keyFile, 0o600);
      // tamper with ciphertext
      const enc = path.join(dir, "runtime.secrets.enc");
      const file = JSON.parse(readFileSync(enc, "utf8")) as { data: string };
      file.data = Buffer.from(Buffer.from(file.data, "base64").map((b, i) => (i === 0 ? b ^ 1 : b))).toString("base64");
      writeFileSync(enc, JSON.stringify(file), { mode: 0o600 });
      assert.throws(() => loadSecrets(dir, {}), /secrets_decrypt_failed/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("validation: too long, whitespace, unknown id; delete removes and persists", () => {
    const dir = tempDir("alice-sec-");
    try {
      const store = loadSecrets(dir, {});
      assert.deepEqual(saveSecret(store, "OPENGATEWAY_API_KEY", "x".repeat(1025)), { ok: false, reason: "too_long" });
      assert.deepEqual(saveSecret(store, "SLACK_BOT_TOKEN", "xoxb-a b"), { ok: false, reason: "whitespace" });
      assert.deepEqual(saveSecret(store, "GEMINI_API_KEY", "x"), { ok: false, reason: "unknown_key" });
      assert.deepEqual(saveSecret(store, "SLACK_BOT_TOKEN", "xoxp-user-token"), { ok: false, reason: "format" });
      saveSecret(store, "SLACK_BOT_TOKEN", FAKE.bot);
      assert.deepEqual(deleteSecret(store, "SLACK_BOT_TOKEN"), { ok: true });
      assert.equal(getSecret(loadSecrets(dir, {}), "SLACK_BOT_TOKEN"), "");
      // env override wins over the file but is never written to it
      const withEnv = loadSecrets(dir, { XAI_API_KEY: "xai-from-env-0123456789" });
      assert.equal(getSecret(withEnv, "XAI_API_KEY"), "xai-from-env-0123456789");
      assert.equal(fileHas(path.join(dir, "runtime.secrets.enc"), "from-env"), false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("HTTP hardening", () => {
  test("security headers, CSP without inline scripts, static scripts served, delete endpoint", async () => {
    const dir = tempDir("alice-sec-");
    const server = await startServer(testConfig(dir));
    try {
      const page = await fetch(`${server.url}/admin`);
      assert.equal(page.status, 200);
      const csp = page.headers.get("content-security-policy") ?? "";
      assert.match(csp, /default-src 'none'/);
      assert.match(csp, /script-src 'self'/);
      assert.match(csp, /frame-ancestors 'none'/);
      assert.equal(page.headers.get("x-frame-options"), "DENY");
      assert.equal(page.headers.get("cache-control"), "no-store");
      assert.equal(page.headers.get("x-content-type-options"), "nosniff");
      const html = await page.text();
      assert.equal(/<script(?![^>]*src=)/i.test(html), false, "no inline script blocks");
      assert.match(html, /src="\/static\/admin\.js"/);
      const js = await fetch(`${server.url}/static/admin.js`);
      assert.equal(js.status, 200);
      assert.match(js.headers.get("content-type") ?? "", /javascript/);
      assert.equal((await fetch(`${server.url}/static/../schema.sql`)).status, 404);
      assert.equal((await fetch(`${server.url}/static/admin.js`, { headers: { "cf-ray": "r" } })).status, 403);
      const api = await fetch(`${server.url}/api/admin/status`);
      assert.equal(api.headers.get("content-security-policy"), null, "CSP only on HTML");
      assert.equal(api.headers.get("cross-origin-resource-policy"), "same-origin");

      const csrfRes = await fetch(`${server.url}/api/csrf`);
      const csrf = ((await csrfRes.json()) as { csrf: string }).csrf;
      const cookie = (csrfRes.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
      const headers = { "content-type": "application/json", "x-csrf-token": csrf, cookie };
      await fetch(`${server.url}/api/admin/keys`, { method: "POST", headers, body: JSON.stringify({ id: "OPENROUTER_API_KEY", value: KEY }) });
      const keys = (await (await fetch(`${server.url}/api/admin/keys`)).json()) as { keys: Array<{ id: string; present: boolean; fingerprint: string | null }> };
      const row = keys.keys.find((k) => k.id === "OPENROUTER_API_KEY")!;
      assert.equal(row.present, true);
      assert.match(row.fingerprint!, /^[0-9a-f]{8}$/);
      const del = await fetch(`${server.url}/api/admin/keys/delete`, { method: "POST", headers, body: JSON.stringify({ id: "OPENROUTER_API_KEY" }) });
      assert.equal(del.status, 200);
      const after = (await del.json()) as { keys: Array<{ id: string; present: boolean }> };
      assert.equal(after.keys.find((k) => k.id === "OPENROUTER_API_KEY")!.present, false);
      assert.equal((await fetch(`${server.url}/api/admin/keys/delete`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })).status, 403);
    } finally {
      await server.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
