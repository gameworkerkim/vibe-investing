import { AppError, BADGES, TYPES, bad, forbid, str } from './rules.ts';
import type { AppUser, ExecutionCtx, JwtPayload, Row, WorkerEnv } from './worker_types.ts';
import {
  adminEmails, decodeJwtPayload, isEmail, isUuid, supabaseJwksUrl, supabaseIssuer, supabaseLogout, supabaseToken, verifySupabaseJwt, writeLoginLog,
} from './worker_auth.ts';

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
    await db.prepare("UPDATE users SET role='admin' WHERE id=?").bind(user.id).run();
    user = { ...user, role: 'admin' };
  }
  if (!user) throw new AppError(500, 'USER_MAPPING', '사용자 정보를 준비하지 못했습니다.');
  return user;
}
async function requireUser(req: Request, env: WorkerEnv, deps: ApiDeps, roles?: string[]): Promise<{ payload: JwtPayload; user: AppUser }> {
  const payload = await verifyToken(req, env, deps);
  if (!payload) throw new AppError(401, 'LOGIN_REQUIRED', '로그인이 필요합니다.');
  const user = await loadAppUser(env, payload.sub);
  if (!user) throw new AppError(401, 'LOGIN_REQUIRED', '로그인이 필요합니다.');
  if (user.status !== 'active') throw new AppError(403, 'SUSPENDED', '이용이 정지된 계정입니다.');
  if (roles && !roles.includes(user.role)) throw forbid('이 작업을 할 권한이 없습니다.');
  return { payload, user };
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
async function publicClaims(env: WorkerEnv): Promise<Row[]> {
  const db = env.DB;
  const rows = (await db.prepare(`SELECT c.id,c.text,c.status,c.version,c.checked_at,a.lang,a.source_url,s.name sname,s.allow_training
    FROM claims c JOIN articles a ON a.id=c.article_id JOIN sources s ON s.id=a.source_id
    WHERE a.status IN('published','corrected') AND c.status<>'unverified' AND s.rights_confirmed=1 AND s.allow_search=1 ORDER BY c.id LIMIT 500`).all<Row>()).results ?? [];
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
      const access = r.data.access_token ?? '';
      const payload = r.ok && access ? decodeJwtPayload(access) : null;
      if (!r.ok || !access || !payload?.sub) {
        schedule(ctx, writeLoginLog(env, { event: 'login_failed', email, ip, userAgent, reason: 'invalid_credentials' }, fetchImpl));
        throw new AppError(401, 'LOGIN_FAILED', '이메일 또는 비밀번호를 확인해 주세요.');
      }
      const user = await ensureAppUser(env, payload, deps);
      if (user.status !== 'active') {
        schedule(ctx, writeLoginLog(env, { event: 'login_failed', user_id: payload.sub, email, ip, userAgent, reason: 'suspended' }, fetchImpl));
        throw new AppError(403, 'SUSPENDED', '이용이 정지된 계정입니다.');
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
    if (path === '/api/me' && method === 'GET') {
      const { user } = await requireUser(request, env, deps);
      return json(200, await meData(env, user));
    }
    if (path === '/api/v1/claims' && method === 'GET') return json(200, await publicClaims(env));

    if (path === '/api/articles' && method === 'GET') {
      const q = Object.fromEntries(url.searchParams);
      const admin = q.scope === 'all';
      if (admin) await requireUser(request, env, deps, ['admin']);
      return json(200, await listArticles(env, q, admin));
    }
    const am = /^\/api\/articles\/(\d+)$/.exec(path);
    if (am && method === 'GET') {
      const payload = await verifyToken(request, env, deps);
      const actor = payload ? await loadAppUser(env, payload.sub) : null;
      return json(200, await articleData(env, Number(am[1]), actor));
    }
    if (path === '/api/partners/inquiries' && method === 'POST') {
      const b = await readJson(request);
      const company = str(b.company, '회사명', 120), name = str(b.name, '이름', 80), email = str(b.email, '이메일', 200).toLowerCase();
      if (!isEmail(email)) throw bad('이메일 형식을 확인해 주세요.');
      const lang = ['ko', 'en', 'zh'].includes(b.lang as string) ? b.lang as string : 'ko';
      const products = ['k_culture_feed', 'news_grounding', 'multilingual', 'evaluation', 'other'];
      if (!products.includes(b.product as string)) throw bad('관심 상품을 선택해 주세요.');
      const message = str(b.message, '문의 내용', 2000);
      const at = new Date(nowMs).toISOString();
      const r = await env.DB.prepare('INSERT INTO partner_inquiries(company,name,email,lang,product,message,created_at) VALUES(?,?,?,?,?,?,?)').bind(company, name, email, lang, b.product, message, at).run();
      const id = r.meta?.last_row_id;
      try { await appendAudit(env, 0, 'partner.inquiry', `inquiry:${id}`, { company, lang, product: b.product }, nowMs); } catch { /* non-blocking */ }
      return json(200, { id });
    }
    if (path === '/api/admin/inquiries' && method === 'GET') {
      await requireUser(request, env, deps, ['admin']);
      const rows = (await env.DB.prepare('SELECT id,company,name,email,lang,product,message,status,created_at FROM partner_inquiries ORDER BY id DESC LIMIT 100').all()).results ?? [];
      return json(200, rows);
    }

    if (path.startsWith('/api/')) {
      throw new AppError(501, 'NOT_IMPLEMENTED', '이 API는 Cloudflare 이전이 아직 완료되지 않았습니다.');
    }
    throw new AppError(404, 'NOT_FOUND', '주소를 찾을 수 없습니다.');
  } catch (e) {
    return fail(e);
  }
}
