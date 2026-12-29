import type { JwtPayload, LoginEvent, WorkerEnv } from './worker_types.ts';

export function isLegacySupabaseJwtKey(key: string): boolean {
  return typeof key === 'string' && key.startsWith('eyJ') && key.split('.').length === 3;
}
export function supabasePublishableKey(env: WorkerEnv): string {
  return env.SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY || '';
}
export function supabaseSecretKey(env: WorkerEnv): string {
  return env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || '';
}
export function supabaseApiHeaders(apiKey: string, userToken?: string | null): Record<string, string> {
  const headers: Record<string, string> = { apikey: apiKey };
  if (userToken) headers.authorization = `Bearer ${userToken}`;
  else if (isLegacySupabaseJwtKey(apiKey)) headers.authorization = `Bearer ${apiKey}`;
  return headers;
}

/** 인증 서비스가 응답하지 않을 때 요청이 끝없이 기다리지 않게 한다. */
export const upstreamTimeout = () => AbortSignal.timeout(10_000);

const enc = new TextEncoder();
const dec = new TextDecoder();

export function b64urlDecode(input: string): Uint8Array {
  const s = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = s.length % 4 ? '='.repeat(4 - (s.length % 4)) : '';
  const bin = atob(s + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
export function b64urlEncode(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decodeJwtPayload(token: string): JwtPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    return JSON.parse(dec.decode(b64urlDecode(parts[1]))) as JwtPayload;
  } catch { return null; }
}
export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 200;
}

type Jwk = JsonWebKey & { kid?: string; alg?: string; use?: string };
interface JwksCacheEntry { keys: Jwk[]; fetchedAt: number }
const jwksCache = new Map<string, JwksCacheEntry>();
const JWKS_TTL = 3600_000;
export function clearJwksCache(): void { jwksCache.clear(); }

export async function fetchJwks(url: string, fetchImpl: typeof fetch = fetch, now: () => number = Date.now, force = false): Promise<Jwk[]> {
  const cached = jwksCache.get(url);
  if (!force && cached && now() - cached.fetchedAt < JWKS_TTL) return cached.keys;
  const res = await fetchImpl(url, { headers: { accept: 'application/json' }, signal: upstreamTimeout() });
  if (!res.ok) throw new Error('JWKS_FETCH_FAILED');
  const data = await res.json() as { keys?: Jwk[] };
  if (!data || !Array.isArray(data.keys)) throw new Error('JWKS_INVALID');
  jwksCache.set(url, { keys: data.keys, fetchedAt: now() });
  return data.keys;
}

export interface VerifyOptions {
  jwksUrl: string;
  issuer: string;
  fetchImpl?: typeof fetch;
  now?: () => number;
}
export async function verifySupabaseJwt(token: string, opts: VerifyOptions): Promise<JwtPayload> {
  const now = opts.now ?? (() => Date.now()), fetchImpl = opts.fetchImpl ?? fetch;
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('JWT_INVALID');
  let header: { alg?: string; kid?: string; typ?: string };
  let payload: JwtPayload;
  try {
    header = JSON.parse(dec.decode(b64urlDecode(parts[0])));
    payload = JSON.parse(dec.decode(b64urlDecode(parts[1]))) as JwtPayload;
  } catch { throw new Error('JWT_INVALID'); }
  const alg = header.alg ?? '';
  if (!['ES256', 'RS256'].includes(alg)) throw new Error('JWT_ALG');
  const keys = await fetchJwks(opts.jwksUrl, fetchImpl, now);
  const candidates = keys.filter(k => (!header.kid || k.kid === header.kid) && (!k.alg || k.alg === alg) && (!k.use || k.use === 'sig'));
  if (!candidates.length) {
    const refreshed = await fetchJwks(opts.jwksUrl, fetchImpl, now, true);
    candidates.push(...refreshed.filter(k => (!header.kid || k.kid === header.kid) && (!k.alg || k.alg === alg) && (!k.use || k.use === 'sig')));
  }
  if (!candidates.length) throw new Error('JWT_KEY_NOT_FOUND');
  const sig = b64urlDecode(parts[2]), data = enc.encode(`${parts[0]}.${parts[1]}`);
  let verified = false;
  for (const jwk of candidates) {
    try {
      const key = await crypto.subtle.importKey('jwk', jwk, alg === 'ES256' ? { name: 'ECDSA', namedCurve: 'P-256' } : { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
      const ok = await crypto.subtle.verify(alg === 'ES256' ? { name: 'ECDSA', hash: 'SHA-256' } : { name: 'RSASSA-PKCS1-v1_5' }, key, sig, data);
      if (ok) { verified = true; break; }
    } catch { /* try next key */ }
  }
  if (!verified) throw new Error('JWT_SIGNATURE');
  const nowMs = now(), sec = Math.floor(nowMs / 1000);
  if (typeof payload.exp !== 'number' || payload.exp <= sec) throw new Error('JWT_EXPIRED');
  if (typeof payload.nbf === 'number' && payload.nbf > sec + 30) throw new Error('JWT_NOT_YET_VALID');
  if (payload.iss !== opts.issuer) throw new Error('JWT_ISSUER');
  const aud = payload.aud;
  if (!(aud === 'authenticated' || (Array.isArray(aud) && aud.includes('authenticated')))) throw new Error('JWT_AUDIENCE');
  if (!isUuid(payload.sub)) throw new Error('JWT_SUBJECT');
  return payload;
}

export async function hmacHex(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(value));
  return Array.from(new Uint8Array(sig), b => b.toString(16).padStart(2, '0')).join('');
}

export function supabaseIssuer(env: WorkerEnv): string {
  return `${(env.SUPABASE_URL ?? '').replace(/\/+$/, '')}/auth/v1`;
}
export function supabaseJwksUrl(env: WorkerEnv): string {
  return env.SUPABASE_JWKS_URL || `${supabaseIssuer(env)}/.well-known/jwks.json`;
}
export function adminEmails(env: WorkerEnv): string[] {
  return (env.ADMIN_EMAILS ?? '').split(',').map(v => v.trim().toLowerCase()).filter(Boolean);
}

export interface LoginLogInput {
  user_id?: string | null;
  email?: string | null;
  event: LoginEvent;
  ip?: string | null;
  userAgent?: string | null;
  reason?: string | null;
}
export async function writeLoginLog(env: WorkerEnv, input: LoginLogInput, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  try {
    const base = (env.SUPABASE_URL ?? '').replace(/\/+$/, ''), service = supabaseSecretKey(env), salt = env.LOG_IP_HASH_SALT;
    if (!base || !service || !salt) return false;
    const email = (input.email ?? '').trim().toLowerCase();
    const payload = {
      user_id: isUuid(input.user_id) ? input.user_id : null,
      email_hash: email ? await hmacHex(salt, `email:${email}`) : null,
      event: input.event,
      provider: 'email',
      ip_hash: input.ip ? await hmacHex(salt, `ip:${input.ip}`) : null,
      user_agent_hash: input.userAgent ? await hmacHex(salt, `ua:${input.userAgent.slice(0, 300)}`) : null,
      reason: input.reason ? input.reason.slice(0, 200) : null,
    };
    const res = await fetchImpl(`${base}/rest/v1/login_logs`, {
      method: 'POST',
      headers: { ...supabaseApiHeaders(service), 'content-type': 'application/json', prefer: 'return=minimal' },
      body: JSON.stringify(payload), signal: upstreamTimeout(),
    });
    return res.ok;
  } catch { return false; }
}

export interface SupabaseTokenResult {
  ok: boolean;
  status: number;
  data: { access_token?: string; refresh_token?: string; expires_in?: number; token_type?: string; user?: { id?: string; email?: string }; error_description?: string; msg?: string };
}
export async function supabaseToken(env: WorkerEnv, grantType: 'password' | 'refresh_token', body: Record<string, unknown>, fetchImpl: typeof fetch = fetch): Promise<SupabaseTokenResult> {
  const base = (env.SUPABASE_URL ?? '').replace(/\/+$/, ''), anon = supabasePublishableKey(env);
  if (!base || !anon) return { ok: false, status: 503, data: {} };
  try {
    const res = await fetchImpl(`${base}/auth/v1/token?grant_type=${grantType}`, {
      method: 'POST', headers: { ...supabaseApiHeaders(anon), 'content-type': 'application/json' }, body: JSON.stringify(body), signal: upstreamTimeout(),
    });
    let data: SupabaseTokenResult['data'] = {};
    try { data = await res.json() as SupabaseTokenResult['data']; } catch { /* ignore */ }
    return { ok: res.ok && typeof data.access_token === 'string', status: res.status, data };
  } catch { return { ok: false, status: 502, data: {} }; }
}

export async function supabaseLogout(env: WorkerEnv, accessToken: string, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  const base = (env.SUPABASE_URL ?? '').replace(/\/+$/, ''), anon = supabasePublishableKey(env);
  if (!base || !anon) return false;
  try {
    const res = await fetchImpl(`${base}/auth/v1/logout?scope=local`, { method: 'POST', headers: supabaseApiHeaders(anon, accessToken), signal: upstreamTimeout() });
    return res.ok;
  } catch { return false; }
}
