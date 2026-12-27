// Cloudflare Access JWT verification for the remote admin listener (D8).
//
// Trust model: this module is used ONLY by the separate remote listener. That
// listener never grants local privileges, whatever Host/Origin/CF headers say:
// every request there needs a valid Access JWT, and only an explicit route
// table is served. Any missing configuration, fetch failure, malformed token,
// bad signature or claim mismatch is a denial (fail closed).
import { createPublicKey, verify as cryptoVerify, type KeyObject } from "node:crypto";
import { readBoundedText } from "./http-util.ts";
import type { LocalConfig } from "./config.ts";

export type AccessDenyReason =
  | "not_configured"
  | "missing"
  | "malformed"
  | "alg"
  | "kid"
  | "jwks_unavailable"
  | "signature"
  | "iss"
  | "aud"
  | "exp"
  | "nbf"
  | "iat"
  | "email"
  | "email_not_allowed";

export type AccessVerdict = { ok: true; email: string; sub: string } | { ok: false; reason: AccessDenyReason };

type Jwk = { kid?: unknown; kty?: unknown; n?: unknown; e?: unknown; alg?: unknown; use?: unknown };

const JWKS_TTL_MS = 10 * 60 * 1000;
const JWKS_MIN_REFETCH_MS = 60 * 1000;
// Past this age a cached key set is dropped even if refetching keeps failing:
// a key Cloudflare rotated out a day ago must not keep verifying tokens.
export const JWKS_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const JWKS_MAX_BYTES = 256 * 1024;
const CLOCK_SKEW_SEC = 60;
const KID = /^[A-Za-z0-9_-]{1,128}$/;

export type AccessDeps = { fetchImpl?: typeof fetch; now?: () => number };

export function accessConfigured(config: LocalConfig): boolean {
  return (
    config.accessPort !== null &&
    config.accessTeamDomain.length > 0 &&
    config.accessAud.length > 0 &&
    config.accessAllowedEmails.size > 0
  );
}

function b64url(part: string): Buffer | null {
  if (!/^[A-Za-z0-9_-]*$/.test(part) || part.length === 0) return null;
  return Buffer.from(part, "base64url");
}

function parseJson(buf: Buffer | null): Record<string, unknown> | null {
  if (!buf) return null;
  try {
    const value = JSON.parse(buf.toString("utf8")) as unknown;
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export class AccessVerifier {
  private keys = new Map<string, KeyObject>();
  private fetchedAt = -Infinity;
  private lastAttempt = -Infinity;
  private readonly fetchImpl: typeof fetch;
  private readonly now: () => number;
  private readonly config: LocalConfig;

  constructor(config: LocalConfig, deps: AccessDeps = {}) {
    this.config = config;
    this.fetchImpl = deps.fetchImpl ?? fetch;
    this.now = deps.now ?? (() => Date.now());
  }

  get jwksUrl(): string {
    return `https://${this.config.accessTeamDomain}/cdn-cgi/access/certs`;
  }

  private async refresh(): Promise<void> {
    const now = this.now();
    if (now - this.lastAttempt < JWKS_MIN_REFETCH_MS) return;
    this.lastAttempt = now;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await this.fetchImpl(this.jwksUrl, { method: "GET", redirect: "error", signal: controller.signal });
      if (response.status !== 200) return;
      const text = await readBoundedText(response, JWKS_MAX_BYTES);
      if (text === null) return;
      const body = JSON.parse(text) as { keys?: unknown };
      if (!Array.isArray(body.keys)) return;
      const next = new Map<string, KeyObject>();
      for (const raw of body.keys as Jwk[]) {
        if (typeof raw.kid !== "string" || !KID.test(raw.kid)) continue;
        if (raw.kty !== "RSA" || typeof raw.n !== "string" || typeof raw.e !== "string") continue;
        if (raw.alg !== undefined && raw.alg !== "RS256") continue;
        try {
          next.set(raw.kid, createPublicKey({ key: { kty: "RSA", n: raw.n, e: raw.e }, format: "jwk" }));
        } catch {
          // skip unusable key
        }
      }
      if (next.size === 0) return;
      this.keys = next;
      this.fetchedAt = now;
    } catch {
      // keep whatever we had; a stale-but-valid set still verifies, an empty one denies
    } finally {
      clearTimeout(timer);
    }
  }

  private async keyFor(kid: string): Promise<KeyObject | null> {
    const stale = this.now() - this.fetchedAt > JWKS_TTL_MS;
    if (stale || !this.keys.has(kid)) await this.refresh();
    if (this.now() - this.fetchedAt > JWKS_MAX_AGE_MS) {
      // refresh failed for too long: fail closed rather than trust old keys
      this.keys = new Map();
      return null;
    }
    return this.keys.get(kid) ?? null;
  }

  async verify(token: string | undefined): Promise<AccessVerdict> {
    const config = this.config;
    if (!accessConfigured(config)) return { ok: false, reason: "not_configured" };
    if (typeof token !== "string" || token.length === 0) return { ok: false, reason: "missing" };
    if (token.length > 8192) return { ok: false, reason: "malformed" };
    const parts = token.split(".");
    if (parts.length !== 3) return { ok: false, reason: "malformed" };
    const header = parseJson(b64url(parts[0]!));
    const payload = parseJson(b64url(parts[1]!));
    const signature = b64url(parts[2]!);
    if (!header || !payload || !signature) return { ok: false, reason: "malformed" };
    if (header.alg !== "RS256") return { ok: false, reason: "alg" };
    if (typeof header.kid !== "string" || !KID.test(header.kid)) return { ok: false, reason: "kid" };

    const key = await this.keyFor(header.kid);
    if (!key) return { ok: false, reason: this.keys.size === 0 ? "jwks_unavailable" : "kid" };

    let valid = false;
    try {
      valid = cryptoVerify("RSA-SHA256", Buffer.from(`${parts[0]}.${parts[1]}`), key, signature);
    } catch {
      valid = false;
    }
    if (!valid) return { ok: false, reason: "signature" };

    const nowSec = Math.floor(this.now() / 1000);
    if (payload.iss !== `https://${config.accessTeamDomain}`) return { ok: false, reason: "iss" };
    const aud = payload.aud;
    const audList = Array.isArray(aud) ? aud : [aud];
    if (!audList.some((value) => value === config.accessAud)) return { ok: false, reason: "aud" };
    if (typeof payload.exp !== "number" || payload.exp <= nowSec) return { ok: false, reason: "exp" };
    if (payload.nbf !== undefined && (typeof payload.nbf !== "number" || payload.nbf > nowSec + CLOCK_SKEW_SEC)) {
      return { ok: false, reason: "nbf" };
    }
    if (payload.iat !== undefined && (typeof payload.iat !== "number" || payload.iat > nowSec + CLOCK_SKEW_SEC)) {
      return { ok: false, reason: "iat" };
    }
    if (typeof payload.email !== "string" || payload.email.length === 0) return { ok: false, reason: "email" };
    const email = payload.email.trim().toLowerCase();
    if (!config.accessAllowedEmails.has(email)) return { ok: false, reason: "email_not_allowed" };
    const sub = typeof payload.sub === "string" ? payload.sub : "";
    return { ok: true, email, sub };
  }
}

// What the remote listener serves after a valid Access JWT. Exact pathname and
// method; anything else is refused. No key, chat, role-write, identity or
// Slack HTTP route is ever reachable here.
const REMOTE_ROUTES: ReadonlySet<string> = new Set([
  "GET /health",
  "GET /admin",
  "GET /static/admin.js",
  "GET /api/csrf",
  "GET /api/admin/status",
  "GET /api/admin/usage",
  "GET /api/admin/role",
  "POST /api/admin/bot",
  "POST /api/admin/stop",
]);

export function remoteRouteAllowed(method: string | undefined, pathname: string): boolean {
  if (!method) return false;
  // Reject anything that is not a plain, already-normalised path: no percent
  // escapes, no backslashes, no doubled slashes, no trailing slash variants.
  if (/[%\\]/.test(pathname) || pathname.includes("//") || (pathname.length > 1 && pathname.endsWith("/"))) return false;
  return REMOTE_ROUTES.has(`${method} ${pathname}`);
}
