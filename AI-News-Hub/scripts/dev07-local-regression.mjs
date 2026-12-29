#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [];
function check(cond, name, extra = '') {
  if (!cond) { console.error('FAIL', name, extra); throw new Error('check failed: ' + name); }
  results.push(name); console.log('PASS', name);
}
function findCachedWrangler() {
  if (process.env.WRANGLER_BIN && fs.existsSync(process.env.WRANGLER_BIN)) return process.env.WRANGLER_BIN;
  const npx = path.join(os.homedir(), '.npm', '_npx'), candidates = [];
  if (fs.existsSync(npx)) {
    for (const d of fs.readdirSync(npx)) {
      const p = path.join(npx, d, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
      const pkg = path.join(npx, d, 'node_modules', 'wrangler', 'package.json');
      if (!fs.existsSync(p) || !fs.existsSync(pkg)) continue;
      const version = JSON.parse(fs.readFileSync(pkg, 'utf8')).version || '0.0.0';
      candidates.push({ p, version });
    }
  }
  candidates.sort((a, b) => {
    const x = a.version.split('.').map(Number), y = b.version.split('.').map(Number);
    for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (y[i] || 0) - (x[i] || 0);
    return 0;
  });
  if (candidates.length) return candidates[0].p;
  throw new Error('cached wrangler not found; set WRANGLER_BIN. No download is attempted.');
}
async function freePort() {
  return await new Promise((resolve, reject) => {
    const s = net.createServer();
    s.on('error', reject);
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
  });
}
async function waitHttp(url, timeoutMs = 30000) {
  const end = Date.now() + timeoutMs;
  let lastErr;
  while (Date.now() < end) {
    try { const r = await fetch(url); if (r.ok) return; lastErr = new Error('HTTP ' + r.status); } catch (e) { lastErr = e; }
    await sleep(200);
  }
  throw new Error('timeout waiting for ' + url + ': ' + (lastErr?.message ?? ''));
}
function findD1(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { const r = findD1(p); if (r) return r; }
    else if (e.name.endsWith('.sqlite') && e.name !== 'metadata.sqlite' && p.includes(`${path.sep}d1${path.sep}`)) return p;
  }
  return null;
}
function stopChild(child) {
  if (!child || child.exitCode !== null) return;
  try { process.kill(-child.pid, 'SIGTERM'); } catch { try { child.kill('SIGTERM'); } catch {} }
}
async function forceStop(child) {
  if (!child || child.exitCode !== null) return;
  stopChild(child);
  await sleep(800);
  if (child.exitCode === null) { try { process.kill(-child.pid, 'SIGKILL'); } catch { try { child.kill('SIGKILL'); } catch {} } }
}

async function main() {
  const wrangler = findCachedWrangler();
  const wranglerConfigBefore = fs.readFileSync(path.join(root, 'wrangler.jsonc'), 'utf8');
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-news-hub-dev07-'));
  const stateDir = path.join(work, 'state');
  let workerPort = await freePort();
  const mockPort = await freePort();
  let BASE = `http://127.0.0.1:${workerPort}`;
  const MOCK = `http://127.0.0.1:${mockPort}`;
  const MOCK_PUBLISHABLE = 'sb_publishable_local_test', MOCK_SECRET = 'sb_secret_local_test';
  let mock, dev, db, wranglerLog = '', mockLog = '';
  let failed = false;
  const writeVars = adminEmails => fs.writeFileSync(path.join(work, '.dev.vars'), `ENVIRONMENT=development\nAPP_BASE_URL=${BASE}\nDEV_LOGIN=0\nEMAIL_LOGIN=0\nLOG_RETENTION_DAYS=90\nSUPABASE_URL=${MOCK}\nSUPABASE_PUBLISHABLE_KEY=${MOCK_PUBLISHABLE}\nSUPABASE_JWKS_URL=${MOCK}/auth/v1/.well-known/jwks.json\nSUPABASE_SECRET_KEY=${MOCK_SECRET}\nLOG_IP_HASH_SALT=local-test-salt\nADMIN_EMAILS=${adminEmails}\nINQUIRY_NOTIFY_WEBHOOK=${MOCK}/__webhook\n`);
  const startDev = async () => {
    const inspectorPort = await freePort();
    dev = spawn(process.execPath, [wrangler, 'dev', '--local', '--ip', '127.0.0.1', '--port', String(workerPort), '--inspector-ip', '127.0.0.1', '--inspector-port', String(inspectorPort), '--persist-to', stateDir, '--show-interactive-dev-session=false'], { cwd: work, env: { ...process.env, WRANGLER_SEND_METRICS: 'false', NO_COLOR: '1' }, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
    dev.stdout.on('data', d => wranglerLog = (wranglerLog + d.toString()).slice(-40000)); dev.stderr.on('data', d => wranglerLog = (wranglerLog + d.toString()).slice(-40000));
    await waitHttp(BASE + '/api/health', 40000);
  };
  try {
    for (const item of ['src', 'public', 'migrations', 'package.json', 'wrangler.jsonc']) {
      fs.cpSync(path.join(root, item), path.join(work, item), { recursive: true });
    }
    writeVars('audit-admin@example.test');
    const mig = spawnSync(process.execPath, [wrangler, 'd1', 'migrations', 'apply', 'ai-news-hub-prod', '--local', '--persist-to', stateDir], { cwd: work, env: { ...process.env, WRANGLER_SEND_METRICS: 'false', NO_COLOR: '1' }, encoding: 'utf8' });
    if (mig.status !== 0) throw new Error('local D1 migration failed: ' + (mig.stderr || mig.stdout).slice(-500));
    const dbPath = findD1(stateDir);
    if (!dbPath) throw new Error('local D1 sqlite file not found');
    db = new DatabaseSync(dbPath);
    db.exec('PRAGMA busy_timeout=8000');
    const migrations = db.prepare('SELECT name FROM d1_migrations ORDER BY name').all().map(r => r.name);
    check(migrations.includes('0001_init.sql') && migrations.includes('0002_worker_tx.sql') && migrations.includes('0003_lab_keys.sql') && migrations.includes('0004_lab_live.sql'), 'D1 local migrations 0001→0004 applied', JSON.stringify(migrations));
    check(db.prepare("SELECT count(*) n FROM sqlite_master WHERE name IN ('_tx_assert','uq_audit_prev')").get().n === 2, 'D1 local has _tx_assert and uq_audit_prev');

    mock = spawn(process.execPath, [path.join(root, 'scripts', 'dev07-mock-supabase.mjs')], { cwd: work, env: { ...process.env, MOCK_PORT: String(mockPort), MOCK_PUBLISHABLE_KEY: MOCK_PUBLISHABLE, MOCK_SECRET_KEY: MOCK_SECRET }, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
    mock.stdout.on('data', d => mockLog += d.toString()); mock.stderr.on('data', d => mockLog += d.toString());
    await waitHttp(MOCK + '/__health', 10000);
    await startDev();

    async function call(p, { method = 'GET', token, body, headers = {}, redirect = 'follow' } = {}) {
      const h = { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers };
      const r = await fetch(BASE + p, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined, redirect });
      const text = await r.text(); let json; try { json = text ? JSON.parse(text) : null; } catch { json = null; }
      return { status: r.status, json, text, headers: r.headers };
    }
    const one = (sql, ...p) => db.prepare(sql).get(...p);
    const assertCount = () => one('SELECT count(*) n FROM _tx_assert').n;
    async function plogin(email, password = 'audit-pass-123') {
      return call('/api/auth/login', { method: 'POST', body: { email, password }, headers: { 'cf-connecting-ip': '127.0.0.1', 'user-agent': 'dev07-harness' } });
    }
    async function adminLogin() {
      const r = await plogin('audit-admin@example.test');
      const selected = r.json?.mfa_factors?.find(f => f.id === 'factor-1');
      check(r.status === 200 && r.json?.mfa_required === true && r.json?.mfa_enrolled === true && Boolean(selected), 'MFA mock: password login returns mfa_required and selectable verified factor');
      const aal1 = r.json.token;
      const v = await call('/api/auth/mfa/verify', { method: 'POST', token: aal1, body: { code: '123456', factor_id: selected.id }, headers: { 'cf-connecting-ip': '127.0.0.1', 'user-agent': 'dev07-harness' } });
      check(v.status === 200 && v.json?.user?.role === 'admin' && v.json?.token, 'MFA mock: AAL1 selects existing verified factor and normal code raises AAL2');
      return { aal1, token: v.json.token, user: v.json.user };
    }
    async function userLogin(email) {
      const r = await plogin(email);
      check(r.status === 200 && r.json?.token && !r.json?.mfa_required, `Mock login contributor ${email}`);
      return { token: r.json.token, user: r.json.user };
    }
    async function addAndPublish(adminToken, sourceId, url, title, notes) {
      const add = await call('/api/admin/articles', { method: 'POST', token: adminToken, body: { source_id: sourceId, source_url: url, title, lang: 'ko', topic: 'K-POP', artist: 'DEV07', source_published_at: '2026-12-29T00:00:00Z', notes } });
      check(add.status === 200, 'Write: create article ' + title, add.text);
      const id = add.json.id;
      check((await call(`/api/admin/articles/${id}/submit`, { method: 'POST', token: adminToken, body: {} })).status === 200, 'Write: submit article ' + id);
      const det = await call(`/api/articles/${id}`, { token: adminToken });
      const claims = det.json.claims;
      const pub = await call(`/api/admin/articles/${id}/publish`, { method: 'POST', token: adminToken, body: { checklist: { duplicate: true, source: true, risk: true }, claim_status: { [claims[0].id]: 'announced' } } });
      check(pub.status === 200, 'Write: publish article ' + id);
      const after = await call(`/api/articles/${id}`, { token: adminToken });
      return { id, claims: after.json.claims };
    }
    async function suggest(token, articleId, claim, text, url, type = 'fact') {
      return call(`/api/articles/${articleId}/suggestions`, { method: 'POST', token, body: { claim_id: claim.id, base_version: claim.version, type, proposed_text: text, rationale: 'DEV07 가상 데이터', policy_ack: true, evidence: [{ url, grade: 'A' }] } });
    }
    async function start(token, sid) { const r = await call(`/api/review/suggestions/${sid}/start`, { method: 'POST', token, body: {} }); check(r.status === 200, 'Review start S-' + sid, r.text); }
    const approve = (token, sid, reason = 'DEV07 승인') => call(`/api/review/suggestions/${sid}/approve`, { method: 'POST', token, body: { checklist: { evidence: true, compare: true, harm: true }, reason } });

    const rootRes = await call('/'); check(rootRes.status === 200 && rootRes.text.includes('AI News Hub'), 'Workers runtime: / teaser served');
    const lab = await call('/LLMLab'); check(lab.status === 200 && lab.text.includes('partners.js'), 'Workers runtime: /LLMLab page served');
    const redir = await call('/partners?x=1', { redirect: 'manual' }); check(redir.status === 308 && redir.headers.get('location') === '/LLMLab?x=1', 'Workers runtime: /partners 308 redirect');
    const adminPage = await call('/p/admin'); check(adminPage.status === 200 && adminPage.headers.get('x-robots-tag') === 'noindex, nofollow', 'Workers runtime: /p/admin noindex');
    const health = await call('/api/health'); check(health.status === 200 && health.json.ok === true, 'Workers runtime: /api/health');

    check((await plogin('audit-admin@example.test', 'wrong-password')).status === 401, 'Auth mock: wrong password rejected');
    const preAdmin = await plogin('audit-admin@example.test');
    const weak = await call('/api/admin/audit', { token: preAdmin.json.token });
    check(weak.status === 403 && weak.json?.error?.code === 'MFA_REQUIRED', 'MFA mock: AAL1 admin token rejected MFA_REQUIRED');
    const badCode = await call('/api/auth/mfa/verify', { method: 'POST', token: preAdmin.json.token, body: { code: '000000' } });
    check(badCode.status === 401 && badCode.json?.error?.code === 'MFA_INVALID', 'MFA mock: invalid TOTP code rejected');
    const admin = await adminLogin();
    check((await call('/api/admin/audit', { token: admin.token })).json?.check?.ok === true, 'MFA mock: AAL2 admin token allowed');

    // Lab test environment: admin issues a test key, the key reads the fixture, the sandbox page is served.
    const noKey = await call('/api/v1/account'); check(noKey.status === 401 && noKey.json?.error?.code === 'UNAUTHORIZED' && /^req_/.test(noKey.json?.error?.request_id ?? ''), 'Lab: no key → 401 with request_id');
    const issued = await call('/api/admin/lab/keys', { method: 'POST', token: admin.token, body: { customer: 'dev07 고객', label: '회귀', scopes: ['feed:read', 'usage:read'], expires_in_days: 30, environment: 'test' } });
    check(issued.status === 200 && /^anh_test_[A-Za-z0-9_-]{43}$/.test(issued.json?.secret ?? '') && issued.json?.customer?.name === 'dev07 고객', 'Lab: admin issues a test key', JSON.stringify(issued.json).slice(0, 200));
    const badEnv = await call('/api/admin/lab/keys', { method: 'POST', token: admin.token, body: { customer: 'dev07 고객', label: 'x', scopes: ['feed:read'], environment: 'prod' } });
    check(badEnv.status === 400, 'Lab: unknown environment rejected');
    const labKey = issued.json.secret, bearer = { authorization: `Bearer ${labKey}` };
    const search = await call('/api/v1/search', { method: 'POST', headers: bearer, body: { query: '노바라인 공연 도시' } });
    check(search.status === 200 && search.json?.data?.[0]?.claim?.id === 'clm_501' && search.headers.get('x-request-id')?.startsWith('req_'), 'Lab: search answers the fixture to a test key', JSON.stringify(search.json).slice(0, 200));
    const gone = await call('/api/v1/claims/clm_377', { headers: bearer });
    check(gone.status === 410 && gone.json?.tombstone?.required_action === 'delete_copies', 'Lab: withdrawn claim → 410 delete_copies');
    const noScope = await call('/api/v1/keys', { headers: bearer });
    check(noScope.status === 403 && noScope.json?.error?.code === 'INSUFFICIENT_SCOPE', 'Lab: scope enforced');
    check((await call(`/api/v1/account?key=${labKey}`)).status === 401, 'Lab: key in URL rejected');
    const usage = await call('/api/v1/usage?month=' + new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 7), { headers: bearer });
    check(usage.status === 200 && usage.json?.totals?.billable_queries === 0 && usage.json?.totals?.unbilled_requests >= 1, 'Lab: usage counts test requests as unbilled', JSON.stringify(usage.json?.totals));
    const keyRows = db.prepare('SELECT key_hash, prefix FROM lab_api_keys').all();
    check(keyRows.length === 1 && keyRows[0].key_hash.length === 64 && !JSON.stringify(keyRows).includes(labKey) && !JSON.stringify(db.prepare('SELECT detail FROM audit_log').all()).includes(labKey), 'Lab: only the hash is stored, no row contains the secret');
    const listed = await call('/api/admin/lab/keys', { token: admin.token });
    check(listed.status === 200 && listed.json?.keys?.length === 1 && !('secret' in listed.json.keys[0]), 'Lab: admin list hides secrets');
    const revoked = await call(`/api/admin/lab/keys/${issued.json.id}/revoke`, { method: 'POST', token: admin.token, body: {} });
    check(revoked.status === 200 && revoked.json?.status === 'revoked' && (await call('/api/v1/account', { headers: bearer })).status === 401, 'Lab: revoked key → 401 at once');
    check((await call('/api/admin/lab/keys', { token: preAdmin.json.token })).status === 403, 'Lab: AAL1 admin cannot issue keys');
    const legacy = await call('/api/v1/claims');
    check(legacy.status === 200 && Array.isArray(legacy.json) && legacy.headers.get('deprecation') === 'true', 'Lab: legacy /api/v1/claims still answers with Deprecation header');
    const sandbox = await call('/LLMLab/sandbox'); check(sandbox.status === 200 && sandbox.text.includes('lab-sandbox.js'), 'Workers runtime: /LLMLab/sandbox page served');
    const sandboxZh = await call('/LLMLab/sandbox/zh'); check(sandboxZh.status === 200, 'Workers runtime: /LLMLab/sandbox/zh served');
    const robots = await call('/robots.txt'); check(robots.status === 200 && robots.text.includes('Sitemap:'), 'Workers runtime: /robots.txt served');
    const sitemap = await call('/sitemap.xml'); check(sitemap.status === 200 && sitemap.text.includes('/LLMLab/sandbox'), 'Workers runtime: /sitemap.xml served');
    const llms = await call('/LLMLab/docs/llms.txt'); check(llms.status === 200 && llms.text.includes('anh_test_'), 'Workers runtime: llms.txt describes the test environment');
    const weakEnroll = await call('/api/auth/mfa/enroll', { method: 'POST', token: admin.aal1, body: {} });
    check(weakEnroll.status === 403 && weakEnroll.json?.error?.code === 'MFA_MANAGEMENT_REQUIRES_AAL2', 'MFA management: AAL1 cannot enroll new factor');
    const weakFactors = await call('/api/auth/mfa/factors', { token: admin.aal1 });
    check(weakFactors.status === 403 && weakFactors.json?.error?.code === 'MFA_MANAGEMENT_REQUIRES_AAL2', 'MFA management: AAL1 cannot list factors');
    const weakDelete = await call('/api/auth/mfa/factors/factor-1', { method: 'DELETE', token: admin.aal1 });
    check(weakDelete.status === 403, 'MFA management: AAL1 cannot delete factor');
    const aal2Factors = await call('/api/auth/mfa/factors', { token: admin.token });
    check(aal2Factors.status === 200 && aal2Factors.json.factors.length >= 1, 'MFA management: AAL2 can list factors');
    const aal2Enroll = await call('/api/auth/mfa/enroll', { method: 'POST', token: admin.token, body: {} });
    check(aal2Enroll.status === 200 && aal2Enroll.json.id === 'factor-2', 'MFA management: AAL2 can enroll another factor');
    const aal2Delete = await call('/api/auth/mfa/factors/factor-2', { method: 'DELETE', token: admin.token });
    check(aal2Delete.status === 200, 'MFA management: AAL2 can delete a factor');
    const fan1 = await userLogin('fan1@example.test');
    check((await call('/api/admin/audit', { token: fan1.token })).status === 403, 'AuthZ: contributor denied admin API');
    check((await call('/api/auth/mfa/factors', { token: fan1.token })).status === 403, 'AuthZ: contributor denied MFA admin endpoint');

    const src = await call('/api/admin/sources', { method: 'POST', token: admin.token, body: { name: 'DEV07 통신', home_url: 'https://dev07.example.com', rights_confirmed: true, allow_search: true, allow_display: true, allow_training: false, related_party: false } });
    check(src.status === 200 && src.json.id, 'Write: create source'); const sourceId = src.json.id;
    check(assertCount() === 0, '_tx_assert clean after source write');
    const art1 = await addAndPublish(admin.token, sourceId, 'https://dev07.example.com/a1', 'DEV07 기사 1', '첫 번째 문장이다. 두 번째 문장이다. 세 번째 문장이다. 네 번째 문장이다. 다섯 번째 문장이다.');
    check(art1.claims.length === 5, 'Write: article has 5 claims');
    check((await call('/api/articles')).json.some(a => a.id === art1.id), 'Read: published article listed');
    check((await call('/api/v1/claims')).json.some(c => c.value === '첫 번째 문장이다.'), 'Read: verified claim public API');
    check((await call('/api/admin/articles', { method: 'POST', token: admin.token, body: { source_id: sourceId, source_url: 'https://dev07.example.com/a1', title: '중복', lang: 'ko', topic: 'K-POP', artist: '', source_published_at: '2026-12-29T00:00:00Z', notes: '문장.' } })).status === 409, 'Write: duplicate source_url rejected 409');
    const inquiryBase = { company: 'DEV07 한빛 "AI"', name: '김민수', email: 'dev07-inquiry@example.test', lang: 'ko', product: 'k_culture_feed', message: 'DEV07 베타 문의입니다. "인용부호"와 \'작은따옴표\'를 포함합니다.' };
    const inq = await call('/api/partners/inquiries', { method: 'POST', body: inquiryBase });
    check(inq.status === 200 && Number.isInteger(inq.json?.id), 'Inquiry: normal creation saved', inq.text);
    const inqId = inq.json.id;
    let hooks = [];
    for (let i = 0; i < 25 && hooks.length === 0; i++) { await sleep(200); hooks = await (await fetch(MOCK + '/__webhooks')).json(); }
    check(hooks.length === 1 && typeof hooks[0]?.text === 'string' && hooks[0].text.includes(`I-${inqId}`), 'Inquiry notify: webhook called once with inquiry number', JSON.stringify(hooks));
    const hookRaw = JSON.stringify(hooks[0]);
    check(!hookRaw.includes(inquiryBase.email) && !hookRaw.includes(inquiryBase.message) && !hookRaw.includes(inquiryBase.name) && hookRaw.includes('/p/admin#inquiries'), 'Inquiry notify: no customer email/name/message, admin link present');
    const inqRow = one('SELECT * FROM partner_inquiries WHERE id=?', inqId);
    check(inqRow?.company === inquiryBase.company && inqRow?.message === inquiryBase.message && inqRow?.email === inquiryBase.email, 'Inquiry: normal fields stored as data');
    const inqList = await call('/api/admin/inquiries', { token: admin.token });
    check(inqList.status === 200 && inqList.json.some(x => x.id === inqId && x.company === inquiryBase.company), 'Inquiry: admin list includes created inquiry');
    const inqDetail = await call(`/api/admin/inquiries/${inqId}`, { token: admin.token });
    check(inqDetail.status === 200 && inqDetail.json.email === inquiryBase.email && inqDetail.json.message === inquiryBase.message, 'Inquiry: admin detail matches stored data');
    const inqSame = await call(`/api/admin/inquiries/${inqId}/status`, { method: 'POST', token: admin.token, body: { status: 'new' } });
    check(inqSame.status === 400 && inqSame.json?.error?.code === 'INVALID', 'Inquiry: unchanged status without note rejected 400', inqSame.text);
    check(one("SELECT count(*) n FROM audit_log WHERE action='partner.inquiry.status' AND target=?", `inquiry:${inqId}`).n === 0, 'Inquiry: rejected unchanged save left no audit row');
    const inqUpdate = await call(`/api/admin/inquiries/${inqId}/status`, { method: 'POST', token: admin.token, body: { status: 'contacted', note: 'DEV07 회신 준비' } });
    check(inqUpdate.status === 200 && inqUpdate.json.status === 'contacted', 'Inquiry: admin status update succeeds', inqUpdate.text);
    check(one('SELECT status FROM partner_inquiries WHERE id=?', inqId).status === 'contacted', 'Inquiry: status persisted in local D1');
    const inqAudit = one("SELECT detail FROM audit_log WHERE action='partner.inquiry.status' AND target=? ORDER BY id DESC LIMIT 1", `inquiry:${inqId}`);
    check(inqAudit && JSON.parse(inqAudit.detail).from === 'new' && JSON.parse(inqAudit.detail).to === 'contacted' && JSON.parse(inqAudit.detail).note === 'DEV07 회신 준비', 'Inquiry: status change audited');
    check((await call('/api/admin/inquiries')).status === 401, 'Inquiry: anonymous admin list denied 401');
    check((await call(`/api/admin/inquiries/${inqId}`)).status === 401, 'Inquiry: anonymous admin detail denied 401');
    check((await call(`/api/admin/inquiries/${inqId}/status`, { method: 'POST', body: { status: 'closed' } })).status === 401, 'Inquiry: anonymous status update denied 401');
    check((await call('/api/admin/inquiries', { token: fan1.token })).status === 403, 'Inquiry: contributor admin list denied 403');
    check((await call(`/api/admin/inquiries/${inqId}`, { token: fan1.token })).status === 403, 'Inquiry: contributor admin detail denied 403');
    check((await call(`/api/admin/inquiries/${inqId}/status`, { method: 'POST', token: fan1.token, body: { status: 'closed' } })).status === 403, 'Inquiry: contributor status update denied 403');
    check(one('SELECT status FROM partner_inquiries WHERE id=?', inqId).status === 'contacted', 'Inquiry: denied non-admin did not change status');
    const beforeSql = one('SELECT count(*) n FROM partner_inquiries').n;
    for (const over of [
      { company: "DEV07' OR 1=1 --" },
      { name: "Bobby'; DROP TABLE partner_inquiries; --" },
      { message: "DEV07 SQL ' OR 1=1 -- DROP TABLE partner_inquiries; --" },
      { message: "1' OR '1'='1" },
      { message: "'; DELETE FROM partner_inquiries; --" },
      { message: 'UNION SELECT username, password FROM users' },
      { message: 'SLEEP(5)' },
      { message: 'DROP TABLE partner_inquiries; --' },
      { message: 'DELETE FROM partner_inquiries WHERE id=1' },
    ]) {
      const field = Object.keys(over)[0];
      const r = await call('/api/partners/inquiries', { method: 'POST', body: { ...inquiryBase, ...over } });
      check(r.status === 200 && one(`SELECT ${field} v FROM partner_inquiries WHERE id=?`, r.json.id).v === over[field], `Inquiry: SQL text stored as plain data (${field})`, r.text);
    }
    check(one('SELECT count(*) n FROM partner_inquiries').n === beforeSql + 9, 'Inquiry: SQL text created exactly its own rows');
    check(one("SELECT count(*) n FROM sqlite_master WHERE type='table' AND name='partner_inquiries'").n === 1 && one('SELECT count(*) n FROM partner_inquiries WHERE id=?', inqId).n === 1, 'Inquiry: SQL text did not execute or remove prior rows');
    const sqlSearch = await call('/api/admin/inquiries?q=' + encodeURIComponent("' OR 1=1 --"), { token: admin.token });
    check(sqlSearch.status === 200 && sqlSearch.json.length === 2 && sqlSearch.json.every(x => (x.company + x.message).includes("' OR 1=1 --")), 'Inquiry: SQL-like search is bound as literal data', sqlSearch.text);
    const inqNaturalSql = await call('/api/partners/inquiries', { method: 'POST', body: { ...inquiryBase, company: 'DEV07 SQL Guide', email: 'dev07-sql-safe@example.test', message: 'SQL 인젝션을 막기 위해 파라미터 바인딩과 감사 로그를 문의합니다.' } });
    check(inqNaturalSql.status === 200 && Number.isInteger(inqNaturalSql.json?.id), 'Inquiry: natural SQL-related question accepted', inqNaturalSql.text);
    const beforeMarkup = one('SELECT count(*) n FROM partner_inquiries').n;
    for (const [field, value] of [['company', '<div onclick=alert(1)>x</div>'], ['name', '<img src=x onerror=alert(1)>'], ['message', '<script>alert(1)</script>'], ['message', '<svg/onload=alert(1)>'], ['message', '<!-- comment -->']]) {
      const r = await call('/api/partners/inquiries', { method: 'POST', body: { ...inquiryBase, [field]: value } });
      check(r.status === 400 && r.json?.error?.code === 'INVALID', `Inquiry: active markup rejected (${field})`, r.text);
    }
    check(one('SELECT count(*) n FROM partner_inquiries').n === beforeMarkup, 'Inquiry: rejected markup created no rows');
    check(assertCount() === 0, '_tx_assert clean after inquiry writes, rejections and status updates');

    for (let i = 0; i < 10; i++) {
      const r = await call('/api/admin/sources', { method: 'POST', token: admin.token, body: { name: `반복 출처 ${i}`, home_url: `https://repeat${i}.example.com`, rights_confirmed: true, allow_search: true, allow_display: true } });
      check(r.status === 200, `Repeated success: source ${i + 1}/10`, r.text);
      check(assertCount() === 0, `_tx_assert bounded after success ${i + 1}`);
    }

    const fan2 = await userLogin('fan2@example.test');
    const sConc = await suggest(fan2.token, art1.id, art1.claims[1], '동시 승인 문장이다.', 'https://dev07.example.com/e1'); check(sConc.status === 200, 'Concurrent: suggestion created');
    const sidConc = sConc.json.id; await start(admin.token, sidConc);
    const [a1r, a2r] = await Promise.all([approve(admin.token, sidConc, '동시 승인 A'), approve(admin.token, sidConc, '동시 승인 B')]);
    const sorted = [a1r.status, a2r.status].sort((a, b) => a - b);
    check(sorted[0] === 200 && sorted[1] === 409, 'Concurrent: exactly one approve succeeds, one conflicts', JSON.stringify(sorted));
    check(one('SELECT count(*) n FROM article_versions WHERE article_id=? AND version=2', art1.id).n === 1, 'Concurrent: one article version row');
    check(one("SELECT count(*) n FROM point_ledger WHERE suggestion_id=? AND kind='award'", sidConc).n === 1, 'Concurrent: one award ledger row');
    check(assertCount() === 0, '_tx_assert clean after concurrent approval');
    check((await call(`/api/articles/${art1.id}`)).json.claims[1].text === '동시 승인 문장이다.', 'Write: claim updated once');

    const [cs1, cs2] = await Promise.all([
      call('/api/admin/sources', { method: 'POST', token: admin.token, body: { name: '동시 출처 A', home_url: 'https://concurrent-a.example.com', rights_confirmed: true, allow_search: true, allow_display: true } }),
      call('/api/admin/sources', { method: 'POST', token: admin.token, body: { name: '동시 출처 B', home_url: 'https://concurrent-b.example.com', rights_confirmed: true, allow_search: true, allow_display: true } }),
    ]);
    check(cs1.status === 200 && cs2.status === 200, 'Concurrent writes: two different sources both succeed', `${cs1.status}/${cs2.status}`);
    check(assertCount() === 0, '_tx_assert clean after concurrent different writes');
    check(one("SELECT count(*) n FROM sources WHERE name IN ('동시 출처 A','동시 출처 B')").n === 2, 'Concurrent writes: both sources persisted');

    const art2 = await addAndPublish(admin.token, sourceId, 'https://dev07.example.com/a2', 'DEV07 기사 2', '한도 문장 하나다. 한도 문장 둘이다. 한도 문장 셋이다. 한도 문장 넷이다.');
    const fan3 = await userLogin('fan3@example.test');
    const sRb = await suggest(fan3.token, art2.id, art2.claims[2], '롤백 대상 문장이다.', 'https://dev07.example.com/e2'); check(sRb.status === 200, 'Rollback: suggestion created');
    const sidRb = sRb.json.id; await start(admin.token, sidRb);
    const before = { audit: one('SELECT count(*) n FROM audit_log').n, ver: one('SELECT count(*) n FROM article_versions WHERE article_id=?', art2.id).n, notif: one('SELECT count(*) n FROM notifications').n };
    db.exec("CREATE TRIGGER dev07_fail_award BEFORE INSERT ON point_ledger WHEN NEW.kind='award' BEGIN SELECT RAISE(ABORT,'dev07 forced failure'); END");
    const failed = await approve(admin.token, sidRb, '롤백 검증');
    check(failed.status === 500, 'Rollback: forced mid-batch failure returns 500');
    const rbClaim = one('SELECT * FROM claims WHERE id=?', art2.claims[2].id);
    check(rbClaim.text === '한도 문장 셋이다.' && rbClaim.version === 1 && rbClaim.status === 'unverified', 'Rollback: claim unchanged');
    check(one('SELECT * FROM articles WHERE id=?', art2.id).version === 1, 'Rollback: article version unchanged');
    check(one('SELECT count(*) n FROM article_versions WHERE article_id=?', art2.id).n === before.ver, 'Rollback: no version row');
    check(one("SELECT count(*) n FROM point_ledger WHERE suggestion_id=? AND kind='award'", sidRb).n === 0, 'Rollback: no award ledger row');
    check(one('SELECT status FROM suggestions WHERE id=?', sidRb).status === 'in_review', 'Rollback: suggestion still in_review');
    check(one('SELECT count(*) n FROM audit_log').n === before.audit, 'Rollback: no audit rows leaked');
    check(one('SELECT count(*) n FROM notifications').n === before.notif, 'Rollback: no notification rows leaked');
    check(assertCount() === 0, '_tx_assert clean after forced rollback');
    db.exec('DROP TRIGGER dev07_fail_award');
    check((await approve(admin.token, sidRb, '롤백 후 재시도')).status === 200, 'Rollback: retry succeeds');
    check(assertCount() === 0, '_tx_assert clean after rollback retry');

    const fan4 = await userLogin('fan4@example.test');
    for (let i = 1; i <= 5; i++) check((await suggest(fan4.token, art2.id, art2.claims[3], `일일 제안 한도 문장 ${i}이다.`, `https://dev07.example.com/limit${i}`)).status === 200, `Limit: suggestion ${i}/5 accepted`);
    const sixth = await suggest(fan4.token, art2.id, art2.claims[3], '일일 제안 한도 초과 문장이다.', 'https://dev07.example.com/limit6');
    check(sixth.status === 429 && sixth.json?.error?.code === 'DAILY_LIMIT', 'Limit: 6th suggestion rejected DAILY_LIMIT');
    check(assertCount() === 0, '_tx_assert clean after daily limit rejection');

    const fan5 = await userLogin('fan5@example.test');
    const capClaims = (await call(`/api/articles/${art1.id}`)).json.claims.slice(2, 5);
    const sIds5 = [];
    for (const [idx, c] of capClaims.entries()) { const r = await suggest(fan5.token, art1.id, c, `일일 포인트 상한 문장 ${idx + 1}이다.`, `https://dev07.example.com/cap${idx}`); check(r.status === 200, `Cap: suggestion ${idx + 1} created`, r.text); sIds5.push(r.json.id); }
    for (const sid of sIds5) { await start(admin.token, sid); check((await approve(admin.token, sid, '일일 상한 검증')).status === 200, 'Cap: approve S-' + sid); }
    const fan5Id = one("SELECT id FROM users WHERE lower(email)='fan5@example.test'").id;
    const awards5 = db.prepare("SELECT pending_delta FROM point_ledger WHERE user_id=? AND kind='award' ORDER BY id").all(fan5Id).map(r => r.pending_delta);
    check(awards5.length === 2 && awards5[0] === 250 && awards5[1] === 250, 'Cap: daily award cap holds at 500P', JSON.stringify(awards5));
    const capped = one("SELECT detail FROM audit_log WHERE action='points.capped' ORDER BY id DESC LIMIT 1");
    check(capped && JSON.parse(capped.detail).want === 250 && JSON.parse(capped.detail).amt === 0, 'Cap: daily points.capped audit recorded');

    const fan6 = await userLogin('fan6@example.test');
    const fan6Id = one("SELECT id FROM users WHERE lower(email)='fan6@example.test'").id;
    const adminId = one("SELECT id FROM users WHERE lower(email)='audit-admin@example.test'").id;
    const nowMs = Date.now(), kstYesterday = new Date(nowMs - 24 * 3600_000 + 9 * 3600_000).toISOString().slice(0, 10), ts = new Date(nowMs - 24 * 3600_000).toISOString();
    db.prepare("INSERT INTO suggestions(id,article_id,claim_id,base_version,author_id,type,severity,old_text,proposed_text,norm_text,rationale,status,kst_day,created_at,decided_at) VALUES(9001,?,?,1,?,'fact','major','과거 문장','과거 제안 문장','past-seed','월간 상한 준비','approved',?,?,?)").run(art1.id, art1.claims[0].id, fan6Id, kstYesterday, ts, ts);
    db.prepare("INSERT INTO point_ledger(user_id,suggestion_id,kind,pending_delta,confirmed_delta,idem_key,reason,actor_id,created_at) VALUES(?,9001,'award',2900,0,'award:9001','월간 상한 준비',?,?)").run(fan6Id, adminId, ts);
    const sMonth = await suggest(fan6.token, art2.id, art2.claims[3], '월간 포인트 상한 문장이다.', 'https://dev07.example.com/monthly');
    check(sMonth.status === 200, 'Cap: monthly-cap suggestion created', sMonth.text);
    await start(admin.token, sMonth.json.id); check((await approve(admin.token, sMonth.json.id, '월간 상한 검증')).status === 200, 'Cap: monthly approve ok');
    const monthRow = one("SELECT pending_delta FROM point_ledger WHERE suggestion_id=? AND kind='award'", sMonth.json.id);
    check(monthRow?.pending_delta === 100, 'Cap: monthly cap yields 100P (total 3000P)');
    const monthAudit = one("SELECT detail FROM audit_log WHERE action='points.capped' ORDER BY id DESC LIMIT 1");
    check(monthAudit && JSON.parse(monthAudit.detail).want === 250 && JSON.parse(monthAudit.detail).amt === 100, 'Cap: monthly points.capped audit want=250 amt=100');
    check(assertCount() === 0, '_tx_assert clean after cap tests');

    const auditEnd = await call('/api/admin/audit', { token: admin.token });
    check(auditEnd.status === 200 && auditEnd.json.check.ok === true && auditEnd.json.check.count > 0, 'Audit: hash chain verifies after all writes');
    const auditCounts = one('SELECT count(*) n, count(DISTINCT prev_hash) d FROM audit_log');
    check(auditCounts.n === auditCounts.d, 'Audit: all prev_hash values unique');
    let blocked = false; try { db.prepare("UPDATE audit_log SET action='tamper' WHERE id=1").run(); } catch { blocked = true; }
    check(blocked, 'Audit: append-only trigger blocks UPDATE');
    check(assertCount() === 0, '_tx_assert is empty after all successful and failed batches');
    const mockLogs = await (await fetch(MOCK + '/__logs')).json();
    check(mockLogs.length > 0 && mockLogs.every(l => !JSON.stringify(l).includes('audit-pass-123') && !JSON.stringify(l).includes('wrong-password')), 'Logs: no raw passwords in login log payloads');
    check(mockLogs.some(l => l.event === 'login_success') && mockLogs.some(l => l.event === 'login_failed'), 'Logs: login_success and login_failed captured');
    check(mockLogs.every(l => !('email' in l) && !('password' in l) && !('token' in l) && (l.email_hash === null || /^[0-9a-f]{64}$/.test(l.email_hash))), 'Logs: identifiers hashed, no raw email/token/password keys');
    const dash = await call('/api/admin/dashboard', { token: admin.token });
    // Live keys: real published claims, metering, limits, rotation.
    const liveIssued = await call('/api/admin/lab/keys', { method: 'POST', token: admin.token, body: { customer: 'dev07 계약 고객', label: '실데이터', scopes: ['feed:read', 'usage:read', 'keys:manage'], expires_in_days: 30, environment: 'live', tier: 'up_to_10m', overage_policy: 'bill' } });
    check(liveIssued.status === 200 && /^anh_live_[A-Za-z0-9_-]{43}$/.test(liveIssued.json?.secret ?? '') && liveIssued.json?.customer?.tier === 'up_to_10m', 'Lab live: admin issues a live key with tier', JSON.stringify(liveIssued.json).slice(0, 200));
    const liveBearer = { authorization: `Bearer ${liveIssued.json.secret}` };
    const liveAccount = await call('/api/v1/account', { headers: liveBearer });
    check(liveAccount.status === 200 && liveAccount.json?.environment === 'live' && liveAccount.json?.limits?.query_requests_per_minute === 60 && liveAccount.json?.included_per_month?.queries === 200000, 'Lab live: account shows tier limits', JSON.stringify(liveAccount.json).slice(0, 200));
    const liveEntities = await call('/api/v1/entities?q=DEV07', { headers: liveBearer });
    check(liveEntities.status === 200 && liveEntities.json?.data?.length >= 1 && /^ent_[0-9a-f]{20}$/.test(liveEntities.json.data[0].id), 'Lab live: entities come from published articles', JSON.stringify(liveEntities.json).slice(0, 200));
    const liveClaims = await call(`/api/v1/entities/${liveEntities.json?.data?.[0]?.id}/claims`, { headers: liveBearer });
    check(liveClaims.status === 200 && liveClaims.json?.data?.every(c => /^clm_\d+$/.test(c.id) && c.evidence.length >= 1 && ['announced', 'cross_checked'].includes(c.verification_status)), 'Lab live: entity claims are published verified sentences with evidence', JSON.stringify(liveClaims.json).slice(0, 300));
    const liveSearch = await call('/api/v1/search', { method: 'POST', headers: liveBearer, body: { query: 'DEV07' } });
    check(liveSearch.status === 200 && Array.isArray(liveSearch.json?.data), 'Lab live: search answers');
    check((await call('/api/v1/claims/clm_999999', { headers: liveBearer })).status === 404, 'Lab live: unknown claim 404');
    const liveUsage = await call('/api/v1/usage?month=' + new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 7), { headers: liveBearer });
    check(liveUsage.status === 200 && liveUsage.json?.totals?.billable_queries === 3 && liveUsage.json?.included?.queries === 200000, 'Lab live: three successful query calls billed, errors not', JSON.stringify(liveUsage.json?.totals));
    const rotated = await call(`/api/v1/keys/${liveIssued.json.id}/rotate`, { method: 'POST', headers: { ...liveBearer, 'idempotency-key': 'dev07-rotate-000000001' }, body: { overlap_seconds: 0 } });
    check(rotated.status === 201 && /^anh_live_/.test(rotated.json?.secret ?? '') && rotated.json?.replaces?.key_id === liveIssued.json.id, 'Lab live: rotation issues a new secret', JSON.stringify(rotated.json).slice(0, 200));
    check((await call('/api/v1/account', { headers: liveBearer })).status === 401, 'Lab live: overlap 0 revokes the old key at once');
    const replayed = await call(`/api/v1/keys/${liveIssued.json.id}/rotate`, { method: 'POST', headers: { authorization: `Bearer ${rotated.json.secret}`, 'idempotency-key': 'dev07-rotate-000000001' }, body: { overlap_seconds: 0 } });
    check(replayed.status === 201 && replayed.json?.secret === null && replayed.headers.get('idempotency-replayed') === 'true', 'Lab live: idempotent replay returns no secret');
    const logRes = await fetch(BASE + '/api/v1/usage/logs/' + new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10), { headers: { authorization: `Bearer ${rotated.json.secret}` } });
    check(logRes.status === 200 && logRes.headers.get('content-type') === 'application/gzip' && (await logRes.arrayBuffer()).byteLength > 20, 'Lab live: usage log downloads as gzip');
    let limitedStatus = 0;
    for (let i = 0; i < 31; i++) { const r = await call('/api/v1/account', { headers: { authorization: `Bearer ${rotated.json.secret}` } }); limitedStatus = r.status; if (r.status === 429) { check(r.headers.get('retry-after') !== null && r.json?.error?.code === 'RATE_LIMITED', 'Lab live: 429 carries Retry-After'); break; } }
    check(limitedStatus === 429, 'Lab live: management calls limited to 30 per minute');
    const sample = await call('/api/public/sample-claims');
    check(sample.status === 200 && Array.isArray(sample.json) && sample.json.length <= 20, 'Public: /api/public/sample-claims serves the partner sample');
    check(dash.status === 200 && dash.json.articles && dash.json.metrics, 'Dashboard: read model responds');

    await forceStop(dev); dev = null;
    workerPort = await freePort(); BASE = `http://127.0.0.1:${workerPort}`;
    writeVars('other-owner@example.test');
    await startDev();
    const revokedApi = await call('/api/admin/audit', { token: admin.token });
    check(revokedApi.status === 403 && revokedApi.json?.error?.code === 'FORBIDDEN', 'Role revocation: live AAL2 admin token denied after ADMIN_EMAILS removal');
    const adminUserRow = one("SELECT id,role FROM users WHERE lower(email)='audit-admin@example.test'");
    check(adminUserRow.role === 'contributor', 'Role revocation: D1 role demoted to contributor');
    check(one("SELECT count(*) n FROM audit_log WHERE action='admin.revoked' AND target=?", `user:${adminUserRow.id}`).n === 1, 'Role revocation: admin.revoked audit recorded');
    const meRevoked = await call('/api/me', { token: admin.token });
    check(meRevoked.status === 200 && meRevoked.json?.role === 'contributor', 'Role revocation: existing session reports contributor');
    let prevHash = 'genesis', chainOk = true;
    for (const row of db.prepare('SELECT * FROM audit_log ORDER BY id').all()) {
      const expected = createHash('sha256').update(JSON.stringify([prevHash, row.actor_id, row.action, row.target, row.detail, row.created_at])).digest('hex');
      if (row.prev_hash !== prevHash || row.hash !== expected) { chainOk = false; break; }
      prevHash = row.hash;
    }
    check(chainOk, 'Role revocation: audit hash chain valid after demotion');
    check(assertCount() === 0, '_tx_assert clean after role revocation');
    console.log(JSON.stringify({ passed: results.length, auditCount: auditEnd.json.check.count + 1, finalAssertRows: assertCount(), mockLogEntries: mockLogs.length, wranglerConfigPreserved: fs.readFileSync(path.join(root, 'wrangler.jsonc'), 'utf8') === wranglerConfigBefore }));
  } catch (e) {
    failed = true;
    console.error('RUNTIME_REGRESSION_FAILED', e instanceof Error ? e.message : e);
    if (wranglerLog) console.error('wrangler tail:', wranglerLog.slice(-1500));
    if (mockLog) console.error('mock tail:', mockLog.slice(-1000));
    process.exitCode = 1;
  } finally {
    await forceStop(dev); await forceStop(mock);
    db?.close();
    if (!process.env.DEV07_KEEP && !failed) { try { fs.rmSync(work, { recursive: true, force: true }); } catch {} }
    else console.log('kept temp workspace:', work);
  }
}
await main();
