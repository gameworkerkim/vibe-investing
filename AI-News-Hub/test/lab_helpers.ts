/* Shared setup for the LLM Lab API tests: an emulated D1 with every migration, a
   mocked Supabase JWKS so that an admin token verifies, a fixed clock, and helpers
   that issue keys and call the API as a customer would. */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { handleApi } from '../src/worker_api.ts';
import { clearJwksCache } from '../src/worker_auth.ts';
import type { ExecutionCtx, WorkerEnv } from '../src/worker_types.ts';
import { D1Emulator } from './d1_emulator.ts';
import { makeTestKey, signTestJwt } from './jwt_helper.ts';
import { SchemaChecker } from './openapi_schema.ts';

export const ORIGIN = 'https://ainews.vibequant.cc', SUPABASE_URL = 'https://proj.supabase.co', ISSUER = `${SUPABASE_URL}/auth/v1`, ADMIN_SUB = '1b0e62c2-8a0e-4f5e-9d34-0e5b6b6a9f11';
export const root = new URL('../', import.meta.url), read = (p: string) => readFileSync(new URL(p, root), 'utf8');
const migration = readdirSync(new URL('migrations/', root)).filter(f => f.endsWith('.sql')).sort().map(f => read('migrations/' + f)).join('\n');
export const openapi = new SchemaChecker(JSON.parse(read('Doc/llm-lab-integration/openapi.json')));
export const kstMonth = (ms: number) => new Date(ms + 9 * 3600_000).toISOString().slice(0, 7);
export const kstDay = (ms: number) => new Date(ms + 9 * 3600_000).toISOString().slice(0, 10);

export type LabCall = { method?: string; key?: string | null; body?: unknown; headers?: Record<string, string>; rawBody?: string };
export async function setupLab(opts: { now?: number } = {}) {
  clearJwksCache();
  const em = new D1Emulator(); em.db.exec(migration);
  em.db.prepare("INSERT INTO users(handle,role,cohort,email,supabase_user_id,created_at) VALUES('owner','admin','points','owner@example.test',?,'2026-12-30T00:00:00.000Z')").run(ADMIN_SUB);
  const { privateKey, publicJwk } = await makeTestKey();
  const clock = { now: opts.now ?? Date.UTC(2026, 11, 30, 12, 0, 0) };
  const fetchImpl = (async (input: RequestInfo | URL) => String(input) === `${ISSUER}/.well-known/jwks.json` ? Response.json({ keys: [publicJwk] }) : new Response('not mocked', { status: 500 })) as typeof fetch;
  const env = { DB: em, ASSETS: { async fetch() { return new Response('nf', { status: 404 }); } }, ENVIRONMENT: 'production', APP_BASE_URL: ORIGIN, SUPABASE_URL, ADMIN_EMAILS: 'owner@example.test', LOG_IP_HASH_SALT: 'salt' } as unknown as WorkerEnv;
  const pending: Promise<unknown>[] = [], ctx = { waitUntil(p: Promise<unknown>) { pending.push(p); } } as ExecutionCtx;
  const deps = { fetchImpl, now: () => clock.now };
  const token = () => { const nowSec = Math.floor(clock.now / 1000); return signTestJwt({ sub: ADMIN_SUB, email: 'owner@example.test', aud: 'authenticated', iss: ISSUER, iat: nowSec, exp: nowSec + 3600, aal: 'aal2' }, privateKey); };
  const admin = async (path: string, body?: unknown) => {
    const headers: Record<string, string> = { authorization: `Bearer ${await token()}`, ...(body !== undefined ? { 'content-type': 'application/json' } : {}) };
    const res = await handleApi(new Request(ORIGIN + path, { method: body !== undefined ? 'POST' : 'GET', headers, body: body !== undefined ? JSON.stringify(body) : undefined }), env, ctx, deps);
    await Promise.all(pending.splice(0));
    return { status: res.status, json: await res.json() as any };
  };
  const lab = async (path: string, o: LabCall = {}) => {
    const body = o.rawBody ?? (o.body !== undefined ? JSON.stringify(o.body) : undefined);
    const headers: Record<string, string> = { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(o.key ? { authorization: `Bearer ${o.key}` } : {}), ...o.headers };
    const res = await handleApi(new Request(ORIGIN + path, { method: o.method ?? (body !== undefined ? 'POST' : 'GET'), headers, body }), env, ctx, deps);
    await Promise.all(pending.splice(0));
    const buf = new Uint8Array(await res.arrayBuffer()), isJson = (res.headers.get('content-type') ?? '').includes('json'), text = isJson || !buf.length || !(res.headers.get('content-type') ?? '').includes('gzip') ? new TextDecoder().decode(buf) : '';
    return { status: res.status, headers: res.headers, text, bytes: buf, json: isJson && text ? JSON.parse(text) : null };
  };
  const issue = async (o: { customer?: string; label?: string; scopes?: string[]; environment?: 'test' | 'live'; tier?: string; overage_policy?: 'bill' | 'block'; expires_in_days?: number } = {}) => {
    const r = await admin('/api/admin/lab/keys', { customer: o.customer ?? '예시 LLM', label: o.label ?? '키', scopes: o.scopes ?? ['feed:read', 'usage:read', 'keys:manage'], expires_in_days: o.expires_in_days ?? 90, environment: o.environment ?? 'test', ...(o.tier ? { tier: o.tier } : {}), ...(o.overage_policy ? { overage_policy: o.overage_policy } : {}) });
    assert.equal(r.status, 200, JSON.stringify(r.json)); return r.json as { id: string; secret: string; customer: { id: string; tier: string } } & Record<string, any>;
  };
  /* A checked call: status as expected, request id present, body valid against the response schema of the template path. */
  const checked = async (method: string, template: string, path: string, key: string | null, status: number, extra: LabCall = {}) => {
    const r = await lab('/api/v1' + path, { method, key, ...extra });
    assert.equal(r.status, status, `${method} ${path}: ${r.text.slice(0, 300)}`);
    assert.match(r.headers.get('x-request-id') ?? '', /^req_[0-9A-HJKMNP-TV-Z]{26}$/);
    const schema = openapi.responseSchema(template, method, status);
    if (schema && r.json !== null) openapi.assertValid(schema, r.json, `${method} ${path} ${status}`);
    else if (!schema) assert.equal(r.text, '', `${method} ${path}: no body expected`);
    return r;
  };
  return { em, env, ctx, clock, admin, lab, issue, checked, pending };
}

/* Real-looking editorial content for live keys. Names are fictional. */
export function seedLiveContent(em: D1Emulator) {
  const t0 = '2026-12-20T01:00:00.000Z', t1 = '2026-12-21T02:00:00.000Z', t2 = '2026-12-22T03:00:00.000Z';
  const run = (sql: string, ...p: unknown[]) => em.db.prepare(sql).run(...p as any[]);
  run("INSERT INTO users(id,handle,role,status,cohort,email,created_at) VALUES(10,'mia','contributor','active','points','mia@example.test',?)", t0);
  run("INSERT INTO sources(id,name,home_url,rights_confirmed,allow_search,allow_display,allow_training,related_party,created_at) VALUES(1,'예시통신','https://news.example.com',1,1,1,0,0,?)", t0);
  run("INSERT INTO sources(id,name,home_url,rights_confirmed,allow_search,allow_display,allow_training,related_party,created_at) VALUES(2,'권리 종료 매체','https://ended.example.org',0,0,0,0,0,?)", t0);
  const article = (id: number, src: number, title: string, artist: string, status: string, version: number, publishedAt: string) => {
    run("INSERT INTO articles(id,source_id,source_url,title,lang,topic,artist,source_published_at,generated_at,model,status,version,created_at) VALUES(?,?,?,?,'ko','K-POP',?,'2026-12-19T09:00:00Z',?,'mock-model',?,?,?)", id, src, `https://news.example.com/${id}`, title, artist, t0, status, version, t0);
    if (version >= 1) run("INSERT INTO article_versions(article_id,version,claims_json,reason,suggestion_id,claim_id,old_text,new_text,actor_id,created_at) VALUES(?,1,'[]','AI 초안을 검토 후 게시',NULL,NULL,NULL,NULL,1,?)", id, publishedAt);
  };
  const claim = (id: number, art: number, seq: number, text: string, version: number, status: string, checkedAt: string | null) => run('INSERT INTO claims(id,article_id,seq,text,version,status,checked_at) VALUES(?,?,?,?,?,?,?)', id, art, seq, text, version, status, checkedAt);
  const correction = (sid: number, art: number, cid: number, type: string, oldText: string, newText: string, prevStatus: string, version: number, at: string, evidence: [string, string][]) => {
    run("INSERT INTO suggestions(id,article_id,claim_id,base_version,author_id,type,severity,old_text,proposed_text,norm_text,rationale,status,prev_claim_status,applied_version,kst_day,created_at,decided_at) VALUES(?,?,?,?,10,?,'critical',?,?,?,'근거 확인','approved',?,?,'2026-12-21',?,?)", sid, art, cid, version - 1, type, oldText, newText, newText, prevStatus, version, at, at);
    for (const [url, grade] of evidence) run("INSERT INTO evidence(suggestion_id,url,host,grade,note,created_at) VALUES(?,?,?,?,'',?)", sid, url, new URL(url).host, grade, at);
    run("INSERT INTO article_versions(article_id,version,claims_json,reason,suggestion_id,claim_id,old_text,new_text,actor_id,created_at) VALUES(?,?,'[]','제안 승인',?,?,?,?,1,?)", art, version, sid, cid, oldText, newText, at);
  };
  article(1, 1, '노바라인, 첫 월드투어 일정 공개', '노바라인', 'corrected', 3, t0);
  claim(1, 1, 1, '노바라인은 내년 봄 첫 월드투어를 연다.', 1, 'announced', t0);
  claim(2, 1, 2, '확인되지 않은 문장이다.', 1, 'unverified', null);
  claim(3, 1, 3, '노바라인은 14개 도시에서 공연한다.', 2, 'corrected', t1);
  correction(1, 1, 3, 'number', '노바라인은 12개 도시에서 공연한다.', '노바라인은 14개 도시에서 공연한다.', 'announced', 2, t1, [['https://official.example.com/tour', 'A']]);
  claim(4, 1, 4, '첫 공연은 서울에서 열린다.', 2, 'corrected', t2);
  correction(2, 1, 4, 'schedule', '첫 공연은 부산에서 열린다.', '첫 공연은 서울에서 열린다.', 'cross_checked', 3, t2, [['https://daily.example.net/a', 'B'], ['https://weekly.example.org/b', 'B']]);
  article(2, 1, '하린, 솔로 앨범 발표', '하린', 'published', 1, t1);
  claim(5, 2, 1, '하린의 솔로 앨범은 1월에 나온다.', 1, 'cross_checked', t1);
  claim(6, 2, 2, '앨범에는 열 곡이 실린다.', 2, 'corrected', t1);
  correction(3, 2, 6, 'typo', '앨범에는 열곡이 실린다.', '앨범에는 열 곡이 실린다.', 'announced', 2, t1, [['https://blog.example.net/c', 'B']]);
  article(3, 1, '철회된 기사', '노바라인', 'retracted', 1, t0);
  claim(7, 3, 1, '철회된 문장이다.', 1, 'announced', t0);
  article(4, 2, '권리가 끝난 기사', '하린', 'published', 1, t0);
  claim(8, 4, 1, '권리가 끝난 문장이다.', 1, 'announced', t0);
  article(5, 1, '초안 기사', '노바라인', 'draft', 0, t0);
  claim(9, 5, 1, '초안 문장이다.', 1, 'unverified', null);
}
