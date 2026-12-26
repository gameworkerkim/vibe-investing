import { randomBytes, timingSafeEqual } from "node:crypto";
import type { IncomingMessage } from "node:http";

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]", "::1"]);

export function createCsrfToken(): string {
  return randomBytes(24).toString("hex");
}

// Host and Origin checks only reject unexpected browser hosts. They are not
// authentication. A tunnel can rewrite Host to loopback, so admin paths must
// not be published without a separate access control layer.
export function hostAllowed(hostHeader: string | undefined): boolean {
  if (!hostHeader) return false;
  const host = hostHeader.trim().toLowerCase();
  const name = host.startsWith("[") ? host.slice(0, host.indexOf("]") + 1) : host.split(":")[0];
  return LOOPBACK_HOSTS.has(name ?? "");
}

export function originAllowed(originHeader: string | undefined, hostHeader: string | undefined): boolean {
  if (!originHeader) return true;
  try {
    const origin = new URL(originHeader);
    if (origin.protocol !== "http:" && origin.protocol !== "https:") return false;
    if (!LOOPBACK_HOSTS.has(origin.hostname)) return false;
    if (!hostHeader) return false;
    return origin.host === hostHeader || origin.hostname === hostHeader.split(":")[0];
  } catch {
    return false;
  }
}

export function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index <= 0) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    out[key] = value;
  }
  return out;
}

export function csrfOk(req: IncomingMessage, expected: string): boolean {
  const header = req.headers["x-csrf-token"];
  const token = Array.isArray(header) ? header[0] : header;
  const cookie = parseCookies(req.headers.cookie).kv_csrf;
  if (!token || !cookie || !expected) return false;
  return safeEqual(token, expected) && safeEqual(cookie, expected);
}

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function mutatingMethod(method: string | undefined): boolean {
  return method === "POST" || method === "PUT" || method === "PATCH" || method === "DELETE";
}
