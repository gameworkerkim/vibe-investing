/* LLM Lab API: `/api/v1/*` for partner keys (`anh_test_…`, later `anh_live_…`).
   Test keys receive the fixed fictional data set in lab_fixture.ts and are never
   billed. Responses and errors follow Doc/llm-lab-integration/openapi.json;
   messages are English and never repeat request content. */
import type { ExecutionCtx, Row, WorkerEnv } from './worker_types.ts';
import * as F from './lab_fixture.ts';

export const SCOPES = ['feed:read', 'changes:read', 'snapshots:read', 'news:read', 'usage:read', 'webhooks:manage', 'keys:manage'] as const;
export type Scope = typeof SCOPES[number];
export const TIERS = ['internal', 'up_to_10m', 'up_to_50m', 'up_to_100m', 'up_to_300m', 'under_500m', 'global'] as const;
export const TIER_RATE: Record<typeof TIERS[number], number> = { internal: 60, up_to_10m: 60, up_to_50m: 300, up_to_100m: 600, up_to_300m: 2400, under_500m: 4800, global: 12000 };
export const KEY_RE = /^anh_(test|live)_[A-Za-z0-9_-]{43}$/;
export const TEST_INCLUDED_QUERIES = 100000;
const LANGS = ['ko', 'en', 'ja', 'zh', 'es', 'id'], ENTITY_TYPES = ['artist', 'member', 'agency', 'release', 'chart', 'concert', 'announcement'];
const ID_RE = /^(ent|clm|art|key)_[A-Za-z0-9]{1,40}$/, ATTR_RE = /^[a-z][a-z0-9_]*(\.[a-z0-9_]+)*$/, MONTH_RE = /^[0-9]{4}-(0[1-9]|1[0-2])$/;
const MAX_BODY = 65536;

export class LabError extends Error {
  status: number; code: string; retryable: boolean; details?: { field: string; issue: string }[];
  constructor(status: number, code: string, message: string, details?: { field: string; issue: string }[], retryable = false) { super(message); this.status = status; this.code = code; this.details = details; this.retryable = retryable; }
}
const invalid = (details: { field: string; issue: string }[]) => new LabError(400, 'INVALID_PARAMETER', 'One or more parameters are not valid.', details);
const unauthorized = (message = 'A valid API key is required.') => new LabError(401, 'UNAUTHORIZED', message);
const notFound = () => new LabError(404, 'NOT_FOUND', 'The object was not found.');

/* Identifiers and secrets */
const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', ALNUM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
function randomChars(alphabet: string, n: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(n)); let out = '';
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return out;
}
export function requestId(nowMs = Date.now()): string {
  let t = nowMs, ts = '';
  for (let i = 0; i < 10; i++) { ts = CROCKFORD[t % 32] + ts; t = Math.floor(t / 32); }
  return `req_${ts}${randomChars(CROCKFORD, 16)}`;
}
export const publicId = (prefix: 'key' | 'cus') => `${prefix}_${randomChars(ALNUM, 20)}`;
export function newSecret(environment: 'test' | 'live'): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const b64 = btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  return `anh_${environment}_${b64}`;
}
export async function sha256Hex(value: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(d), b => b.toString(16).padStart(2, '0')).join('');
}
export const keyPrefix = (secret: string) => secret.slice(0, secret.indexOf('_', 4) + 7);

/* Key rows and views */
export interface KeyRow {
  id: number; public_id: string; customer_id: number; environment: 'test' | 'live'; prefix: string; label: string; scopes: string;
  created_at: string; expires_at: string; revoked_at: string | null; last_used_at: string | null;
  customer_public_id: string; customer_name: string; tier: typeof TIERS[number]; customer_status: 'active' | 'suspended';
}
const KEY_SELECT = 'SELECT k.id,k.public_id,k.customer_id,k.environment,k.prefix,k.label,k.scopes,k.created_at,k.expires_at,k.revoked_at,k.last_used_at,c.public_id AS customer_public_id,c.name AS customer_name,c.tier,c.status AS customer_status FROM lab_api_keys k JOIN lab_customers c ON c.id=k.customer_id';
export function keyStatus(k: Pick<KeyRow, 'expires_at' | 'revoked_at'>, nowMs: number): 'active' | 'expiring' | 'expired' | 'revoked' {
  if (k.revoked_at) return 'revoked';
  const left = Date.parse(k.expires_at) - nowMs;
  return left <= 0 ? 'expired' : left <= 7 * 86400_000 ? 'expiring' : 'active';
}
export const parseScopes = (s: string): Scope[] => { try { const v = JSON.parse(s); return Array.isArray(v) ? v.filter((x): x is Scope => (SCOPES as readonly string[]).includes(x)) : []; } catch { return []; } };
export function keyView(k: KeyRow, nowMs: number): Row {
  return { id: k.public_id, object: 'api_key', label: k.label, environment: k.environment, scopes: parseScopes(k.scopes), status: keyStatus(k, nowMs), created_at: k.created_at, expires_at: k.expires_at, last_used_at: k.last_used_at, allowed_cidrs: [] };
}

/* Authentication: the same 401 for a missing, malformed, unknown, expired or revoked key. */
async function authenticate(request: Request, url: URL, env: WorkerEnv, nowMs: number): Promise<KeyRow> {
  for (const p of ['key', 'api_key', 'apikey', 'access_token', 'token', 'authorization']) if (url.searchParams.has(p)) throw unauthorized('Send the key in the Authorization header, never in the URL.');
  const token = /^Bearer\s+(\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1] ?? '';
  if (!KEY_RE.test(token)) throw unauthorized();
  const row = await env.DB.prepare(`${KEY_SELECT} WHERE k.key_hash=?`).bind(await sha256Hex(token)).first<KeyRow>();
  if (!row || row.revoked_at || Date.parse(row.expires_at) <= nowMs) throw unauthorized();
  if (row.customer_status !== 'active') throw new LabError(403, 'ACCOUNT_SUSPENDED', 'The account is suspended.');
  if (row.environment !== 'test') throw new LabError(503, 'UNAVAILABLE', 'Live data is not available yet. Use a test key.');
  return row;
}
function need(key: KeyRow, scope: Scope): void {
  if (!parseScopes(key.scopes).includes(scope)) throw new LabError(403, 'INSUFFICIENT_SCOPE', 'This key does not have the required scope.', [{ field: 'scope', issue: `requires ${scope}` }]);
}

/* Query parameters */
function intParam(url: URL, name: string, min: number, max: number, fallback: number): number {
  const raw = url.searchParams.get(name);
  if (raw === null) return fallback;
  const n = /^-?\d+$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isSafeInteger(n) || n < min || n > max) throw invalid([{ field: name, issue: `must be between ${min} and ${max}` }]);
  return n;
}
function boolParam(url: URL, name: string): boolean {
  const raw = url.searchParams.get(name);
  if (raw === null || raw === 'false') return false;
  if (raw === 'true') return true;
  throw invalid([{ field: name, issue: 'must be true or false' }]);
}
function enumParam(url: URL, name: string, allowed: readonly string[]): string | null {
  const raw = url.searchParams.get(name);
  if (raw === null) return null;
  if (!allowed.includes(raw)) throw invalid([{ field: name, issue: `must be one of ${allowed.join(', ')}` }]);
  return raw;
}
const b64url = { enc: (s: string) => btoa(unescape(encodeURIComponent(s))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''), dec: (s: string) => decodeURIComponent(escape(atob(s.replaceAll('-', '+').replaceAll('_', '/')))) };
const filterHash = (s: string) => { let h = 5381; for (const ch of s) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0; return h.toString(36); };
/* Cursors are opaque offsets bound to the filter. A cursor from different filters is rejected. */
function page<T>(items: T[], url: URL, filterKey: string, limitMax = 100, limitDefault = 20): { object: 'list'; data: T[]; has_more: boolean; next_cursor: string | null } {
  const limit = intParam(url, 'limit', 1, limitMax, limitDefault), raw = url.searchParams.get('cursor');
  let offset = 0;
  if (raw !== null) {
    let c: { o?: unknown; f?: unknown } = {};
    try { c = JSON.parse(b64url.dec(raw)); } catch { throw new LabError(400, 'INVALID_CURSOR', 'The cursor is not valid for this request.'); }
    if (typeof c.o !== 'number' || !Number.isSafeInteger(c.o) || c.o < 0 || c.f !== filterHash(filterKey)) throw new LabError(400, 'INVALID_CURSOR', 'The cursor is not valid for this request.');
    offset = c.o;
  }
  const data = items.slice(offset, offset + limit), has_more = offset + limit < items.length;
  return { object: 'list', data, has_more, next_cursor: has_more ? b64url.enc(JSON.stringify({ o: offset + limit, f: filterHash(filterKey) })) : null };
}

/* Text matching for the fixture. NFC, case-insensitive, with common Korean particles removed. */
const norm = (s: string) => s.normalize('NFC').toLowerCase();
const PARTICLE = /(은|는|이|가|을|를|의|에|에서|과|와|도|로|으로|이다|다)$/;
function tokens(q: string): string[] {
  const out = new Set<string>();
  for (const t of norm(q).split(/[\s,.!?;:'"“”‘’()[\]{}<>/\\|·…]+/)) { if (!t) continue; const base = t.length > 1 ? t.replace(PARTICLE, '') : t; out.add(base || t); }
  return [...out];
}
const entityNames = (ids: string[]) => ids.flatMap(id => F.entityById(id)?.names.map(n => n.text) ?? []);
function haystack(c: F.Claim): string {
  return norm([c.text, ...c.translations.map(t => t.text ?? ''), ...entityNames(c.entity_ids), c.fact?.attribute.replaceAll('.', ' ') ?? '', String(c.fact?.value ?? '')].join(' '));
}
const RANK = { cross_checked: 0, announced: 1, disputed: 2 };
function withLanguages(c: F.Claim, languages: string[] | null): F.Claim {
  return languages ? { ...c, translations: c.translations.filter(t => languages.includes(t.language)) } : c;
}

/* Request body for POST /search: strict, so a typo in a field name is reported instead of ignored. */
async function readSearch(request: Request): Promise<{ query: string; entity_types: string[] | null; languages: string[] | null; include_disputed: boolean; limit: number }> {
  if (!/^application\/json\b/.test(request.headers.get('content-type') ?? '')) throw invalid([{ field: 'content-type', issue: 'must be application/json' }]);
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY) throw invalid([{ field: 'body', issue: `must be at most ${MAX_BODY} bytes` }]);
  let b: unknown;
  try { b = JSON.parse(text || '{}'); } catch { throw invalid([{ field: 'body', issue: 'must be valid JSON' }]); }
  if (!b || typeof b !== 'object' || Array.isArray(b)) throw invalid([{ field: 'body', issue: 'must be a JSON object' }]);
  const v = b as Row, details: { field: string; issue: string }[] = [];
  for (const k of Object.keys(v)) if (!['query', 'entity_types', 'languages', 'include_disputed', 'limit'].includes(k)) details.push({ field: k, issue: 'is not a known field' });
  if (typeof v.query !== 'string' || v.query.normalize('NFC').trim().length < 1 || v.query.length > 500) details.push({ field: 'query', issue: 'must be a string of 1 to 500 characters' });
  const list = (name: string, allowed: string[], minItems: number): string[] | null => {
    if (v[name] === undefined) return null;
    const a = v[name];
    if (!Array.isArray(a) || a.length < minItems || new Set(a).size !== a.length || a.some(x => !allowed.includes(x))) { details.push({ field: name, issue: `must be a list of distinct values from ${allowed.join(', ')}` }); return null; }
    return a as string[];
  };
  const entity_types = list('entity_types', ENTITY_TYPES, 0), languages = list('languages', LANGS, 1);
  if (v.include_disputed !== undefined && typeof v.include_disputed !== 'boolean') details.push({ field: 'include_disputed', issue: 'must be true or false' });
  if (v.limit !== undefined && (!Number.isSafeInteger(v.limit) || v.limit < 1 || v.limit > 20)) details.push({ field: 'limit', issue: 'must be between 1 and 20' });
  if (details.length) throw invalid(details);
  return { query: v.query, entity_types, languages, include_disputed: v.include_disputed === true, limit: v.limit ?? 5 };
}

function etagMatch(request: Request, etag: string): boolean {
  const h = request.headers.get('if-none-match');
  return !!h && h.split(',').map(s => s.trim().replace(/^W\//, '')).includes(etag);
}
const kstDate = (nowMs: number) => new Date(nowMs + 9 * 3600_000).toISOString().slice(0, 10);

/* Routing */
type Ctx = { request: Request; url: URL; env: WorkerEnv; key: KeyRow; nowMs: number; rid: string };
type Out = { status: number; body?: unknown; headers?: Record<string, string> };

async function route(c: Ctx, path: string): Promise<Out> {
  const { request, url, env, key, nowMs } = c, method = request.method;
  let m: RegExpExecArray | null;
  if (path === '/search' && method === 'POST') {
    need(key, 'feed:read');
    const q = await readSearch(request), words = tokens(q.query);
    const hits = F.CLAIMS
      .filter(cl => (q.include_disputed || cl.verification_status !== 'disputed') && (!q.entity_types || cl.entity_ids.some(id => q.entity_types!.includes(F.entityById(id)?.type ?? ''))))
      .map(cl => { const hay = haystack(cl), n = words.filter(w => hay.includes(w)).length; return { score: words.length ? Math.round(n / words.length * 100) / 100 : 0, claim: cl }; })
      .filter(h => h.score > 0)
      .sort((a, b) => b.score - a.score || RANK[a.claim.verification_status] - RANK[b.claim.verification_status] || a.claim.id.localeCompare(b.claim.id))
      .slice(0, q.limit)
      .map(h => ({ score: h.score, entity_ids: h.claim.entity_ids, claim: withLanguages(h.claim, q.languages) }));
    return { status: 200, body: { object: 'list', data: hits } };
  }
  if (path === '/entities' && method === 'GET') {
    need(key, 'feed:read');
    const q = url.searchParams.get('q');
    if (q === null || q.normalize('NFC').trim().length < 1 || q.length > 100) throw invalid([{ field: 'q', issue: 'must be a string of 1 to 100 characters' }]);
    const type = enumParam(url, 'type', ENTITY_TYPES), nq = norm(q).trim();
    const score = (e: F.Entity) => Math.max(0, ...e.names.map(n => { const t = norm(n.text); return t === nq ? 3 : t.includes(nq) ? 2 : t.length > 1 && nq.includes(t) ? 1 : 0; }));
    const items = F.ENTITIES.filter(e => (!type || e.type === type) && score(e) > 0).sort((a, b) => score(b) - score(a) || (a.state === 'merged' ? 1 : 0) - (b.state === 'merged' ? 1 : 0) || a.id.localeCompare(b.id));
    return { status: 200, body: page(items, url, `entities:${nq}:${type ?? ''}`) };
  }
  if ((m = /^\/entities\/([^/]+)$/.exec(path)) && method === 'GET') {
    need(key, 'feed:read');
    const e = ID_RE.test(m[1]) ? F.entityById(m[1]) : null;
    if (!e) throw notFound();
    const etag = `"${e.id}.v${e.version}"`;
    return etagMatch(request, etag) ? { status: 304, headers: { etag } } : { status: 200, body: e, headers: { etag } };
  }
  if ((m = /^\/entities\/([^/]+)\/claims$/.exec(path)) && method === 'GET') {
    need(key, 'feed:read');
    const e = ID_RE.test(m[1]) ? F.entityById(m[1]) : null;
    if (!e) throw notFound();
    const attribute = url.searchParams.get('attribute'), disputed = boolParam(url, 'include_disputed');
    if (attribute !== null && (!ATTR_RE.test(attribute) || attribute.length > 80)) throw invalid([{ field: 'attribute', issue: 'must be a dotted lowercase name of at most 80 characters' }]);
    const items = F.CLAIMS.filter(cl => cl.entity_ids.includes(e.id) && (disputed || cl.verification_status !== 'disputed') && (!attribute || cl.fact?.attribute === attribute)).sort((a, b) => a.id.localeCompare(b.id));
    return { status: 200, body: page(items, url, `entity-claims:${e.id}:${attribute ?? ''}:${disputed}`) };
  }
  if ((m = /^\/claims\/([^/]+)$/.exec(path)) && method === 'GET') {
    need(key, 'feed:read');
    if (!ID_RE.test(m[1])) throw notFound();
    const t = F.tombstoneById(m[1]);
    if (t) return { status: 410, body: { error: { code: 'OBJECT_GONE', message: 'The object is no longer supplied.', request_id: c.rid, retryable: false }, tombstone: t } };
    const cl = F.claimById(m[1]);
    if (!cl) throw notFound();
    const etag = `"${cl.id}.v${cl.version}"`;
    return etagMatch(request, etag) ? { status: 304, headers: { etag } } : { status: 200, body: cl, headers: { etag } };
  }
  if ((m = /^\/claims\/([^/]+)\/versions$/.exec(path)) && method === 'GET') {
    need(key, 'feed:read');
    const versions = ID_RE.test(m[1]) ? F.VERSIONS[m[1]] : undefined;
    if (!versions) throw notFound();
    return { status: 200, body: page(versions, url, `versions:${m[1]}`) };
  }
  if ((m = /^\/articles\/([^/]+)$/.exec(path)) && method === 'GET') {
    need(key, 'feed:read');
    const a = ID_RE.test(m[1]) ? F.articleById(m[1]) : null;
    if (!a) throw notFound();
    const etag = `"${a.id}.v${a.version}"`;
    if (etagMatch(request, etag)) return { status: 304, headers: { etag } };
    const { claim_ids, ...rest } = a;
    /* Disputed claims stay out of an article unless asked for, like everywhere else (decision D7). */
    const claims = claim_ids.map(F.claimById).filter((cl): cl is F.Claim => !!cl && cl.verification_status !== 'disputed');
    return { status: 200, body: { ...rest, claims }, headers: { etag } };
  }
  if (path === '/account' && method === 'GET') {
    need(key, 'usage:read');
    return { status: 200, body: {
      object: 'account', customer_id: key.customer_public_id, environment: key.environment, tier: key.tier, products: ['verified_feed'],
      contract_scope: { service: 'test_environment', territories: ['WORLD'] }, included_per_month: { queries: TEST_INCLUDED_QUERIES, documents: 0 }, overage_policy: 'block',
      limits: { query_requests_per_minute: TIER_RATE[key.tier] ?? 60, sync_requests_per_minute: 60, management_requests_per_minute: 30 },
      deliveries: { api: true, mcp: false, webhook: false, snapshot: false }, key: { id: key.public_id, scopes: parseScopes(key.scopes) },
    } };
  }
  if (path === '/usage' && method === 'GET') {
    need(key, 'usage:read');
    const month = url.searchParams.get('month');
    if (month === null || !MONTH_RE.test(month)) throw invalid([{ field: 'month', issue: 'must be YYYY-MM' }]);
    const rows = (await env.DB.prepare('SELECT u.date,SUM(u.billable_queries) AS billable_queries,SUM(u.billable_documents) AS billable_documents,SUM(u.unbilled_requests) AS unbilled_requests FROM lab_usage_daily u JOIN lab_api_keys k ON k.id=u.key_id WHERE k.customer_id=? AND k.environment=? AND u.date LIKE ? GROUP BY u.date ORDER BY u.date').bind(key.customer_id, key.environment, `${month}-%`).all<Row>()).results ?? [];
    const days = rows.map(r => ({ date: String(r.date), billable_queries: Number(r.billable_queries), billable_documents: Number(r.billable_documents), unbilled_requests: Number(r.unbilled_requests) }));
    const sum = (k: 'billable_queries' | 'billable_documents' | 'unbilled_requests') => days.reduce((n, d) => n + d[k], 0);
    return { status: 200, body: { object: 'usage', month, timezone: 'Asia/Seoul', complete_until: new Date(nowMs).toISOString(), totals: { billable_queries: sum('billable_queries'), billable_documents: sum('billable_documents'), unbilled_requests: sum('unbilled_requests') }, included: { queries: TEST_INCLUDED_QUERIES, documents: 0 }, overage: { queries: 0, documents: 0 }, days } };
  }
  if (path === '/keys' && method === 'GET') {
    need(key, 'keys:manage');
    const rows = (await env.DB.prepare(`${KEY_SELECT} WHERE k.customer_id=? AND k.environment=? ORDER BY k.id`).bind(key.customer_id, key.environment).all<KeyRow>()).results ?? [];
    return { status: 200, body: { object: 'list', data: rows.map(r => keyView(r, nowMs)), has_more: false, next_cursor: null } };
  }
  if ((m = /^\/keys\/([^/]+)$/.exec(path)) && method === 'DELETE') {
    need(key, 'keys:manage');
    const target = ID_RE.test(m[1]) ? await env.DB.prepare(`${KEY_SELECT} WHERE k.public_id=? AND k.customer_id=? AND k.environment=?`).bind(m[1], key.customer_id, key.environment).first<KeyRow>() : null;
    if (!target) throw notFound();
    await env.DB.prepare('UPDATE lab_api_keys SET revoked_at=? WHERE id=? AND revoked_at IS NULL').bind(new Date(nowMs).toISOString(), target.id).run();
    return { status: 204 };
  }
  throw notFound();
}

const BASE_HEADERS = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' };
function respond(out: Out, rid: string): Response {
  const headers: Record<string, string> = { ...BASE_HEADERS, 'x-request-id': rid, ...(out.headers ?? {}) };
  if (out.body === undefined) return new Response(null, { status: out.status, headers });
  return new Response(JSON.stringify(out.body), { status: out.status, headers: { ...headers, 'content-type': 'application/json; charset=utf-8' } });
}
function schedule(ctx: ExecutionCtx, p: Promise<unknown>): void { try { ctx.waitUntil(p.catch(() => {})); } catch { p.catch(() => {}); } }

/* Counts the request for /usage and refreshes last_used_at at most once a minute. */
async function record(env: WorkerEnv, key: KeyRow, nowMs: number): Promise<void> {
  const nowIso = new Date(nowMs).toISOString(), since = new Date(nowMs - 60_000).toISOString();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO lab_usage_daily(key_id,date,unbilled_requests) VALUES(?,?,1) ON CONFLICT(key_id,date) DO UPDATE SET unbilled_requests=unbilled_requests+1').bind(key.id, kstDate(nowMs)),
    env.DB.prepare('UPDATE lab_api_keys SET last_used_at=? WHERE id=? AND (last_used_at IS NULL OR last_used_at<?)').bind(nowIso, key.id, since),
  ]);
}

export async function handleLab(request: Request, env: WorkerEnv, ctx: ExecutionCtx, nowMs = Date.now()): Promise<Response> {
  const url = new URL(request.url), path = url.pathname.replace(/^\/api\/v1/, '').replace(/\/+$/, '') || '/', rid = requestId(nowMs);
  try {
    const key = await authenticate(request, url, env, nowMs);
    const out = await route({ request, url, env, key, nowMs, rid }, path);
    if (out.status < 400) schedule(ctx, record(env, key, nowMs));
    return respond(out, rid);
  } catch (e) {
    if (e instanceof LabError) {
      const headers: Record<string, string> = e.status === 401 ? { 'www-authenticate': 'Bearer realm="ainews-lab"' } : {};
      return respond({ status: e.status, body: { error: { code: e.code, message: e.message, request_id: rid, retryable: e.retryable, ...(e.details ? { details: e.details } : {}) } }, headers }, rid);
    }
    console.error('lab api error', e instanceof Error ? e.message : 'unknown');
    return respond({ status: 500, body: { error: { code: 'INTERNAL', message: 'The request could not be processed.', request_id: rid, retryable: true } } }, rid);
  }
}
