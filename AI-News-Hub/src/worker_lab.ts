/* LLM Lab API: `/api/v1/*` for partner keys. `anh_test_` keys receive the fixed
   fictional data set in lab_fixture.ts and are never billed; `anh_live_` keys
   read the editorial tables through lab_live.ts and are metered. Responses and
   errors follow Doc/llm-lab-integration/openapi.json; messages are English and
   never repeat request content. */
import type { ExecutionCtx, Row, WorkerEnv } from './worker_types.ts';
import * as F from './lab_fixture.ts';
import * as L from './lab_live.ts';

export const SCOPES = ['feed:read', 'changes:read', 'snapshots:read', 'news:read', 'usage:read', 'webhooks:manage', 'keys:manage'] as const;
export type Scope = typeof SCOPES[number];
export const TIERS = ['internal', 'up_to_10m', 'up_to_50m', 'up_to_100m', 'up_to_300m', 'under_500m', 'global'] as const;
export const TIER_RATE: Record<typeof TIERS[number], number> = { internal: 60, up_to_10m: 60, up_to_50m: 300, up_to_100m: 600, up_to_300m: 2400, under_500m: 4800, global: 12000 };
export const KEY_RE = /^anh_(test|live)_[A-Za-z0-9_-]{43}$/;
export const TEST_INCLUDED_QUERIES = 100000;
/* Included queries per month from the partner page (README 4.1). */
export const TIER_INCLUDED: Record<typeof TIERS[number], number> = { internal: 200000, up_to_10m: 200000, up_to_50m: 1250000, up_to_100m: 2500000, up_to_300m: 10000000, under_500m: 20000000, global: 50000000 };
export const MAX_ACTIVE_KEYS = 10, MAX_KEY_DAYS = 365, IDEMPOTENCY_TTL_MS = 24 * 3600_000;
const RATE_LIMITS = { sync: 60, management: 30 } as const;
type RateClass = 'query' | 'sync' | 'management';
const LANGS = ['ko', 'en', 'ja', 'zh', 'es', 'id'], ENTITY_TYPES = ['artist', 'member', 'agency', 'release', 'chart', 'concert', 'announcement'];
const ID_RE = /^(ent|clm|art|key)_[A-Za-z0-9]{1,40}$/, ATTR_RE = /^[a-z][a-z0-9_]*(\.[a-z0-9_]+)*$/, MONTH_RE = /^[0-9]{4}-(0[1-9]|1[0-2])$/;
const MAX_BODY = 65536;

export class LabError extends Error {
  status: number; code: string; retryable: boolean; details?: { field: string; issue: string }[]; headers?: Record<string, string>;
  constructor(status: number, code: string, message: string, details?: { field: string; issue: string }[], retryable = false, headers?: Record<string, string>) { super(message); this.status = status; this.code = code; this.details = details; this.retryable = retryable; this.headers = headers; }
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
  created_at: string; expires_at: string; revoked_at: string | null; last_used_at: string | null; created_by: number; rotated_from: number | null;
  customer_public_id: string; customer_name: string; tier: typeof TIERS[number]; customer_status: 'active' | 'suspended'; overage_policy: 'bill' | 'block';
}
export const KEY_SELECT = 'SELECT k.id,k.public_id,k.customer_id,k.environment,k.prefix,k.label,k.scopes,k.created_at,k.expires_at,k.revoked_at,k.last_used_at,k.created_by,k.rotated_from,c.public_id AS customer_public_id,c.name AS customer_name,c.tier,c.status AS customer_status,c.overage_policy FROM lab_api_keys k JOIN lab_customers c ON c.id=k.customer_id';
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
  return row;
}
/* Per-customer request limits (README 4.4): query calls by tier, sync 60/min, management 30/min. Counted per UTC minute in D1. */
export const rateLimitFor = (key: Pick<KeyRow, 'tier'>, cls: RateClass): number => cls === 'query' ? (TIER_RATE[key.tier] ?? 60) : RATE_LIMITS[cls];
async function enforceRate(env: WorkerEnv, key: KeyRow, cls: RateClass, nowMs: number): Promise<void> {
  const minute = Math.floor(nowMs / 60_000), limit = rateLimitFor(key, cls);
  const row = await env.DB.prepare('INSERT INTO lab_rate_minutes(customer_id,class,minute,count) VALUES(?,?,?,1) ON CONFLICT(customer_id,class,minute) DO UPDATE SET count=count+1 RETURNING count').bind(key.customer_id, cls, minute).first<{ count: number }>();
  if (Number(row?.count ?? 0) > limit) {
    const retry = 60 - Math.floor((nowMs / 1000) % 60);
    throw new LabError(429, 'RATE_LIMITED', 'Too many requests. Retry after the indicated delay.', undefined, true, { 'retry-after': String(retry) });
  }
}
const classOf = (path: string): RateClass => /^\/(account|usage|keys)(\/|$)/.test(path) ? 'management' : /^\/(changes|snapshots)(\/|$)/.test(path) ? 'sync' : 'query';
const monthOf = (nowMs: number) => kstDate(nowMs).slice(0, 7);
async function monthBillable(env: WorkerEnv, key: KeyRow, nowMs: number): Promise<number> {
  const r = await env.DB.prepare('SELECT COALESCE(SUM(u.billable_queries),0) AS n FROM lab_usage_daily u JOIN lab_api_keys k ON k.id=u.key_id WHERE k.customer_id=? AND k.environment=? AND u.date LIKE ?').bind(key.customer_id, key.environment, monthOf(nowMs) + '-%').first<{ n: number }>();
  return Number(r?.n ?? 0);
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
type Out = { status: number; body?: unknown; headers?: Record<string, string>; items?: string[]; operation?: string; raw?: BodyInit };
const vid = (o: { id: string; version: number }) => `${o.id}.v${o.version}`;

/* The data behind the key: the fixture for test keys, the editorial tables for live keys. */
interface Source {
  search(words: string[], q: { include_disputed: boolean; entity_types: string[] | null }): Promise<{ claim: F.Claim; entityIds: string[] }[]>;
  entities(): Promise<F.Entity[]>;
  entity(id: string): Promise<F.Entity | null>;
  entityClaims(e: F.Entity): Promise<F.Claim[]>;
  claim(id: string): Promise<L.Lookup>;
  versions(id: string): Promise<F.ClaimVersion[] | null>;
  article(id: string): Promise<L.ArticleLookup>;
}
const fixtureSource: Source = {
  async search(words, q) { return F.CLAIMS.filter(cl => !q.entity_types || cl.entity_ids.some(id => q.entity_types!.includes(F.entityById(id)?.type ?? ''))).map(claim => ({ claim, entityIds: claim.entity_ids })); },
  async entities() { return F.ENTITIES; },
  async entity(id) { return F.entityById(id) ?? null; },
  async entityClaims(e) { return F.CLAIMS.filter(cl => cl.entity_ids.includes(e.id)); },
  async claim(id) { const t = F.tombstoneById(id); if (t) return { kind: 'gone', tombstone: t }; const cl = F.claimById(id); return cl ? { kind: 'claim', value: { claim: cl, versions: F.VERSIONS[id] ?? [], entityIds: cl.entity_ids } } : null; },
  async versions(id) { return F.VERSIONS[id] ?? null; },
  async article(id) { const a = F.articleById(id); if (!a) return null; const { claim_ids, ...rest } = a; return { kind: 'article', value: { ...rest, claims: claim_ids.map(F.claimById).filter((cl): cl is F.Claim => !!cl) } }; },
};
const liveSource = (env: WorkerEnv): Source => ({
  async search(words) { return (await L.liveSearch(env, words)).map(m => ({ claim: m.claim, entityIds: m.entityIds })); },
  entities: () => L.liveEntities(env),
  entity: id => L.liveEntity(env, id),
  async entityClaims(e) { return (await L.liveEntityClaims(env, e)).map(m => m.claim); },
  claim: id => L.liveClaim(env, id),
  async versions(id) { const l = await L.liveClaim(env, id); return l?.kind === 'claim' ? l.value.versions : l?.kind === 'gone' ? [] : null; },
  article: id => L.liveArticle(env, id),
});

async function route(c: Ctx, path: string): Promise<Out> {
  const { request, url, env, key, nowMs } = c, method = request.method;
  let m: RegExpExecArray | null;
  const src = key.environment === 'test' ? fixtureSource : liveSource(env), gone = (t: F.Tombstone): Out => ({ status: 410, body: { error: { code: 'OBJECT_GONE', message: 'The object is no longer supplied.', request_id: c.rid, retryable: false }, tombstone: t }, operation: 'gone' });
  if (path === '/search' && method === 'POST') {
    need(key, 'feed:read');
    const q = await readSearch(request), words = tokens(q.query);
    const hits = (await src.search(words, q))
      .filter(h => q.include_disputed || h.claim.verification_status !== 'disputed')
      .map(h => { const hay = haystack(h.claim); const n = words.filter(w => hay.includes(w)).length; return { score: words.length ? Math.round(n / words.length * 100) / 100 : 0, claim: h.claim, entityIds: h.entityIds }; })
      .filter(h => h.score > 0)
      .sort((a, b) => b.score - a.score || RANK[a.claim.verification_status] - RANK[b.claim.verification_status] || a.claim.id.localeCompare(b.claim.id))
      .slice(0, q.limit)
      .map(h => ({ score: h.score, entity_ids: h.entityIds, claim: withLanguages(h.claim, q.languages) }));
    return { status: 200, body: { object: 'list', data: hits }, items: hits.map(h => vid(h.claim)), operation: 'searchFeed' };
  }
  if (path === '/entities' && method === 'GET') {
    need(key, 'feed:read');
    const q = url.searchParams.get('q');
    if (q === null || q.normalize('NFC').trim().length < 1 || q.length > 100) throw invalid([{ field: 'q', issue: 'must be a string of 1 to 100 characters' }]);
    const type = enumParam(url, 'type', ENTITY_TYPES), nq = norm(q).trim();
    const score = (e: F.Entity) => Math.max(0, ...e.names.map(n => { const t = norm(n.text); return t === nq ? 3 : t.includes(nq) ? 2 : t.length > 1 && nq.includes(t) ? 1 : 0; }));
    const items = (await src.entities()).filter(e => (!type || e.type === type) && score(e) > 0).sort((a, b) => score(b) - score(a) || (a.state === 'merged' ? 1 : 0) - (b.state === 'merged' ? 1 : 0) || a.id.localeCompare(b.id));
    const body = page(items, url, `entities:${nq}:${type ?? ''}`);
    return { status: 200, body, items: body.data.map(vid), operation: 'listEntities' };
  }
  if ((m = /^\/entities\/([^/]+)$/.exec(path)) && method === 'GET') {
    need(key, 'feed:read');
    const e = ID_RE.test(m[1]) ? await src.entity(m[1]) : null;
    if (!e) throw notFound();
    const etag = `"${e.id}.v${e.version}"`;
    return etagMatch(request, etag) ? { status: 304, headers: { etag }, operation: 'getEntity' } : { status: 200, body: e, headers: { etag }, items: [vid(e)], operation: 'getEntity' };
  }
  if ((m = /^\/entities\/([^/]+)\/claims$/.exec(path)) && method === 'GET') {
    need(key, 'feed:read');
    const e = ID_RE.test(m[1]) ? await src.entity(m[1]) : null;
    if (!e) throw notFound();
    const attribute = url.searchParams.get('attribute'), disputed = boolParam(url, 'include_disputed');
    if (attribute !== null && (!ATTR_RE.test(attribute) || attribute.length > 80)) throw invalid([{ field: 'attribute', issue: 'must be a dotted lowercase name of at most 80 characters' }]);
    const items = (await src.entityClaims(e)).filter(cl => (disputed || cl.verification_status !== 'disputed') && (!attribute || cl.fact?.attribute === attribute)).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
    const body = page(items, url, `entity-claims:${e.id}:${attribute ?? ''}:${disputed}`);
    return { status: 200, body, items: body.data.map(vid), operation: 'listEntityClaims' };
  }
  if ((m = /^\/claims\/([^/]+)$/.exec(path)) && method === 'GET') {
    need(key, 'feed:read');
    const l = ID_RE.test(m[1]) ? await src.claim(m[1]) : null;
    if (!l) throw notFound();
    if (l.kind === 'gone') return gone(l.tombstone);
    const cl = l.value.claim, etag = `"${cl.id}.v${cl.version}"`;
    return etagMatch(request, etag) ? { status: 304, headers: { etag }, operation: 'getClaim' } : { status: 200, body: cl, headers: { etag }, items: [vid(cl)], operation: 'getClaim' };
  }
  if ((m = /^\/claims\/([^/]+)\/versions$/.exec(path)) && method === 'GET') {
    need(key, 'feed:read');
    const versions = ID_RE.test(m[1]) ? await src.versions(m[1]) : null;
    if (!versions) throw notFound();
    return { status: 200, body: page(versions, url, `versions:${m[1]}`), items: [], operation: 'listClaimVersions' };
  }
  if ((m = /^\/articles\/([^/]+)$/.exec(path)) && method === 'GET') {
    need(key, 'feed:read');
    const l = ID_RE.test(m[1]) ? await src.article(m[1]) : null;
    if (!l) throw notFound();
    if (l.kind === 'gone') return gone(l.tombstone);
    const a = l.value, etag = `"${a.id}.v${a.version}"`;
    if (etagMatch(request, etag)) return { status: 304, headers: { etag }, operation: 'getArticle' };
    /* Disputed claims stay out of an article unless asked for, like everywhere else (decision D7). */
    const claims = a.claims.filter(cl => cl.verification_status !== 'disputed');
    return { status: 200, body: { ...a, claims }, headers: { etag }, items: [vid(a), ...claims.map(vid)], operation: 'getArticle' };
  }
  if (path === '/account' && method === 'GET') {
    need(key, 'usage:read');
    const test = key.environment === 'test';
    return { status: 200, operation: 'getAccount', body: {
      object: 'account', customer_id: key.customer_public_id, environment: key.environment, tier: key.tier, products: ['verified_feed'],
      contract_scope: { service: test ? 'test_environment' : 'verified_feed', territories: ['WORLD'] }, included_per_month: { queries: test ? TEST_INCLUDED_QUERIES : TIER_INCLUDED[key.tier], documents: 0 }, overage_policy: test ? 'block' : key.overage_policy,
      limits: { query_requests_per_minute: rateLimitFor(key, 'query'), sync_requests_per_minute: RATE_LIMITS.sync, management_requests_per_minute: RATE_LIMITS.management },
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
    const included = key.environment === 'test' ? TEST_INCLUDED_QUERIES : TIER_INCLUDED[key.tier], billable = sum('billable_queries');
    return { status: 200, operation: 'getUsage', body: { object: 'usage', month, timezone: 'Asia/Seoul', complete_until: new Date(nowMs).toISOString(), totals: { billable_queries: billable, billable_documents: sum('billable_documents'), unbilled_requests: sum('unbilled_requests') }, included: { queries: included, documents: 0 }, overage: { queries: Math.max(0, billable - included), documents: 0 }, days } };
  }
  if ((m = /^\/usage\/logs\/(\d{4}-\d{2}-\d{2})$/.exec(path)) && method === 'GET') {
    need(key, 'usage:read');
    const date = m[1];
    if (Number.isNaN(Date.parse(date + 'T00:00:00Z')) || date > kstDate(nowMs)) throw notFound();
    const rows = (await env.DB.prepare('SELECT e.request_id,e.occurred_at,k.public_id AS key_id,e.operation,e.status_code,e.billable_unit,e.billable_count,e.items FROM lab_usage_events e JOIN lab_api_keys k ON k.id=e.key_id WHERE k.customer_id=? AND k.environment=? AND e.kst_date=? ORDER BY e.id').bind(key.customer_id, key.environment, date).all<Row>()).results ?? [];
    const lines = rows.map(r => JSON.stringify({ request_id: r.request_id, occurred_at: r.occurred_at, key_id: r.key_id, channel: 'api', operation: r.operation, status_code: Number(r.status_code), billable_unit: r.billable_unit, billable_count: Number(r.billable_count), items: JSON.parse(String(r.items)) })).join('\n');
    const gz = await new Response(new Blob([lines + (lines ? '\n' : '')]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
    return { status: 200, raw: gz, headers: { 'content-type': 'application/gzip', 'content-disposition': `attachment; filename="usage-${date}.ndjson.gz"` }, operation: 'downloadUsageLog' };
  }
  if ((m = /^\/keys\/([^/]+)\/rotate$/.exec(path)) && method === 'POST') {
    need(key, 'keys:manage');
    const idem = request.headers.get('idempotency-key') ?? '';
    if (!/^[A-Za-z0-9_-]{16,128}$/.test(idem)) throw invalid([{ field: 'Idempotency-Key', issue: 'header is required: 16 to 128 characters of A-Z, a-z, 0-9, _ or -' }]);
    const bodyText = await request.text(), reqHash = await sha256Hex(`${method} ${path}\n${bodyText}`);
    let b: unknown;
    try { b = JSON.parse(bodyText || 'null'); } catch { throw invalid([{ field: 'body', issue: 'must be valid JSON' }]); }
    if (!b || typeof b !== 'object' || Array.isArray(b) || Object.keys(b).some(k => k !== 'overlap_seconds')) throw invalid([{ field: 'body', issue: 'must be an object with only overlap_seconds' }]);
    const overlap = (b as Row).overlap_seconds;
    if (!Number.isSafeInteger(overlap) || overlap < 0 || overlap > 604800) throw invalid([{ field: 'overlap_seconds', issue: 'must be between 0 and 604800' }]);
    const nowIso = new Date(nowMs).toISOString();
    /* Idempotency (README 5.3): same key and request → stored outcome with secret null; different request → 422; still running → 409. */
    const claimed = await env.DB.prepare("INSERT INTO lab_idempotency(customer_id,idem_key,request_hash,status,created_at) VALUES(?,?,?,'in_progress',?) ON CONFLICT(customer_id,idem_key) DO NOTHING RETURNING idem_key").bind(key.customer_id, idem, reqHash, nowIso).first();
    if (!claimed) {
      const prior = await env.DB.prepare('SELECT request_hash,status,status_code,response,created_at FROM lab_idempotency WHERE customer_id=? AND idem_key=?').bind(key.customer_id, idem).first<Row>();
      if (prior && Date.parse(prior.created_at) > nowMs - IDEMPOTENCY_TTL_MS) {
        if (prior.request_hash !== reqHash) throw new LabError(422, 'IDEMPOTENCY_KEY_REUSED', 'The Idempotency-Key was already used for a different request.');
        if (prior.status !== 'done') throw new LabError(409, 'IDEMPOTENCY_IN_PROGRESS', 'The first request with this Idempotency-Key is still running.', undefined, true);
        return { status: Number(prior.status_code), body: JSON.parse(String(prior.response)), headers: { 'idempotency-replayed': 'true' }, operation: 'rotateKey' };
      }
      await env.DB.prepare("UPDATE lab_idempotency SET request_hash=?,status='in_progress',status_code=NULL,response=NULL,created_at=? WHERE customer_id=? AND idem_key=?").bind(reqHash, nowIso, key.customer_id, idem).run();
    }
    const finish = async (status: number, body: unknown) => { await env.DB.prepare("UPDATE lab_idempotency SET status='done',status_code=?,response=? WHERE customer_id=? AND idem_key=?").bind(status, JSON.stringify(body), key.customer_id, idem).run(); };
    try {
      const old = ID_RE.test(m[1]) ? await env.DB.prepare(`${KEY_SELECT} WHERE k.public_id=? AND k.customer_id=? AND k.environment=?`).bind(m[1], key.customer_id, key.environment).first<KeyRow>() : null;
      if (!old || old.revoked_at || Date.parse(old.expires_at) <= nowMs) throw notFound();
      const secret = newSecret(old.environment), id = publicId('key'), hash = await sha256Hex(secret);
      const life = Math.min(MAX_KEY_DAYS * 86400_000, Math.max(86400_000, Date.parse(old.expires_at) - Date.parse(old.created_at)));
      const expiresAt = new Date(nowMs + life).toISOString(), oldExpires = new Date(nowMs + overlap * 1000).toISOString();
      await env.DB.batch([
        env.DB.prepare('INSERT INTO lab_api_keys(public_id,customer_id,environment,prefix,key_hash,label,scopes,created_by,created_at,expires_at,rotated_from) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(id, old.customer_id, old.environment, keyPrefix(secret), hash, old.label, old.scopes, old.created_by, nowIso, expiresAt, old.id),
        overlap === 0 ? env.DB.prepare('UPDATE lab_api_keys SET revoked_at=?,expires_at=? WHERE id=?').bind(nowIso, oldExpires, old.id) : env.DB.prepare('UPDATE lab_api_keys SET expires_at=? WHERE id=?').bind(oldExpires, old.id),
      ]);
      const created = await env.DB.prepare(`${KEY_SELECT} WHERE k.public_id=?`).bind(id).first<KeyRow>();
      const view = { ...keyView(created!, nowMs), secret: null as string | null, replaces: { key_id: old.public_id, expires_at: oldExpires } };
      await finish(201, view);
      return { status: 201, body: { ...view, secret }, operation: 'rotateKey' };
    } catch (e) {
      if (e instanceof LabError) await finish(e.status, { error: { code: e.code, message: e.message, request_id: c.rid, retryable: e.retryable } });
      else await env.DB.prepare('DELETE FROM lab_idempotency WHERE customer_id=? AND idem_key=?').bind(key.customer_id, idem).run();
      throw e;
    }
  }
  if (path === '/keys' && method === 'GET') {
    need(key, 'keys:manage');
    const rows = (await env.DB.prepare(`${KEY_SELECT} WHERE k.customer_id=? AND k.environment=? ORDER BY k.id`).bind(key.customer_id, key.environment).all<KeyRow>()).results ?? [];
    return { status: 200, body: { object: 'list', data: rows.map(r => keyView(r, nowMs)), has_more: false, next_cursor: null }, operation: 'listKeys' };
  }
  if ((m = /^\/keys\/([^/]+)$/.exec(path)) && method === 'DELETE') {
    need(key, 'keys:manage');
    const target = ID_RE.test(m[1]) ? await env.DB.prepare(`${KEY_SELECT} WHERE k.public_id=? AND k.customer_id=? AND k.environment=?`).bind(m[1], key.customer_id, key.environment).first<KeyRow>() : null;
    if (!target) throw notFound();
    await env.DB.prepare('UPDATE lab_api_keys SET revoked_at=? WHERE id=? AND revoked_at IS NULL').bind(new Date(nowMs).toISOString(), target.id).run();
    return { status: 204, operation: 'revokeKey' };
  }
  throw notFound();
}

const BASE_HEADERS = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' };
function respond(out: Out, rid: string): Response {
  const headers: Record<string, string> = { ...BASE_HEADERS, 'x-request-id': rid, ...(out.headers ?? {}) };
  if (out.raw !== undefined) return new Response(out.raw, { status: out.status, headers });
  if (out.body === undefined) return new Response(null, { status: out.status, headers });
  return new Response(JSON.stringify(out.body), { status: out.status, headers: { ...headers, 'content-type': 'application/json; charset=utf-8' } });
}
/* Deferred writes (metering, sweeps) never change the customer's answer; a failure is logged without request data so that a count that is off can be traced. */
const deferredFailed = (e: unknown) => console.warn('lab: deferred write failed', e instanceof Error ? e.message : String(e));
function schedule(ctx: ExecutionCtx, p: Promise<unknown>): void { try { ctx.waitUntil(p.catch(deferredFailed)); } catch { p.catch(deferredFailed); } }

/* Metering (README 4.3): one billable query per successful live query-class call; everything else that answered
   below 400 is an unbilled request. Every answer, errors included, leaves one usage event for reconciliation.
   last_used_at is refreshed at most once a minute; stale rate rows are swept in the same batch. */
async function record(env: WorkerEnv, key: KeyRow, nowMs: number, rid: string, operation: string, status: number, billable: number, items: string[]): Promise<void> {
  const nowIso = new Date(nowMs).toISOString(), since = new Date(nowMs - 60_000).toISOString(), date = kstDate(nowMs), unbilled = status < 400 && billable === 0 ? 1 : 0;
  const stmts = [
    env.DB.prepare('INSERT INTO lab_usage_events(request_id,key_id,kst_date,occurred_at,operation,status_code,billable_unit,billable_count,items) VALUES(?,?,?,?,?,?,?,?,?)').bind(rid, key.id, date, nowIso, operation, status, billable ? 'query' : 'none', billable, JSON.stringify(items.slice(0, 200))),
    env.DB.prepare('UPDATE lab_api_keys SET last_used_at=? WHERE id=? AND (last_used_at IS NULL OR last_used_at<?)').bind(nowIso, key.id, since),
    env.DB.prepare('DELETE FROM lab_rate_minutes WHERE minute<?').bind(Math.floor(nowMs / 60_000) - 2),
  ];
  if (billable || unbilled) stmts.unshift(env.DB.prepare('INSERT INTO lab_usage_daily(key_id,date,billable_queries,unbilled_requests) VALUES(?,?,?,?) ON CONFLICT(key_id,date) DO UPDATE SET billable_queries=billable_queries+excluded.billable_queries,unbilled_requests=unbilled_requests+excluded.unbilled_requests').bind(key.id, date, billable, unbilled));
  await env.DB.batch(stmts);
}

export async function handleLab(request: Request, env: WorkerEnv, ctx: ExecutionCtx, nowMs = Date.now()): Promise<Response> {
  const url = new URL(request.url), path = url.pathname.replace(/^\/api\/v1/, '').replace(/\/+$/, '') || '/', rid = requestId(nowMs);
  let key: KeyRow | null = null, cls: RateClass = 'query';
  try {
    key = await authenticate(request, url, env, nowMs);
    cls = classOf(path);
    await enforceRate(env, key, cls, nowMs);
    /* A hard cap is the customer's choice (README 4.3). Test keys are never billed, so they are never capped. */
    if (cls === 'query' && key.environment === 'live' && key.overage_policy === 'block' && await monthBillable(env, key, nowMs) >= TIER_INCLUDED[key.tier]) throw new LabError(403, 'VOLUME_CAP_REACHED', 'The monthly volume cap that the customer asked for has been reached.');
    const out = await route({ request, url, env, key, nowMs, rid }, path);
    schedule(ctx, record(env, key, nowMs, rid, out.operation ?? 'unknown', out.status, cls === 'query' && key.environment === 'live' && out.status === 200 ? 1 : 0, out.items ?? []));
    return respond(out, rid);
  } catch (e) {
    if (e instanceof LabError) {
      if (key && e.status !== 429) schedule(ctx, record(env, key, nowMs, rid, 'error', e.status, 0, []));
      const headers: Record<string, string> = { ...(e.status === 401 ? { 'www-authenticate': 'Bearer realm="ainews-lab"' } : {}), ...(e.headers ?? {}) };
      return respond({ status: e.status, body: { error: { code: e.code, message: e.message, request_id: rid, retryable: e.retryable, ...(e.details ? { details: e.details } : {}) } }, headers }, rid);
    }
    console.error('lab api error', e instanceof Error ? e.message : 'unknown');
    return respond({ status: 500, body: { error: { code: 'INTERNAL', message: 'The request could not be processed.', request_id: rid, retryable: true } } }, rid);
  }
}
