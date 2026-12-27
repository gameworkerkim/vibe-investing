import assert from "node:assert/strict";
import { generateKeyPairSync, sign, type KeyObject } from "node:crypto";
import { request as httpRequest } from "node:http";
import { describe, test } from "node:test";
import { AccessVerifier, remoteRouteAllowed, JWKS_MAX_AGE_MS } from "../src/access.ts";
import { loadConfig } from "../src/config.ts";
import { startServer } from "../src/server.ts";
import { tempDir, testConfig } from "./helpers.ts";

const TEAM = "alice-test.cloudflareaccess.com";
const AUD = "a".repeat(64);
const EMAIL = "owner@example.com";

function keypair() {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  return { publicKey, privateKey };
}
function jwk(pub: KeyObject, kid: string) {
  const k = pub.export({ format: "jwk" }) as { kty: string; n: string; e: string };
  return { kid, kty: k.kty, n: k.n, e: k.e, alg: "RS256", use: "sig" };
}
function b64(obj: unknown): string {
  return Buffer.from(JSON.stringify(obj)).toString("base64url");
}
function jwt(priv: KeyObject, header: Record<string, unknown>, payload: Record<string, unknown>): string {
  const h = b64(header);
  const p = b64(payload);
  const sig = sign("RSA-SHA256", Buffer.from(`${h}.${p}`), priv).toString("base64url");
  return `${h}.${p}.${sig}`;
}
function claims(extra: Record<string, unknown> = {}) {
  const now = Math.floor(Date.now() / 1000);
  return { iss: `https://${TEAM}`, aud: [AUD], exp: now + 600, iat: now - 5, nbf: now - 5, email: EMAIL, sub: "user-1", ...extra };
}
function jwksFetch(keys: unknown[], opts: { status?: number; fail?: boolean } = {}): typeof fetch {
  return (async (input: string | URL | Request) => {
    const url = String(input);
    assert.equal(url, `https://${TEAM}/cdn-cgi/access/certs`);
    if (opts.fail) throw new Error("network");
    return new Response(JSON.stringify({ keys }), { status: opts.status ?? 200, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
}
// fetch() cannot override Host; use node:http for forged-Host cases.
function rawGet(url: string, headers: Record<string, string>): Promise<{ status: number; body: string }> {
  const u = new URL(url);
  return new Promise((resolve, reject) => {
    const req = httpRequest({ host: u.hostname, port: u.port, path: u.pathname, method: "GET", headers, setHost: false }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (c) => (body += c));
      res.on("end", () => resolve({ status: res.statusCode ?? 0, body }));
    });
    req.on("error", reject);
    req.end();
  });
}

const ACCESS_ENV = { ACCESS_PORT: "0", ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD, ACCESS_ALLOWED_EMAILS: EMAIL };

async function csrfHeaders(url: string, extra: Record<string, string>): Promise<Record<string, string>> {
  const res = await fetch(`${url}/api/csrf`, { headers: extra });
  assert.equal(res.status, 200);
  const setCookie = res.headers.get("set-cookie") ?? "";
  const csrf = ((await res.json()) as { csrf: string }).csrf;
  return { ...extra, "content-type": "application/json", "x-csrf-token": csrf, cookie: setCookie.split(";")[0] ?? "", _setCookie: setCookie };
}

describe("Access verifier (unit)", () => {
  const { publicKey, privateKey } = keypair();
  const cfg = loadConfig({ PROVIDER: "claude", ...ACCESS_ENV });
  const good = () => new AccessVerifier(cfg, { fetchImpl: jwksFetch([jwk(publicKey, "k1")]) });

  test("valid token passes; email is normalised", async () => {
    const v = await good().verify(jwt(privateKey, { alg: "RS256", kid: "k1", typ: "JWT" }, claims({ email: "Owner@Example.com" })));
    assert.deepEqual(v, { ok: true, email: EMAIL, sub: "user-1" });
  });
  test("every failure is a denial with a reason", async () => {
    const other = keypair();
    const cases: Array<[string, string | undefined, string]> = [
      ["missing", undefined, "missing"],
      ["malformed", "abc", "malformed"],
      ["alg none", jwt(privateKey, { alg: "none", kid: "k1" }, claims()), "alg"],
      ["alg HS256", `${b64({ alg: "HS256", kid: "k1" })}.${b64(claims())}.AAAA`, "alg"],
      ["unknown kid", jwt(privateKey, { alg: "RS256", kid: "k9" }, claims()), "kid"],
      ["forged signature", jwt(other.privateKey, { alg: "RS256", kid: "k1" }, claims()), "signature"],
      ["expired", jwt(privateKey, { alg: "RS256", kid: "k1" }, claims({ exp: Math.floor(Date.now() / 1000) - 1 })), "exp"],
      ["not yet valid", jwt(privateKey, { alg: "RS256", kid: "k1" }, claims({ nbf: Math.floor(Date.now() / 1000) + 3600 })), "nbf"],
      ["wrong aud", jwt(privateKey, { alg: "RS256", kid: "k1" }, claims({ aud: ["b".repeat(64)] })), "aud"],
      ["wrong issuer", jwt(privateKey, { alg: "RS256", kid: "k1" }, claims({ iss: "https://evil.cloudflareaccess.com" })), "iss"],
      ["no email", jwt(privateKey, { alg: "RS256", kid: "k1" }, claims({ email: undefined })), "email"],
      ["other email", jwt(privateKey, { alg: "RS256", kid: "k1" }, claims({ email: "intruder@example.com" })), "email_not_allowed"],
    ];
    for (const [name, token, reason] of cases) {
      const v = await good().verify(token);
      assert.equal(v.ok, false, name);
      assert.equal((v as { reason: string }).reason, reason, name);
    }
  });
  test("JWKS unavailable, non-200 or empty -> denied; a cached set keeps working", async () => {
    for (const f of [jwksFetch([], { fail: true }), jwksFetch([], { status: 500 }), jwksFetch([])]) {
      const v = await new AccessVerifier(cfg, { fetchImpl: f }).verify(jwt(privateKey, { alg: "RS256", kid: "k1" }, claims()));
      assert.deepEqual(v, { ok: false, reason: "jwks_unavailable" });
    }
    let calls = 0;
    const flaky: typeof fetch = (async (input: string | URL | Request) => {
      calls += 1;
      if (calls > 1) throw new Error("down");
      return jwksFetch([jwk(publicKey, "k1")])(input);
    }) as typeof fetch;
    const v = new AccessVerifier(cfg, { fetchImpl: flaky });
    assert.equal((await v.verify(jwt(privateKey, { alg: "RS256", kid: "k1" }, claims()))).ok, true);
    assert.equal((await v.verify(jwt(privateKey, { alg: "RS256", kid: "k1" }, claims()))).ok, true);
    assert.equal(calls, 1, "fresh cache is reused");
  });
  test("a cached JWKS older than JWKS_MAX_AGE_MS is dropped when refetching keeps failing", async () => {
    let t = Date.now();
    let calls = 0;
    const onceThenDown: typeof fetch = (async (input: string | URL | Request) => {
      calls += 1;
      if (calls > 1) throw new Error("down");
      return jwksFetch([jwk(publicKey, "k1")])(input);
    }) as typeof fetch;
    const v = new AccessVerifier(cfg, { fetchImpl: onceThenDown, now: () => t });
    assert.equal((await v.verify(jwt(privateKey, { alg: "RS256", kid: "k1" }, claims()))).ok, true);
    // within the max age a stale set still verifies even though refresh fails
    t += JWKS_MAX_AGE_MS - 60_000;
    assert.equal((await v.verify(jwt(privateKey, { alg: "RS256", kid: "k1" }, claims({ exp: Math.floor(t / 1000) + 300, iat: Math.floor(t / 1000), nbf: Math.floor(t / 1000) })))).ok, true);
    // past it the keys are gone and verification fails closed
    t += 120_000;
    const late = await v.verify(jwt(privateKey, { alg: "RS256", kid: "k1" }, claims({ exp: Math.floor(t / 1000) + 300, iat: Math.floor(t / 1000), nbf: Math.floor(t / 1000) })));
    assert.deepEqual(late, { ok: false, reason: "jwks_unavailable" });
  });

  test("not configured -> denied even with a good token; incomplete env refuses to start", async () => {
    const bare = loadConfig({ PROVIDER: "claude" });
    assert.equal(bare.accessPort, null);
    const v = await new AccessVerifier(bare, { fetchImpl: jwksFetch([jwk(publicKey, "k1")]) }).verify(jwt(privateKey, { alg: "RS256", kid: "k1" }, claims()));
    assert.deepEqual(v, { ok: false, reason: "not_configured" });
    assert.throws(() => loadConfig({ PROVIDER: "claude", ACCESS_TEAM_DOMAIN: "evil.example.com" }), /invalid_access_team_domain/);
    assert.throws(() => loadConfig({ PROVIDER: "claude", ACCESS_AUD: "not-hex" }), /invalid_access_aud/);
    assert.throws(() => loadConfig({ PROVIDER: "claude", ACCESS_PORT: "70000" }), /invalid_access_port/);
    for (const missing of ["ACCESS_TEAM_DOMAIN", "ACCESS_AUD", "ACCESS_ALLOWED_EMAILS"]) {
      const env = { ...ACCESS_ENV } as Record<string, string>;
      delete env[missing];
      const dir = tempDir();
      await assert.rejects(startServer(testConfig(dir, env)), /access_config_incomplete/, missing);
    }
  });
  test("remote route table: exact method+path only; variants are refused", () => {
    assert.equal(remoteRouteAllowed("GET", "/api/admin/status"), true);
    assert.equal(remoteRouteAllowed("POST", "/api/admin/stop"), true);
    for (const [m, p] of [
      ["GET", "/api/admin/keys"], ["POST", "/api/admin/keys"], ["POST", "/api/admin/keys/delete"], ["POST", "/api/admin/keys/check"],
      ["POST", "/api/chat"], ["GET", "/api/chat/history"], ["POST", "/api/admin/role"], ["GET", "/api/admin/slack/identity"],
      ["POST", "/slack/events"], ["GET", "/"], ["GET", "/chat"], ["GET", "/static/chat.js"],
      ["POST", "/api/admin/backup"], ["GET", "/api/admin/backups"], ["GET", "/api/admin/backup"],
      ["POST", "/api/dev/claim"], ["GET", "/api/dev/status"], ["GET", "/api/dev/jobs/dev-20261227-ab12"], ["POST", "/api/dev/jobs/dev-20261227-ab12/result"],
      ["POST", "/api/admin/status"], ["GET", "/api/admin/stop"], ["GET", "/API/ADMIN/STATUS"], ["GET", "/api/admin/status/"],
      ["GET", "/api/admin/%73tatus"], ["GET", "//api/admin/status"], ["GET", "/api/admin\\status"], ["HEAD", "/api/admin/status"],
      [undefined, "/api/admin/status"],
    ] as Array<[string | undefined, string]>) {
      assert.equal(remoteRouteAllowed(m, p), false, `${m} ${p}`);
    }
  });
});

describe("two listeners: local behaviour unchanged, remote never falls back to local", () => {
  const { publicKey, privateKey } = keypair();
  const good = () => jwt(privateKey, { alg: "RS256", kid: "k1" }, claims());
  const deps = { accessFetch: jwksFetch([jwk(publicKey, "k1")]) };

  test("ACCESS_PORT unset: no remote listener, local rules exactly as before", async () => {
    const dir = tempDir();
    const server = await startServer(testConfig(dir));
    try {
      assert.equal(server.accessUrl, null);
      const status = (await (await fetch(`${server.url}/api/admin/status`)).json()) as { access: { listener: boolean }; keys: unknown[] };
      assert.equal(status.access.listener, false);
      assert.ok(Array.isArray(status.keys));
      // forged CF header on the local port -> tunnel_blocked, even with a valid JWT
      const forged = await fetch(`${server.url}/api/admin/status`, { headers: { "cf-ray": "x", "cf-access-jwt-assertion": good() } });
      assert.equal(forged.status, 403);
      assert.equal(((await forged.json()) as { error: string }).error, "tunnel_blocked");
      // wrong Host on the local port -> local_only (what a tunnel without CF headers would look like)
      const badHost = await rawGet(`${server.url}/api/admin/status`, { host: "claude.alice.vibequant.cc" });
      assert.equal(badHost.status, 403);
      assert.equal((JSON.parse(badHost.body) as { error: string }).error, "local_only");
      // a missing Host header is rejected by node:http itself (400) before any handler runs
      const noHost = await rawGet(`${server.url}/api/admin/status`, {});
      assert.equal(noHost.status, 400);
      assert.equal((await fetch(`${server.url}/health`, { headers: { "cf-ray": "x" } })).status, 200);
    } finally {
      await server.close();
    }
  });

  test("remote listener: JWT required on every request, forged local headers never help", async () => {
    const dir = tempDir();
    const server = await startServer(testConfig(dir, ACCESS_ENV), deps);
    try {
      assert.ok(server.accessUrl);
      const remote = server.accessUrl!;
      // no token, loopback Host, no CF headers: still denied (no local fallback)
      const noToken = await rawGet(`${remote}/api/admin/status`, { host: "127.0.0.1" });
      assert.equal(noToken.status, 403);
      assert.equal((JSON.parse(noToken.body) as { error: string }).error, "access_denied");
      const noHostRemote = await rawGet(`${remote}/api/admin/status`, { "cf-connecting-ip": "127.0.0.1" });
      assert.equal(noHostRemote.status, 400, "no Host: rejected by node:http, never reaches a handler");
      // forged CF headers without a token
      assert.equal((await fetch(`${remote}/api/admin/status`, { headers: { "cf-connecting-ip": "127.0.0.1", "cf-ray": "abc" } })).status, 403);
      // bad tokens
      const other = keypair();
      for (const bad of [
        jwt(other.privateKey, { alg: "RS256", kid: "k1" }, claims()),
        jwt(privateKey, { alg: "RS256", kid: "k1" }, claims({ exp: 1 })),
        jwt(privateKey, { alg: "RS256", kid: "k1" }, claims({ aud: ["b".repeat(64)] })),
        jwt(privateKey, { alg: "RS256", kid: "k1" }, claims({ email: "intruder@example.com" })),
        "not.a.jwt",
      ]) {
        const r = await fetch(`${remote}/api/admin/status`, { headers: { "cf-access-jwt-assertion": bad } });
        assert.equal(r.status, 403);
        assert.equal(((await r.json()) as { error: string }).error, "access_denied");
      }
      // health also needs a token on the remote port
      assert.equal((await fetch(`${remote}/health`)).status, 403);
      // valid token: allowed routes work, keys metadata stripped, CSP on html, Secure cookie
      const auth = { "cf-access-jwt-assertion": good() };
      const status = await fetch(`${remote}/api/admin/status`, { headers: auth });
      assert.equal(status.status, 200);
      const body = (await status.json()) as { keys?: unknown; remote?: boolean; access: { listener: boolean } };
      assert.equal(body.keys, undefined, "no key metadata over the remote listener");
      assert.equal(body.remote, true);
      assert.equal(body.access.listener, true);
      const page = await fetch(`${remote}/admin`, { headers: auth });
      assert.equal(page.status, 200);
      assert.match(page.headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);
      assert.equal((await fetch(`${remote}/static/admin.js`, { headers: auth })).status, 200);
      assert.equal((await fetch(`${remote}/api/admin/usage`, { headers: auth })).status, 200);
      assert.equal((await fetch(`${remote}/api/admin/role`, { headers: auth })).status, 200);
      assert.equal((await fetch(`${remote}/health`, { headers: auth })).status, 200);
      const headers = await csrfHeaders(remote, auth);
      assert.match(headers._setCookie, /; Secure/);
      delete (headers as Record<string, string>)._setCookie;
      // on/off and emergency stop work with the remote CSRF token
      const on = await fetch(`${remote}/api/admin/bot`, { method: "POST", headers, body: JSON.stringify({ enabled: true }) });
      assert.equal(on.status, 200);
      assert.equal(((await on.json()) as { botEnabled: boolean }).botEnabled, true);
      const stop = await fetch(`${remote}/api/admin/stop`, { method: "POST", headers, body: "{}" });
      assert.equal(stop.status, 200);
      assert.equal(((await stop.json()) as { botEnabled: boolean }).botEnabled, false);
      // the remote CSRF token is not the local one
      const localCsrf = ((await (await fetch(`${server.url}/api/csrf`)).json()) as { csrf: string }).csrf;
      const cross = await fetch(`${remote}/api/admin/stop`, { method: "POST", headers: { ...auth, "content-type": "application/json", "x-csrf-token": localCsrf, cookie: `kv_csrf=${localCsrf}` }, body: "{}" });
      assert.equal(cross.status, 403);
      // sensitive routes: 403 even with a valid token and CSRF
      for (const [method, p, payload] of [
        ["GET", "/api/admin/keys", undefined], ["POST", "/api/admin/keys", { id: "ANTHROPIC_API_KEY", value: "sk-ant-x" }],
        ["POST", "/api/admin/keys/delete", { id: "ANTHROPIC_API_KEY" }], ["POST", "/api/admin/keys/check", { provider: "claude" }],
        ["POST", "/api/chat", { question: "hi" }], ["GET", "/api/chat/history", undefined], ["POST", "/api/admin/role", { text: "x" }],
        ["GET", "/api/admin/slack/identity", undefined], ["POST", "/slack/events", { type: "url_verification", challenge: "c" }],
        ["GET", "/", undefined], ["GET", "/chat", undefined], ["GET", "/static/chat.js", undefined],
        ["GET", "/API/ADMIN/STATUS", undefined], ["GET", "/api/admin/status/", undefined], ["GET", "/api/admin/%73tatus", undefined],
        ["GET", "/admin/../api/admin/keys", undefined], ["GET", "//api/admin/status", undefined], ["POST", "/api/admin/status", {}],
      ] as Array<[string, string, unknown]>) {
        const r = await fetch(`${remote}${p}`, { method, headers, body: payload === undefined ? undefined : JSON.stringify(payload) });
        assert.equal(r.status, 403, `${method} ${p}`);
        assert.equal(((await r.json()) as { error: string }).error, "tunnel_blocked", `${method} ${p}`);
      }
      // local listener still ignores the JWT and still blocks tunnel-looking requests
      const localForged = await fetch(`${server.url}/api/admin/keys`, { headers: auth });
      assert.equal(localForged.status, 403);
      assert.equal(((await localForged.json()) as { error: string }).error, "tunnel_blocked");
      assert.equal((await fetch(`${server.url}/api/admin/keys`)).status, 200, "plain loopback request unchanged");
    } finally {
      await server.close();
    }
  });
});
