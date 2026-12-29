import { AppError, BADGES, TYPES, forbid } from './rules.ts';
import type { AppUser, ExecutionCtx, JwtPayload, Row, WorkerEnv } from './worker_types.ts';
import {
  adminEmails, decodeJwtPayload, isEmail, isUuid, supabaseApiHeaders, supabaseJwksUrl, supabaseIssuer, supabaseLogout, supabasePublishableKey, supabaseToken, upstreamTimeout, verifySupabaseJwt, writeLoginLog,
} from './worker_auth.ts';
import * as domain from './worker_domain.ts';
import { notifyInquiry } from './worker_notify.ts';
import { handleLab } from './worker_lab.ts';
import { createLabKey, listLabKeys, revokeLabKey } from './worker_lab_admin.ts';

export interface ApiDeps { fetchImpl?: typeof fetch; now?: () => number }

const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' };
function json(status: number, body: unknown, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...extra } });
}
function fail(error: unknown): Response {
  if (error instanceof AppError) return json(error.status, { error: { code: error.code, message: error.message } });
  console.error('worker api error', error instanceof Error ? error.message : 'unknown');
  return json(500, { error: { code: 'INTERNAL', message: '처리하지 못했습니다. 잠시 후 다시 시도해 주세요.' } });
}
async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}
async function readJson(req: Request): Promise<Row> {
  if (!/^application\/json\b/.test(req.headers.get('content-type') ?? '')) throw new AppError(415, 'JSON_ONLY', 'JSON 형식만 받을 수 있습니다.');
  const declared = Number(req.headers.get('content-length') ?? '');
  if (Number.isFinite(declared) && declared > 65536) throw new AppError(413, 'TOO_LARGE', '내용이 너무 깁니다.');
  const text = await req.text();
  if (new TextEncoder().encode(text).length > 65536) throw new AppError(413, 'TOO_LARGE', '내용이 너무 깁니다.');
  let v: unknown;
  try { v = JSON.parse(text || '{}'); } catch { throw new AppError(400, 'INVALID', 'JSON 형식을 확인해 주세요.'); }
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new AppError(400, 'INVALID', '요청 형식을 확인해 주세요.');
  return v as Row;
}
function bearer(req: Request): string | null {
  return /^Bearer (.+)$/.exec(req.headers.get('authorization') ?? '')?.[1] ?? null;
}
function clientIp(req: Request): string | null {
  return req.headers.get('cf-connecting-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null;
}
function schedule(ctx: ExecutionCtx, p: Promise<unknown>): void {
  try { ctx.waitUntil(p.catch(() => {})); } catch { p.catch(() => {}); }
}
async function verifyToken(req: Request, env: WorkerEnv, deps: ApiDeps): Promise<JwtPayload | null> {
  const token = bearer(req);
  if (!token) return null;
  try {
    return await verifySupabaseJwt(token, { jwksUrl: supabaseJwksUrl(env), issuer: supabaseIssuer(env), fetchImpl: deps.fetchImpl, now: deps.now });
  } catch { return null; }
}
async function loadAppUser(env: WorkerEnv, sub: string): Promise<AppUser | null> {
  return env.DB.prepare('SELECT id,handle,role,status,cohort,email,supabase_user_id FROM users WHERE supabase_user_id=?').bind(sub).first<AppUser>();
}
async function ensureAppUser(env: WorkerEnv, payload: JwtPayload, deps: ApiDeps): Promise<AppUser> {
  const db = env.DB, sub = payload.sub, now = deps.now ?? (() => Date.now());
  const email = (payload.email ?? '').trim().toLowerCase();
  const allow = adminEmails(env).includes(email);
  let user = await loadAppUser(env, sub);
  if (!user && email) {
    const byEmail = await db.prepare('SELECT id,handle,role,status,cohort,email,supabase_user_id FROM users WHERE lower(email)=? AND supabase_user_id IS NULL').bind(email).first<AppUser>();
    if (byEmail) {
      await db.prepare('UPDATE users SET supabase_user_id=? WHERE id=?').bind(sub, byEmail.id).run();
      user = { ...byEmail, supabase_user_id: sub, email: byEmail.email ?? email };
    }
  }
  if (!user) {
    let handle = ((email.split('@')[0] || 'user').toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 20)) || 'user';
    if (await db.prepare('SELECT 1 FROM users WHERE handle=?').bind(handle).first()) handle = `${handle.slice(0, 14)}-${sub.slice(0, 6)}`;
    if (await db.prepare('SELECT 1 FROM users WHERE handle=?').bind(handle).first()) handle = `user-${sub.slice(0, 8)}`;
    const role = allow ? 'admin' : 'contributor';
    await db.prepare('INSERT INTO users(handle,role,cohort,email,supabase_user_id,created_at) VALUES(?,?,?,?,?,?)').bind(handle, role, 'points', email || null, sub, new Date(now()).toISOString()).run();
    user = await loadAppUser(env, sub);
  } else if (allow && user.role !== 'admin' && user.status === 'active') {
    await domain.grantAdmin(env, user.id, now());
    user = { ...user, role: 'admin' };
  } else if (!allow && user.role === 'admin') {
    await domain.revokeAdmin(env, user.id, now());
    user = { ...user, role: 'contributor' };
  }
  if (!user) throw new AppError(500, 'USER_MAPPING', '사용자 정보를 준비하지 못했습니다.');
  return user;
}
async function revokeStaleAdmin(env: WorkerEnv, user: AppUser, deps: ApiDeps): Promise<AppUser> {
  if (user.role === 'admin' && !adminEmails(env).includes((user.email ?? '').toLowerCase())) {
    await domain.revokeAdmin(env, user.id, (deps.now ?? (() => Date.now()))());
    return { ...user, role: 'contributor' };
  }
  return user;
}
async function requireAuthWeak(req: Request, env: WorkerEnv, deps: ApiDeps): Promise<{ payload: JwtPayload; user: AppUser }> {
  const payload = await verifyToken(req, env, deps);
  if (!payload) throw new AppError(401, 'LOGIN_REQUIRED', '로그인이 필요합니다.');
  let user = await loadAppUser(env, payload.sub);
  if (!user) throw new AppError(401, 'LOGIN_REQUIRED', '로그인이 필요합니다.');
  if (user.status !== 'active') throw new AppError(403, 'SUSPENDED', '이용이 정지된 계정입니다.');
  user = await revokeStaleAdmin(env, user, deps);
  return { payload, user };
}
async function requireUser(req: Request, env: WorkerEnv, deps: ApiDeps, roles?: string[]): Promise<{ payload: JwtPayload; user: AppUser }> {
  const r = await requireAuthWeak(req, env, deps);
  if (r.user.role === 'admin' && r.payload.aal !== 'aal2') throw new AppError(403, 'MFA_REQUIRED', '관리자 계정은 2단계 인증이 필요합니다.');
  if (roles && !roles.includes(r.user.role)) throw forbid('이 작업을 할 권한이 없습니다.');
  return r;
}
async function supabaseAuthedFetch(env: WorkerEnv, path: string, opts: { method?: string; token: string; body?: unknown }, fetchImpl: typeof fetch): Promise<{ status: number; ok: boolean; data: any }> {
  const base = (env.SUPABASE_URL ?? '').replace(/\/+$/, ''), key = supabasePublishableKey(env);
  if (!base || !key) throw new AppError(503, 'AUTH_NOT_CONFIGURED', '인증 서비스가 아직 설정되지 않았습니다.');
  const headers: Record<string, string> = supabaseApiHeaders(key, opts.token);
  if (opts.body !== undefined) headers['content-type'] = 'application/json';
  const res = await fetchImpl(`${base}/auth/v1${path}`, { method: opts.method ?? 'GET', headers, body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined, signal: upstreamTimeout() });
  let data: any = null;
  try { data = await res.json(); } catch { /* empty */ }
  return { status: res.status, ok: res.ok, data };
}
function sanitizeFactor(f: Row): Row {
  return { id: f.id, friendly_name: f.friendly_name ?? null, factor_type: f.factor_type ?? f.type ?? 'totp', status: f.status ?? null, created_at: f.created_at ?? null };
}
const MFA_UNSUPPORTED_MESSAGE = '지원하지 않는 2단계 인증 수단만 등록되어 있습니다. TOTP 인증 앱을 등록하거나 관리자에게 문의해 주세요.';
function parseUserFactors(data: unknown, expectedUserId: string): Row[] {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new AppError(502, 'MFA_PROVIDER_ERROR', '2단계 인증 정보 형식을 확인할 수 없습니다.');
  const user = data as Row;
  if (typeof user.id !== 'string' || !isUuid(user.id) || user.id.toLowerCase() !== expectedUserId.toLowerCase()) throw new AppError(502, 'MFA_PROVIDER_ERROR', '2단계 인증 사용자 정보를 확인할 수 없습니다.');
  if (!Object.prototype.hasOwnProperty.call(user, 'factors')) return [];
  const factors = user.factors;
  if (!Array.isArray(factors)) throw new AppError(502, 'MFA_PROVIDER_ERROR', '2단계 인증 정보 형식을 확인할 수 없습니다.');
  const out: Row[] = [];
  for (const raw of factors) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new AppError(502, 'MFA_PROVIDER_ERROR', '2단계 인증 정보 형식을 확인할 수 없습니다.');
    const f = raw as Row;
    if (typeof f.id !== 'string' || !f.id || typeof f.factor_type !== 'string' || !f.factor_type || !['verified', 'unverified'].includes(f.status)) throw new AppError(502, 'MFA_PROVIDER_ERROR', '2단계 인증 정보 형식을 확인할 수 없습니다.');
    if ('friendly_name' in f && f.friendly_name !== null && typeof f.friendly_name !== 'string') throw new AppError(502, 'MFA_PROVIDER_ERROR', '2단계 인증 정보 형식을 확인할 수 없습니다.');
    out.push(f);
  }
  return out;
}
function isVerifiedTotp(f: Row): boolean {
  return f.factor_type === 'totp' && f.status === 'verified';
}
function isVerifiedFactor(f: Row): boolean {
  return f.status === 'verified';
}
async function fetchFactors(env: WorkerEnv, token: string, expectedUserId: string, fetchImpl: typeof fetch): Promise<Row[]> {
  const r = await supabaseAuthedFetch(env, '/user', { token }, fetchImpl);
  if (!r.ok) throw new AppError(502, 'MFA_PROVIDER_ERROR', '2단계 인증 정보를 불러오지 못했습니다.');
  return parseUserFactors(r.data, expectedUserId);
}
async function appendAudit(env: WorkerEnv, actorId: number, action: string, target: string, detail: unknown, nowMs: number): Promise<void> {
  const prev = (await env.DB.prepare('SELECT hash FROM audit_log ORDER BY id DESC LIMIT 1').first<{ hash: string }>())?.hash ?? 'genesis';
  const at = new Date(nowMs).toISOString(), d = JSON.stringify(detail);
  const hash = await sha256Hex(JSON.stringify([prev, actorId, action, target, d, at]));
  await env.DB.prepare('INSERT INTO audit_log(actor_id,action,target,detail,prev_hash,hash,created_at) VALUES(?,?,?,?,?,?,?)').bind(actorId, action, target, d, prev, hash, at).run();
}
async function meData(env: WorkerEnv, user: AppUser): Promise<Row> {
  const db = env.DB;
  const points = await db.prepare('SELECT coalesce(sum(pending_delta),0) pending, coalesce(sum(confirmed_delta),0) confirmed FROM point_ledger WHERE user_id=?').bind(user.id).first<{ pending: number; confirmed: number }>();
  const b = await db.prepare("SELECT count(*) n, coalesce(sum(a.topic<>'K-POP'),0) culture, count(DISTINCT a.lang) langs FROM suggestions s JOIN articles a ON a.id=s.article_id WHERE s.author_id=? AND s.status='approved' AND s.type<>'typo'").bind(user.id).first<Row>();
  const have: Row = { first: b?.n ?? 0, checker: b?.n ?? 0, culture: b?.culture ?? 0, multilingual: b?.langs ?? 0 };
  const badges = BADGES.map(x => ({ ...x, progress: Math.min(have[x.key] ?? 0, x.goal), earned: (have[x.key] ?? 0) >= x.goal }));
  const suggestions = (await db.prepare('SELECT id,article_id,type,old_text,proposed_text,status,decision_reason,created_at,decided_at FROM suggestions WHERE author_id=? ORDER BY id DESC LIMIT 50').bind(user.id).all()).results ?? [];
  const ledger = (await db.prepare('SELECT suggestion_id,kind,pending_delta,confirmed_delta,reason,created_at FROM point_ledger WHERE user_id=? ORDER BY id DESC LIMIT 50').bind(user.id).all()).results ?? [];
  const notifications = (await db.prepare('SELECT message,created_at FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 20').bind(user.id).all()).results ?? [];
  return { handle: user.handle, role: user.role, email: user.email, points: { pending: points?.pending ?? 0, confirmed: points?.confirmed ?? 0 }, badges, suggestions, ledger, notifications };
}
async function publicClaims(env: WorkerEnv, limit = 500): Promise<Row[]> {
  const db = env.DB;
  const rows = (await db.prepare(`SELECT c.id,c.text,c.status,c.version,c.checked_at,a.lang,a.source_url,s.name sname,s.allow_training
    FROM claims c JOIN articles a ON a.id=c.article_id JOIN sources s ON s.id=a.source_id
    WHERE a.status IN('published','corrected') AND c.status<>'unverified' AND s.rights_confirmed=1 AND s.allow_search=1 ORDER BY c.id LIMIT ?`).bind(limit).all<Row>()).results ?? [];
  const out: Row[] = [];
  for (const c of rows) {
    const history = (await db.prepare('SELECT version article_version,old_text,new_text,suggestion_id,created_at FROM article_versions WHERE claim_id=? ORDER BY version').bind(c.id).all()).results ?? [];
    const ev = (await db.prepare("SELECT e.url,e.grade FROM evidence e JOIN suggestions s ON s.id=e.suggestion_id WHERE s.claim_id=? AND s.status='approved' AND e.grade<>'C'").bind(c.id).all()).results ?? [];
    out.push({ claim_id: c.id, value: c.text, status: c.status, version: c.version, supersedes: history.at(-1)?.old_text ?? null, language: c.lang, checked_at: c.checked_at,
      sources: [{ name: c.sname, url: c.source_url }, ...ev], correction_history: history, license: { search: true, training: !!c.allow_training } });
  }
  return out;
}
async function listArticles(env: WorkerEnv, q: Record<string, string>, admin: boolean): Promise<Row[]> {
  const w = [admin ? '1=1' : "a.status IN('published','corrected')"], p: unknown[] = [];
  for (const k of ['lang', 'topic', 'artist']) if (q[k]) { w.push(`a.${k}=?`); p.push(q[k]); }
  const sql = `SELECT a.id,a.title,a.lang,a.topic,a.artist,a.status,a.version,a.generated_at,s.name source FROM articles a JOIN sources s ON s.id=a.source_id WHERE ${w.join(' AND ')} ORDER BY a.id DESC LIMIT 100`;
  return (await env.DB.prepare(sql).bind(...p).all<Row>()).results ?? [];
}
async function articleData(env: WorkerEnv, id: number, actor: Row | null): Promise<Row> {
  const a = await env.DB.prepare('SELECT * FROM articles WHERE id=?').bind(id).first<Row>();
  if (!a) throw new AppError(404, 'NOT_FOUND', '대상을 찾을 수 없습니다.');
  if (!['published', 'corrected'].includes(a.status) && actor?.role !== 'admin') throw new AppError(404, 'NOT_FOUND', '대상을 찾을 수 없습니다.');
  const s = await env.DB.prepare('SELECT * FROM sources WHERE id=?').bind(a.source_id).first<Row>();
  const claims = (await env.DB.prepare('SELECT id,seq,text,version,status,checked_at FROM claims WHERE article_id=? ORDER BY seq').bind(id).all()).results ?? [];
  const history = (await env.DB.prepare('SELECT version,reason,suggestion_id,claim_id,old_text,new_text,created_at FROM article_versions WHERE article_id=? ORDER BY version DESC').bind(id).all()).results ?? [];
  if (actor && actor.status === 'active') {
    const nowMs = Date.now(), nowIso = new Date(nowMs).toISOString(), kstDay = new Date(nowMs + 9 * 3600_000).toISOString().slice(0, 10);
    try { await env.DB.prepare("INSERT OR IGNORE INTO events(kind,user_id,article_id,cohort,kst_day,created_at) VALUES('view',?,?,?,?,?)").bind(actor.id, id, actor.cohort, kstDay, nowIso).run(); } catch { /* view analytics must not break reading */ }
  }
  return { id: a.id, title: a.title, lang: a.lang, topic: a.topic, artist: a.artist, status: a.status, version: a.version,
    source: { name: s?.name ?? '', url: a.source_url, published_at: a.source_published_at, related_party: !!s?.related_party, rights: { search: !!s?.allow_search, display: !!s?.allow_display, training: !!s?.allow_training } },
    ai: { model: a.model, generated_at: a.generated_at, notice: 'AI가 요약한 글입니다. 문장마다 확인 상태가 다릅니다.' }, claims, history };
}

export async function handleApi(request: Request, env: WorkerEnv, ctx: ExecutionCtx, deps: ApiDeps = {}): Promise<Response> {
  const url = new URL(request.url), path = url.pathname, method = request.method, nowMs = (deps.now ?? (() => Date.now()))(), fetchImpl = deps.fetchImpl ?? fetch;
  try {
    if (path === '/api/health' && method === 'GET') return json(200, { ok: true, env: env.ENVIRONMENT ?? 'unknown' });
    if (path === '/api/types' && method === 'GET') return json(200, TYPES);

    if (path === '/api/auth/login' && method === 'POST') {
      const b = await readJson(request);
      const email = typeof b.email === 'string' ? b.email.trim().toLowerCase().slice(0, 200) : '';
      const password = typeof b.password === 'string' ? b.password.slice(0, 200) : '';
      const ip = clientIp(request), userAgent = request.headers.get('user-agent');
      if (!isEmail(email) || !password) {
        schedule(ctx, writeLoginLog(env, { event: 'login_failed', email, ip, userAgent, reason: 'invalid_input' }, fetchImpl));
        throw new AppError(400, 'INVALID', '이메일과 비밀번호를 확인해 주세요.');
      }
      const r = await supabaseToken(env, 'password', { email, password }, fetchImpl);
      // 설정 누락이나 장애를 비밀번호 오류로 안내하지 않는다.
      if (r.status >= 500) {
        schedule(ctx, writeLoginLog(env, { event: 'login_failed', email, ip, userAgent, reason: 'auth_unavailable' }, fetchImpl));
        throw r.status === 503 ? new AppError(503, 'AUTH_NOT_CONFIGURED', '로그인을 아직 사용할 수 없습니다.') : new AppError(502, 'AUTH_UNAVAILABLE', '인증 서비스가 응답하지 않습니다. 잠시 후 다시 시도해 주세요.');
      }
      const access = r.data.access_token ?? '';
      let payload: JwtPayload | null = null;
      if (r.ok && access) {
        try { payload = await verifySupabaseJwt(access, { jwksUrl: supabaseJwksUrl(env), issuer: supabaseIssuer(env), fetchImpl, now: deps.now }); } catch { payload = null; }
      }
      if (!r.ok || !access || !payload) {
        schedule(ctx, writeLoginLog(env, { event: 'login_failed', email, ip, userAgent, reason: r.ok ? 'token_invalid' : 'invalid_credentials' }, fetchImpl));
        throw new AppError(401, 'LOGIN_FAILED', '이메일 또는 비밀번호를 확인해 주세요.');
      }
      const user = await ensureAppUser(env, payload, deps);
      if (user.status !== 'active') {
        schedule(ctx, writeLoginLog(env, { event: 'login_failed', user_id: payload.sub, email, ip, userAgent, reason: 'suspended' }, fetchImpl));
        throw new AppError(403, 'SUSPENDED', '이용이 정지된 계정입니다.');
      }
      if (user.role === 'admin' && payload.aal !== 'aal2') {
        let factors: Row[];
        try { factors = await fetchFactors(env, access, payload.sub, fetchImpl); } catch {
          schedule(ctx, writeLoginLog(env, { event: 'login_failed', user_id: payload.sub, email, ip, userAgent, reason: 'mfa_lookup_failed' }, fetchImpl));
          throw new AppError(502, 'MFA_PROVIDER_ERROR', '2단계 인증 상태를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.');
        }
        const verifiedAny = factors.filter(isVerifiedFactor), verifiedTotp = factors.filter(isVerifiedTotp);
        if (verifiedAny.length > 0 && verifiedTotp.length === 0) {
          schedule(ctx, writeLoginLog(env, { event: 'login_failed', user_id: payload.sub, email, ip, userAgent, reason: 'mfa_unsupported' }, fetchImpl));
          throw new AppError(403, 'MFA_UNSUPPORTED_FACTOR', MFA_UNSUPPORTED_MESSAGE);
        }
        const mfaEnrolled = verifiedTotp.length > 0;
        const mfaFactors = verifiedTotp.map(f => ({ id: f.id, friendly_name: f.friendly_name ?? null }));
        const mfaPending = mfaEnrolled ? [] : factors.filter(f => f.factor_type === 'totp' && f.status === 'unverified').map(f => ({ id: f.id, friendly_name: f.friendly_name ?? null }));
        schedule(ctx, writeLoginLog(env, { event: 'login_failed', user_id: payload.sub, email, ip, userAgent, reason: 'mfa_required' }, fetchImpl));
        return json(200, { mfa_required: true, mfa_enrolled: mfaEnrolled, mfa_factors: mfaFactors, mfa_pending_factors: mfaPending, token: access, refresh_token: r.data.refresh_token ?? null, expires_in: r.data.expires_in ?? null, token_type: r.data.token_type ?? 'bearer', user: { id: user.id, handle: user.handle, role: user.role, email: user.email } });
      }
      schedule(ctx, writeLoginLog(env, { event: 'login_success', user_id: payload.sub, email, ip, userAgent }, fetchImpl));
      return json(200, { token: access, refresh_token: r.data.refresh_token ?? null, expires_in: r.data.expires_in ?? null, token_type: r.data.token_type ?? 'bearer', user: { id: user.id, handle: user.handle, role: user.role, email: user.email } });
    }
    if (path === '/api/auth/refresh' && method === 'POST') {
      const b = await readJson(request), refresh = typeof b.refresh_token === 'string' ? b.refresh_token : '';
      if (!refresh) throw new AppError(400, 'INVALID', 'refresh_token이 필요합니다.');
      const r = await supabaseToken(env, 'refresh_token', { refresh_token: refresh }, fetchImpl);
      if (!r.ok || !r.data.access_token) {
        schedule(ctx, writeLoginLog(env, { event: 'refresh_failed', ip: clientIp(request), userAgent: request.headers.get('user-agent'), reason: 'invalid_refresh' }, fetchImpl));
        throw new AppError(401, 'REFRESH_FAILED', '다시 로그인해 주세요.');
      }
      return json(200, { token: r.data.access_token, refresh_token: r.data.refresh_token ?? null, expires_in: r.data.expires_in ?? null, token_type: r.data.token_type ?? 'bearer' });
    }
    if (path === '/api/auth/logout' && method === 'POST') {
      const token = bearer(request);
      if (!token) throw new AppError(401, 'LOGIN_REQUIRED', '로그인이 필요합니다.');
      const payload = decodeJwtPayload(token);
      await supabaseLogout(env, token, fetchImpl);
      if (payload?.sub) schedule(ctx, writeLoginLog(env, { event: 'logout', user_id: payload.sub, email: payload.email, ip: clientIp(request), userAgent: request.headers.get('user-agent') }, fetchImpl));
      return json(200, { ok: true });
    }
    if (path === '/api/auth/mfa/factors' && method === 'GET') {
      const { payload, user } = await requireAuthWeak(request, env, deps);
      if (user.role !== 'admin') throw forbid('관리자만 2단계 인증을 설정할 수 있습니다.');
      const token = bearer(request)!;
      const list = await fetchFactors(env, token, payload.sub, fetchImpl);
      if (list.some(isVerifiedFactor) && payload.aal !== 'aal2') throw new AppError(403, 'MFA_MANAGEMENT_REQUIRES_AAL2', '이미 등록된 인증 수단이 있습니다. 변경하려면 2단계 인증이 필요합니다.');
      return json(200, { factors: list.map(sanitizeFactor) });
    }
    if (path === '/api/auth/mfa/enroll' && method === 'POST') {
      const { payload, user } = await requireAuthWeak(request, env, deps);
      if (user.role !== 'admin') throw forbid('관리자만 2단계 인증을 설정할 수 있습니다.');
      const token = bearer(request)!;
      const existing = await fetchFactors(env, token, payload.sub, fetchImpl);
      const hasVerified = existing.some(isVerifiedFactor);
      if (hasVerified && payload.aal !== 'aal2') throw new AppError(403, 'MFA_MANAGEMENT_REQUIRES_AAL2', '이미 등록된 인증 수단이 있습니다. 새 인증 수단 등록은 2단계 인증 후에만 가능합니다.');
      if (!hasVerified) {
        for (const pending of existing.filter(f => f.factor_type === 'totp' && f.status === 'unverified')) {
          const del = await supabaseAuthedFetch(env, `/factors/${encodeURIComponent(pending.id)}`, { method: 'DELETE', token }, fetchImpl);
          if (!del.ok) throw new AppError(409, 'MFA_ENROLL_FAILED', '기존 미완료 등록을 정리하지 못했습니다. 잠시 후 다시 시도해 주세요.');
        }
      }
      const r = await supabaseAuthedFetch(env, '/factors', { method: 'POST', token, body: { factor_type: 'totp', friendly_name: 'AI News Hub Admin' } }, fetchImpl);
      if (!r.ok) throw new AppError(409, 'MFA_ENROLL_FAILED', '인증 앱을 등록하지 못했습니다. 이미 등록된 인증 수단이 있는지 확인해 주세요.');
      const id = r.data?.id, totp = r.data?.totp;
      if (typeof id !== 'string' || !id || !totp || typeof totp.qr_code !== 'string' || typeof totp.secret !== 'string' || !totp.secret || typeof totp.uri !== 'string' || !totp.uri) throw new AppError(502, 'MFA_PROVIDER_ERROR', '인증 앱 등록 응답을 확인할 수 없습니다.');
      return json(200, { id, friendly_name: typeof r.data?.friendly_name === 'string' && r.data.friendly_name ? r.data.friendly_name : 'AI News Hub Admin', qr_code: totp.qr_code, secret: totp.secret, uri: totp.uri });
    }
    {
      const dm = /^\/api\/auth\/mfa\/factors\/([A-Za-z0-9_-]+)$/.exec(path);
      if (dm && method === 'DELETE') {
        await requireUser(request, env, deps, ['admin']);
        const token = bearer(request)!;
        const r = await supabaseAuthedFetch(env, `/factors/${encodeURIComponent(dm[1])}`, { method: 'DELETE', token }, fetchImpl);
        if (!r.ok) throw new AppError(r.status === 404 ? 404 : 409, 'MFA_DELETE_FAILED', '인증 수단을 삭제하지 못했습니다.');
        return json(200, { ok: true });
      }
    }
    if (path === '/api/auth/mfa/verify' && method === 'POST') {
      const { payload, user } = await requireAuthWeak(request, env, deps);
      if (user.role !== 'admin') throw forbid('관리자만 2단계 인증을 사용할 수 있습니다.');
      const b = await readJson(request), code = typeof b.code === 'string' ? b.code.replace(/\s+/g, '') : '', token = bearer(request)!;
      if (!/^\d{6}$/.test(code)) throw new AppError(400, 'INVALID', '6자리 인증 코드를 입력해 주세요.');
      const list = await fetchFactors(env, token, payload.sub, fetchImpl);
      const verifiedAny = list.filter(isVerifiedFactor), verified = list.filter(isVerifiedTotp);
      let factorId = typeof b.factor_id === 'string' ? b.factor_id : '';
      if (!factorId) {
        if (!verified.length) {
          if (verifiedAny.length > 0) throw new AppError(403, 'MFA_UNSUPPORTED_FACTOR', MFA_UNSUPPORTED_MESSAGE);
          throw new AppError(409, 'MFA_ENROLL_REQUIRED', '먼저 인증 앱을 등록해 주세요.');
        }
        factorId = String(verified[0].id);
      } else {
        const chosen = list.find((f: Row) => String(f.id) === factorId);
        if (!chosen) throw new AppError(401, 'MFA_INVALID', '인증 코드를 확인해 주세요.');
        if (chosen.factor_type !== 'totp') throw new AppError(403, 'MFA_UNSUPPORTED_FACTOR', MFA_UNSUPPORTED_MESSAGE);
        if (!isVerifiedTotp(chosen) && verifiedAny.length > 0 && payload.aal !== 'aal2') throw new AppError(403, 'MFA_MANAGEMENT_REQUIRES_AAL2', '이미 등록된 인증 수단이 있습니다. 새 인증 수단 확인은 2단계 인증 후에만 가능합니다.');
      }
      let challengeId = typeof b.challenge_id === 'string' ? b.challenge_id : '';
      if (!challengeId) {
        const ch = await supabaseAuthedFetch(env, `/factors/${encodeURIComponent(factorId)}/challenge`, { method: 'POST', token, body: {} }, fetchImpl);
        if (!ch.ok || !ch.data?.id) throw new AppError(401, 'MFA_INVALID', '인증 코드를 확인해 주세요.');
        challengeId = String(ch.data.id);
      }
      const vr = await supabaseAuthedFetch(env, `/factors/${encodeURIComponent(factorId)}/verify`, { method: 'POST', token, body: { challenge_id: challengeId, code } }, fetchImpl);
      if (!vr.ok || typeof vr.data?.access_token !== 'string') {
        schedule(ctx, writeLoginLog(env, { event: 'login_failed', user_id: payload.sub, email: payload.email, ip: clientIp(request), userAgent: request.headers.get('user-agent'), reason: 'mfa_invalid' }, fetchImpl));
        throw new AppError(401, 'MFA_INVALID', '인증 코드를 확인해 주세요.');
      }
      let newPayload: JwtPayload | null = null;
      try { newPayload = await verifySupabaseJwt(vr.data.access_token, { jwksUrl: supabaseJwksUrl(env), issuer: supabaseIssuer(env), fetchImpl, now: deps.now }); } catch { newPayload = null; }
      if (!newPayload || newPayload.aal !== 'aal2' || newPayload.sub !== payload.sub) throw new AppError(401, 'MFA_INVALID', '2단계 인증이 완료되지 않았습니다.');
      const mapped = await ensureAppUser(env, newPayload, deps);
      schedule(ctx, writeLoginLog(env, { event: 'login_success', user_id: newPayload.sub, email: newPayload.email ?? payload.email, ip: clientIp(request), userAgent: request.headers.get('user-agent'), reason: 'mfa_verified' }, fetchImpl));
      return json(200, { token: vr.data.access_token, refresh_token: vr.data.refresh_token ?? null, expires_in: vr.data.expires_in ?? null, token_type: vr.data.token_type ?? 'bearer', user: { id: mapped.id, handle: mapped.handle, role: mapped.role, email: mapped.email } });
    }
    if (path === '/api/me' && method === 'GET') {
      const { user } = await requireUser(request, env, deps);
      return json(200, await meData(env, user));
    }
    /* Public sample for the partner page (spec 6.1). The legacy address keeps answering for 12 months with Deprecation and Sunset headers. */
    if (path === '/api/public/sample-claims' && method === 'GET') return json(200, await publicClaims(env, 20), { 'cache-control': 'public, max-age=300' });
    if (path === '/api/v1/claims' && method === 'GET') return json(200, await publicClaims(env), { deprecation: 'true', sunset: 'Fri, 31 Dec 2027 00:00:00 GMT', link: '</api/public/sample-claims>; rel="successor-version", </LLMLab/docs/api>; rel="deprecation"' });
    if (path.startsWith('/api/v1/')) return handleLab(request, env, ctx, nowMs);

    if (path === '/api/articles' && method === 'GET') {
      const q = Object.fromEntries(url.searchParams);
      const admin = q.scope === 'all';
      if (admin) await requireUser(request, env, deps, ['admin']);
      return json(200, await listArticles(env, q, admin));
    }
    const am = /^\/api\/articles\/(\d+)$/.exec(path);
    if (am && method === 'GET') {
      const payload = await verifyToken(request, env, deps);
      let actor = payload ? await loadAppUser(env, payload.sub) : null;
      if (actor) actor = await revokeStaleAdmin(env, actor, deps);
      if (actor && actor.status !== 'active') actor = null;
      else if (actor && actor.role === 'admin' && payload?.aal !== 'aal2') actor = { ...actor, role: 'contributor' };
      return json(200, await articleData(env, Number(am[1]), actor));
    }
    let m: RegExpExecArray | null;
    if ((m = /^\/api\/articles\/(\d+)\/suggestions$/.exec(path)) && method === 'POST') {
      const { user } = await requireUser(request, env, deps);
      return json(200, await domain.suggest(env, user, Number(m[1]), await readJson(request), nowMs));
    }
    if ((m = /^\/api\/suggestions\/(\d+)\/appeal$/.exec(path)) && method === 'POST') {
      const { user } = await requireUser(request, env, deps);
      return json(200, await domain.appeal(env, user, Number(m[1]), await readJson(request), nowMs));
    }
    if ((m = /^\/api\/suggestions\/(\d+)\/evidence$/.exec(path)) && method === 'POST') {
      const { user } = await requireUser(request, env, deps);
      return json(200, await domain.addEvidence(env, user, Number(m[1]), await readJson(request), nowMs));
    }
    if (path === '/api/reports' && method === 'POST') {
      const { user } = await requireUser(request, env, deps);
      return json(200, await domain.report(env, user, await readJson(request), nowMs));
    }
    if (path === '/api/review/queue' && method === 'GET') {
      const { user } = await requireUser(request, env, deps, ['reviewer', 'admin']);
      return json(200, await domain.queueList(env, user, nowMs));
    }
    if ((m = /^\/api\/review\/suggestions\/(\d+)$/.exec(path)) && method === 'GET') {
      const { user } = await requireUser(request, env, deps, ['reviewer', 'admin']);
      return json(200, await domain.reviewDetail(env, user, Number(m[1]), nowMs));
    }
    if ((m = /^\/api\/review\/suggestions\/(\d+)\/([a-z]+)$/.exec(path)) && method === 'POST') {
      const { user } = await requireUser(request, env, deps, ['reviewer', 'admin']);
      return json(200, await domain.reviewAction(env, user, Number(m[1]), m[2], await readJson(request), nowMs));
    }
    if (path === '/api/admin/sources' && method === 'GET') { await requireUser(request, env, deps, ['admin']); return json(200, await domain.adminSources(env)); }
    if (path === '/api/admin/sources' && method === 'POST') { const { user } = await requireUser(request, env, deps, ['admin']); return json(200, await domain.addSource(env, user, await readJson(request), nowMs)); }
    if (path === '/api/admin/articles' && method === 'POST') { const { user } = await requireUser(request, env, deps, ['admin']); return json(200, await domain.addArticle(env, user, await readJson(request), nowMs)); }
    if ((m = /^\/api\/admin\/articles\/(\d+)\/([a-z]+)$/.exec(path)) && method === 'POST') { const { user } = await requireUser(request, env, deps, ['admin']); return json(200, await domain.articleAction(env, user, Number(m[1]), m[2], await readJson(request), nowMs)); }
    if ((m = /^\/api\/admin\/suggestions\/(\d+)\/revert$/.exec(path)) && method === 'POST') { const { user } = await requireUser(request, env, deps, ['admin']); return json(200, await domain.revertSuggestion(env, user, Number(m[1]), await readJson(request), nowMs)); }
    if (path === '/api/admin/dashboard' && method === 'GET') { const { user } = await requireUser(request, env, deps, ['admin']); return json(200, await domain.dashboard(env, user, nowMs)); }
    if (path === '/api/admin/metrics' && method === 'GET') { await requireUser(request, env, deps, ['admin']); return json(200, await domain.metrics(env)); }
    if (path === '/api/admin/points' && method === 'GET') { await requireUser(request, env, deps, ['admin']); return json(200, await domain.ledgerList(env)); }
    if (path === '/api/admin/audit' && method === 'GET') { await requireUser(request, env, deps, ['admin']); return json(200, await domain.auditData(env)); }
    if (path === '/api/admin/reports' && method === 'GET') { await requireUser(request, env, deps, ['admin']); return json(200, await domain.reportsList(env)); }
    if (path === '/api/admin/users' && method === 'GET') { await requireUser(request, env, deps, ['admin']); return json(200, await domain.adminUsers(env)); }
    if (path === '/api/admin/suggestions' && method === 'GET') { await requireUser(request, env, deps, ['admin']); return json(200, await domain.adminSuggestions(env)); }
    if (path === '/api/admin/settings' && method === 'GET') { await requireUser(request, env, deps, ['admin']); return json(200, domain.adminSettings()); }
    if (path === '/api/admin/points/adjust' && method === 'POST') { const { user } = await requireUser(request, env, deps, ['admin']); return json(200, await domain.adjustPoints(env, user, await readJson(request), nowMs)); }
    if (path === '/api/admin/points/confirm-due' && method === 'POST') { const { user } = await requireUser(request, env, deps, ['admin']); await readJson(request); return json(200, await domain.confirmDue(env, user, nowMs)); }
    if ((m = /^\/api\/admin\/users\/(\d+)\/suspend$/.exec(path)) && method === 'POST') { const { user } = await requireUser(request, env, deps, ['admin']); return json(200, await domain.suspendUser(env, user, Number(m[1]), await readJson(request), nowMs)); }
    if ((m = /^\/api\/admin\/reports\/(\d+)\/resolve$/.exec(path)) && method === 'POST') { const { user } = await requireUser(request, env, deps, ['admin']); return json(200, await domain.resolveReport(env, user, Number(m[1]), await readJson(request), nowMs)); }
    if (path === '/api/partners/inquiries' && method === 'POST') {
      const body = await readJson(request);
      return json(200, await domain.createInquiry(env, body, nowMs, created => schedule(ctx, notifyInquiry(env, created, fetchImpl))));
    }
    if (path === '/api/admin/lab/keys' && method === 'GET') { await requireUser(request, env, deps, ['admin']); return json(200, await listLabKeys(env, nowMs)); }
    if (path === '/api/admin/lab/keys' && method === 'POST') { const { user } = await requireUser(request, env, deps, ['admin']); return json(200, await createLabKey(env, user, await readJson(request), nowMs)); }
    if ((m = /^\/api\/admin\/lab\/keys\/(key_[A-Za-z0-9]{1,40})\/revoke$/.exec(path)) && method === 'POST') { const { user } = await requireUser(request, env, deps, ['admin']); await readJson(request); return json(200, await revokeLabKey(env, user, m[1], nowMs)); }
    if (path === '/api/admin/inquiries' && method === 'GET') {
      await requireUser(request, env, deps, ['admin']);
      const q: Row = {};
      for (const k of ['status', 'product', 'lang', 'q']) { const v = url.searchParams.get(k); if (v !== null) q[k] = v; }
      return json(200, await domain.listInquiries(env, q));
    }
    {
      const im = /^\/api\/admin\/inquiries\/(\d+)$/.exec(path);
      if (im && method === 'GET') {
        await requireUser(request, env, deps, ['admin']);
        return json(200, await domain.getInquiry(env, Number(im[1])));
      }
    }
    {
      const im = /^\/api\/admin\/inquiries\/(\d+)\/status$/.exec(path);
      if (im && method === 'POST') {
        const { user } = await requireUser(request, env, deps, ['admin']);
        return json(200, await domain.updateInquiryStatus(env, user, Number(im[1]), await readJson(request), nowMs));
      }
    }

    if (path.startsWith('/api/')) {
      throw new AppError(404, 'NOT_FOUND', '주소를 찾을 수 없습니다.');
    }
    throw new AppError(404, 'NOT_FOUND', '주소를 찾을 수 없습니다.');
  } catch (e) {
    return fail(e);
  }
}
