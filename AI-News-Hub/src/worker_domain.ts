import { AppError, BADGES, POLICY, TYPES, INQUIRY_STATUSES, PARTNER_LANGS, PARTNER_PRODUCTS, bad, conflict, forbid, idOf, int, link, normalizeEmail, plainText, str } from './rules.ts';
import { mockDraft } from './draft.ts';
import type { AppUser, Row, WorkerEnv } from './worker_types.ts';

const DAY = 86400_000;
const nowIsoOf = (nowMs: number) => new Date(nowMs).toISOString();
const sha256Hex = async (value: string) => {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(d), b => b.toString(16).padStart(2, '0')).join('');
};
export interface Stmt { sql: string; params?: unknown[] }
export interface AuditEntry { action: string; target: string; detail?: unknown; at?: string }

export async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  let last: unknown;
  for (let i = 0; i < 5; i++) {
    try { return await fn(); } catch (e) {
      last = e;
      if (e instanceof AppError) throw e;
      const msg = e instanceof Error ? e.message : String(e);
      const retryable = /audit_log\.prev_hash|CHECK constraint failed|article_versions\.article_id|point_ledger\.idem_key|appeals\.suggestion_id|UNIQUE constraint failed: (suggestions|sources|articles|reports|partner_inquiries)\.id|SQLITE_BUSY|database is locked/i.test(msg);
      if (!retryable) throw e;
      await new Promise(r => setTimeout(r, 4 * (i + 1)));
    }
  }
  throw new AppError(409, 'CONFLICT', '동시에 처리되었습니다. 다시 시도해 주세요.');
}
export async function get<T = Row>(env: WorkerEnv, sql: string, ...params: unknown[]): Promise<T | null> {
  return env.DB.prepare(sql).bind(...params).first<T>();
}
export async function all<T = Row>(env: WorkerEnv, sql: string, ...params: unknown[]): Promise<T[]> {
  return (await env.DB.prepare(sql).bind(...params).all<T>()).results ?? [];
}
export async function runBatch(env: WorkerEnv, list: Stmt[]): Promise<void> {
  const all = [...list, { sql: 'DELETE FROM _tx_assert' }];
  await env.DB.batch(all.map(s => env.DB.prepare(s.sql).bind(...(s.params ?? []))));
}
async function nextId(env: WorkerEnv, table: 'sources' | 'articles' | 'suggestions' | 'reports' | 'partner_inquiries'): Promise<number> {
  return Number((await get<{ id: number }>(env, `SELECT coalesce(max(id),0)+1 id FROM ${table}`))!.id);
}
async function rowOf(env: WorkerEnv, table: 'articles' | 'suggestions' | 'claims' | 'sources' | 'users' | 'reports' | 'appeals' | 'partner_inquiries', id: number): Promise<Row> {
  const r = await get(env, `SELECT * FROM ${table} WHERE id=?`, id);
  if (!r) throw new AppError(404, 'NOT_FOUND', '대상을 찾을 수 없습니다.');
  return r;
}
export async function auditStmts(env: WorkerEnv, actorId: number, entries: AuditEntry[], nowIso: string): Promise<Stmt[]> {
  let prev = (await get<{ hash: string }>(env, 'SELECT hash FROM audit_log ORDER BY id DESC LIMIT 1'))?.hash ?? 'genesis';
  const out: Stmt[] = [];
  for (const e of entries) {
    const at = e.at ?? nowIso, d = JSON.stringify(e.detail ?? {});
    const hash = await sha256Hex(JSON.stringify([prev, actorId, e.action, e.target, d, at]));
    out.push({ sql: 'INSERT INTO audit_log(actor_id,action,target,detail,prev_hash,hash,created_at) VALUES(?,?,?,?,?,?,?)', params: [actorId, e.action, e.target, d, prev, hash, at] });
    prev = hash;
  }
  return out;
}
async function changeAdminRole(env: WorkerEnv, userId: number, grant: boolean, nowMs: number): Promise<void> {
  const action = grant ? 'admin.granted' : 'admin.revoked';
  await withRetry(async () => {
    const nowIso = nowIsoOf(nowMs), target = `user:${userId}`, detail = JSON.stringify({ reason: 'admin_emails' });
    const prev = (await get<{ hash: string }>(env, 'SELECT hash FROM audit_log ORDER BY id DESC LIMIT 1'))?.hash ?? 'genesis';
    const hash = await sha256Hex(JSON.stringify([prev, 0, action, target, detail, nowIso]));
    await runBatch(env, [
      { sql: grant ? "UPDATE users SET role='admin' WHERE id=? AND role<>'admin'" : "UPDATE users SET role='contributor' WHERE id=? AND role='admin'", params: [userId] },
      { sql: 'INSERT INTO audit_log(actor_id,action,target,detail,prev_hash,hash,created_at) SELECT 0,?,?,?,?,?,? WHERE changes()=1', params: [action, target, detail, prev, hash, nowIso] },
    ]);
  });
}
export const grantAdmin = (env: WorkerEnv, userId: number, nowMs: number) => changeAdminRole(env, userId, true, nowMs);
export const revokeAdmin = (env: WorkerEnv, userId: number, nowMs: number) => changeAdminRole(env, userId, false, nowMs);

const changesOne: Stmt = { sql: 'INSERT INTO _tx_assert(ok) SELECT CASE WHEN changes()=1 THEN 1 ELSE 0 END' };
const assertCond = (sql: string, params: unknown[] = []): Stmt => ({ sql: `INSERT INTO _tx_assert(ok) SELECT CASE WHEN (${sql}) THEN 1 ELSE 0 END`, params });
const notifyStmt = (user: number, message: string, at: string): Stmt => ({ sql: 'INSERT INTO notifications(user_id,message,created_at) VALUES(?,?,?)', params: [user, message, at] });

function badgesFromRows(rows: Row[]) {
  const valid = rows.filter(r => r.type !== 'typo');
  const have: Row = { first: valid.length, checker: valid.length, culture: valid.filter(r => r.topic !== 'K-POP').length, multilingual: new Set(valid.map(r => r.lang)).size };
  return BADGES.map(b => ({ ...b, progress: Math.min(have[b.key], b.goal), earned: have[b.key] >= b.goal }));
}
async function approvedRows(env: WorkerEnv, uid: number): Promise<Row[]> {
  return all(env, "SELECT s.id,s.type,a.topic,a.lang FROM suggestions s JOIN articles a ON a.id=s.article_id WHERE s.author_id=? AND s.status='approved'", uid);
}
async function badgeDiffStmts(env: WorkerEnv, actorId: number, uid: number, before: ReturnType<typeof badgesFromRows>, after: ReturnType<typeof badgesFromRows>, at: string): Promise<{ audits: AuditEntry[]; stmts: Stmt[] }> {
  const audits: AuditEntry[] = [], stmts: Stmt[] = [];
  for (const [i, b] of after.entries()) if (b.earned !== before[i].earned) {
    audits.push({ action: b.earned ? 'badge.earned' : 'badge.removed', target: `user:${uid}`, detail: { badge: b.key } });
    stmts.push(notifyStmt(uid, b.earned ? `배지 획득: ${b.label}` : `승인 취소로 배지 '${b.label}'의 조건이 풀렸습니다.`, at));
  }
  return { audits, stmts };
}
async function flagsOf(env: WorkerEnv, s: Row, nowMs: number): Promise<string[]> {
  const t = Date.parse(s.created_at), f: string[] = [];
  const burst = await get<{ n: number }>(env, 'SELECT count(DISTINCT author_id) n FROM suggestions WHERE claim_id=? AND created_at BETWEEN ? AND ?', s.claim_id, new Date(t - 3600_000).toISOString(), new Date(t + 3600_000).toISOString());
  if ((burst?.n ?? 0) >= POLICY.burstUsers) f.push('동시 제출');
  const rej = await get<{ n: number }>(env, "SELECT count(*) n FROM suggestions WHERE author_id=? AND status IN('rejected','rejected_final') AND decided_at>?", s.author_id, new Date(nowMs - 7 * DAY).toISOString());
  if ((rej?.n ?? 0) >= 3) f.push('반복 반려');
  return f;
}
async function evidenceStmts(env: WorkerEnv, sid: number, list: unknown, min: number, nowIso: string): Promise<Stmt[]> {
  if (!Array.isArray(list) || list.length < min) throw bad('근거 링크를 한 개 이상 입력해 주세요.');
  if (list.length > 5) throw bad('근거는 한 번에 5개까지 입력할 수 있습니다.');
  const existing = new Set((await all<{ url: string }>(env, 'SELECT url FROM evidence WHERE suggestion_id=?', sid)).map(e => e.url));
  const seen = new Set<string>(), out: Stmt[] = [];
  for (const raw of list) {
    const e = raw as Row;
    if (!e || typeof e !== 'object' || !['A', 'B', 'C'].includes(e.grade)) throw bad('근거 종류를 선택해 주세요.');
    const { url, host } = link(e.url);
    if (existing.has(url) || seen.has(url)) throw conflict('DUPLICATE_EVIDENCE', '이미 등록한 근거입니다.');
    seen.add(url);
    out.push({ sql: 'INSERT INTO evidence(suggestion_id,url,host,grade,note,created_at) VALUES(?,?,?,?,?,?)', params: [sid, url, host, e.grade, e.note ? str(e.note, '근거 설명', 300) : '', nowIso] });
  }
  return out;
}
async function checkEvidence(env: WorkerEnv, s: Row, b: Row): Promise<void> {
  if (s.type === 'typo') return;
  const ev = await all<{ host: string; grade: string }>(env, 'SELECT host,grade FROM evidence WHERE suggestion_id=?', s.id);
  if (ev.some(e => e.grade === 'A')) return;
  if (s.type === 'schedule') throw conflict('EVIDENCE_REQUIRED', '일정 수정은 A등급(공식 발표) 근거가 필요합니다.');
  if (new Set(ev.filter(e => e.grade === 'B').map(e => e.host)).size < 2) throw conflict('EVIDENCE_REQUIRED', 'A등급 1건 또는 서로 다른 매체의 B등급 2건이 필요합니다.');
  if (b.independent_confirmed !== true) throw bad('두 보도가 같은 보도자료를 옮긴 것이 아닌지 확인해 주세요.');
}

// ---- Suggestions and reports ----

export async function suggest(env: WorkerEnv, actor: AppUser, articleId: number, b: Row, nowMs: number): Promise<Row> {
  if (typeof b.type !== 'string' || !Object.hasOwn(TYPES, b.type)) throw bad('오류 유형을 선택해 주세요.');
  if (b.policy_ack !== true) throw bad('사생활, 건강, 확인되지 않은 소문이 없는지 확인해 주세요.');
  const text = str(b.proposed_text, '수정 문장', 1000), why = str(b.rationale, '제안 이유', 1000), ai = b.seen_in_ai ? str(b.seen_in_ai, 'AI 이름', 40) : '';
  const norm = text.toLowerCase().replace(/[\s.,!?'"“”‘’]/g, '');
  return withRetry(async () => {
    const art = await rowOf(env, 'articles', articleId), c = await rowOf(env, 'claims', int(b.claim_id, '문장'));
    if (c.article_id !== articleId || !['published', 'corrected'].includes(art.status)) throw new AppError(404, 'NOT_FOUND', '제안할 수 있는 문장이 아닙니다.');
    if (b.base_version !== c.version) throw conflict('STALE_BASE', '문장이 바뀌었습니다. 새 문장을 확인한 뒤 다시 제안해 주세요.');
    if (text === c.text) throw bad('현재 문장과 같습니다.');
    const dup = await get<{ id: number }>(env, "SELECT id FROM suggestions WHERE claim_id=? AND norm_text=? AND status IN('submitted','in_review','held','appealed')", c.id, norm);
    if (dup) throw conflict('DUPLICATE_SUGGESTION', `같은 수정안을 이미 검토하고 있습니다. 제안 S-${dup.id}`);
    const nowIso = nowIsoOf(nowMs), kstDay = new Date(nowMs + 9 * 3600_000).toISOString().slice(0, 10);
    const today = await get<{ n: number }>(env, 'SELECT count(*) n FROM suggestions WHERE author_id=? AND kst_day=?', actor.id, kstDay);
    if ((today?.n ?? 0) >= POLICY.dailySuggestions) throw new AppError(429, 'DAILY_LIMIT', `하루 ${POLICY.dailySuggestions}건까지 제안할 수 있습니다.`);
    const id = await nextId(env, 'suggestions'), sev = TYPES[b.type].severity;
    const evStmts = await evidenceStmts(env, id, b.evidence ?? [], b.type === 'typo' ? 0 : 1, nowIso);
    const audits = await auditStmts(env, actor.id, [{ action: 'suggestion.submit', target: `suggestion:${id}`, detail: { type: b.type, severity: sev } }], nowIso);
    const list: Stmt[] = [
      { sql: "INSERT INTO suggestions(id,article_id,claim_id,base_version,author_id,type,severity,old_text,proposed_text,norm_text,rationale,seen_in_ai,status,kst_day,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,'submitted',?,?)", params: [id, articleId, c.id, c.version, actor.id, b.type, sev, c.text, text, norm, why, ai, kstDay, nowIso] },
      ...evStmts,
      assertCond('(SELECT count(*) FROM suggestions WHERE author_id=? AND kst_day=?) <= ?', [actor.id, kstDay, POLICY.dailySuggestions]),
      ...audits,
    ];
    try { await runBatch(env, list); } catch (e) {
      const m = e instanceof Error ? e.message : '';
      if (/suggestions\.claim_id|uq_open_suggestion|suggestions\.norm_text/i.test(m)) throw conflict('DUPLICATE_SUGGESTION', '같은 수정안을 이미 검토하고 있습니다.');
      if (/evidence\.suggestion_id|evidence\.url/i.test(m)) throw conflict('DUPLICATE_EVIDENCE', '이미 등록한 근거입니다.');
      throw e;
    }
    return { id, status: 'submitted', severity: sev };
  });
}

export async function addEvidence(env: WorkerEnv, actor: AppUser, sid: number, b: Row, nowMs: number): Promise<Row> {
  return withRetry(async () => {
    const s = await rowOf(env, 'suggestions', sid);
    if (s.author_id !== actor.id) throw forbid('본인 제안에만 근거를 더할 수 있습니다.');
    if (s.status !== 'held') throw conflict('BAD_STATE', '보류된 제안에만 근거를 더할 수 있습니다.');
    const nowIso = nowIsoOf(nowMs);
    const ev = await evidenceStmts(env, sid, b.evidence, 1, nowIso);
    const audits = await auditStmts(env, actor.id, [{ action: 'suggestion.evidence', target: `suggestion:${sid}` }], nowIso);
    await runBatch(env, [...ev, ...audits]);
    return { ok: true };
  });
}

export async function appeal(env: WorkerEnv, actor: AppUser, sid: number, b: Row, nowMs: number): Promise<Row> {
  const reason = str(b.reason, '이의 제기 이유', 1000);
  return withRetry(async () => {
    const s = await rowOf(env, 'suggestions', sid);
    if (s.author_id !== actor.id) throw forbid('본인 제안에만 이의를 제기할 수 있습니다.');
    if (s.status !== 'rejected') throw conflict('BAD_STATE', '반려된 제안에 한 번만 이의를 제기할 수 있습니다.');
    if (nowMs - Date.parse(s.decided_at) > POLICY.appealDays * DAY) throw conflict('APPEAL_EXPIRED', `결정 후 ${POLICY.appealDays}일 안에만 이의를 제기할 수 있습니다.`);
    const same = await get<{ id: number }>(env, "SELECT id FROM suggestions WHERE claim_id=? AND norm_text=? AND id<>? AND status IN('submitted','in_review','held','appealed')", s.claim_id, s.norm_text, sid);
    if (same) throw conflict('DUPLICATE_SUGGESTION', `같은 수정안을 이미 검토하고 있습니다. 제안 S-${same.id}`);
    const nowIso = nowIsoOf(nowMs);
    const ev = await evidenceStmts(env, sid, b.evidence ?? [], s.type === 'typo' ? 0 : 1, nowIso);
    const audits = await auditStmts(env, actor.id, [{ action: 'suggestion.appeal', target: `suggestion:${sid}`, detail: { reason } }], nowIso);
    try {
      await runBatch(env, [
        ...ev,
        { sql: 'INSERT INTO appeals(suggestion_id,reason,original_decider,created_at) VALUES(?,?,?,?)', params: [sid, reason, s.decided_by, nowIso] },
        { sql: "UPDATE suggestions SET status='appealed' WHERE id=? AND status='rejected'", params: [sid] }, changesOne,
        ...audits,
      ]);
    } catch (e) {
      const m = e instanceof Error ? e.message : '';
      if (/evidence\.suggestion_id|evidence\.url/i.test(m)) throw conflict('DUPLICATE_EVIDENCE', '이미 등록한 근거입니다.');
      throw e;
    }
    return { id: sid, status: 'appealed' };
  });
}

export async function report(env: WorkerEnv, actor: AppUser, b: Row, nowMs: number): Promise<Row> {
  const detail = str(b.detail, '신고 내용', 1000), targetId = int(b.target_id, '대상');
  if (!['article', 'suggestion'].includes(b.target_type) || !['privacy', 'defamation', 'copyright', 'abuse', 'other'].includes(b.category)) throw bad('신고 대상과 종류를 선택해 주세요.');
  return withRetry(async () => {
    const target = await rowOf(env, b.target_type === 'article' ? 'articles' : 'suggestions', targetId);
    const visible = b.target_type === 'article' ? ['published', 'corrected'].includes(target.status) : target.author_id === actor.id || actor.role !== 'contributor';
    if (!visible) throw new AppError(404, 'NOT_FOUND', '대상을 찾을 수 없습니다.');
    if (await get(env, "SELECT 1 FROM reports WHERE reporter_id=? AND target_type=? AND target_id=? AND status='open'", actor.id, b.target_type, targetId)) throw conflict('DUPLICATE_REPORT', '이미 신고한 대상입니다.');
    const nowIso = nowIsoOf(nowMs), rid = await nextId(env, 'reports');
    const audits = await auditStmts(env, actor.id, [{ action: 'report.create', target: `report:${rid}`, detail: { category: b.category } }], nowIso);
    try {
      await runBatch(env, [
        { sql: 'INSERT INTO reports(id,reporter_id,target_type,target_id,category,detail,created_at) VALUES(?,?,?,?,?,?,?)', params: [rid, actor.id, b.target_type, targetId, b.category, detail, nowIso] },
        ...audits,
      ]);
    } catch (e) {
      if (/reports\.reporter_id|reports\.target/i.test(e instanceof Error ? e.message : '')) throw conflict('DUPLICATE_REPORT', '이미 신고한 대상입니다.');
      throw e;
    }
    return { id: rid };
  });
}

// ---- Review ----

export async function queueList(env: WorkerEnv, actor: AppUser, nowMs: number): Promise<Row[]> {
  if (!['reviewer', 'admin'].includes(actor.role)) throw forbid('이 작업을 할 권한이 없습니다.');
  const rows = await all(env, `SELECT s.id,s.article_id,s.claim_id,s.author_id,s.type,s.severity,s.old_text,s.status,s.reviewer_id,s.created_at,a.title,a.lang,src.name source_name,
    (SELECT group_concat(grade,'') FROM evidence e WHERE e.suggestion_id=s.id) grades FROM suggestions s JOIN articles a ON a.id=s.article_id JOIN sources src ON src.id=a.source_id
    WHERE s.status IN('submitted','in_review','held','appealed') ORDER BY CASE s.severity WHEN 'critical' THEN 0 WHEN 'major' THEN 1 ELSE 2 END, s.created_at LIMIT 200`);
  const out: Row[] = [];
  for (const r of rows) {
    const { author_id, ...s } = r;
    out.push({ ...s, type_label: TYPES[s.type].label, flags: await flagsOf(env, { ...s, author_id }, nowMs) });
  }
  return out;
}

export async function reviewDetail(env: WorkerEnv, actor: AppUser, id: number, nowMs: number): Promise<Row> {
  if (!['reviewer', 'admin'].includes(actor.role)) throw forbid('이 작업을 할 권한이 없습니다.');
  const s = await rowOf(env, 'suggestions', id), a = await rowOf(env, 'articles', s.article_id), c = await rowOf(env, 'claims', s.claim_id);
  const evidence = await all(env, 'SELECT url,host,grade,note FROM evidence WHERE suggestion_id=?', id);
  const appealRow = await get<{ reason: string; created_at: string }>(env, 'SELECT reason,created_at FROM appeals WHERE suggestion_id=?', id);
  return { id: s.id, status: s.status, type: s.type, type_label: TYPES[s.type].label, severity: s.severity, old_text: s.old_text, proposed_text: s.proposed_text, rationale: s.rationale, seen_in_ai: s.seen_in_ai,
    contributor: `C-${s.author_id}`, own: s.author_id === actor.id, stale: c.version !== s.base_version, base_version: s.base_version, created_at: s.created_at,
    article: { id: a.id, title: a.title, source_url: a.source_url }, evidence, flags: await flagsOf(env, s, nowMs), appeal: appealRow ?? null, decision_reason: s.decision_reason };
}

export async function reviewAction(env: WorkerEnv, actor: AppUser, id: number, action: string, b: Row, nowMs: number): Promise<Row> {
  if (!['reviewer', 'admin'].includes(actor.role)) throw forbid('이 작업을 할 권한이 없습니다.');
  const T: Record<string, string[]> = { start: ['submitted', 'held'], approve: ['in_review'], reject: ['in_review'], hold: ['in_review'], overturn: ['appealed'], uphold: ['appealed'] };
  if (!Object.hasOwn(T, action)) throw new AppError(404, 'NOT_FOUND', '지원하지 않는 작업입니다.');
  const reason = action === 'start' ? '' : str(b.reason, '결정 사유', 1000);
  return withRetry(async () => {
    const s = await rowOf(env, 'suggestions', id);
    if (s.author_id === actor.id) throw forbid('본인 제안은 검토할 수 없습니다.');
    if (!T[action].includes(s.status)) throw conflict('BAD_STATE', `현재 상태(${s.status})에서는 할 수 없는 작업입니다.`);
    const nowIso = nowIsoOf(nowMs);
    if (action === 'start') {
      const audits = await auditStmts(env, actor.id, [{ action: 'review.start', target: `suggestion:${id}`, detail: { from: s.status } }], nowIso);
      await runBatch(env, [{ sql: "UPDATE suggestions SET status='in_review',reviewer_id=? WHERE id=? AND status IN('submitted','held')", params: [actor.id, id] }, changesOne, ...audits]);
      return { id, status: 'in_review' };
    }
    if (s.severity === 'critical' && actor.role !== 'admin') throw forbid('중대 제안은 관리자만 결정할 수 있습니다.');
    if (s.status === 'in_review' && s.reviewer_id !== actor.id && actor.role !== 'admin') throw forbid('다른 검토자가 맡은 제안입니다.');
    const ap = s.status === 'appealed' ? await get<{ original_decider: number }>(env, 'SELECT original_decider FROM appeals WHERE suggestion_id=?', id) : null;
    if (s.status === 'appealed' && ap?.original_decider === actor.id) throw forbid('처음 결정한 사람은 이의 제기를 판단할 수 없습니다.');
    const to = ({ approve: 'approved', overturn: 'approved', reject: 'rejected', uphold: 'rejected_final', hold: 'held' } as Row)[action] as string;
    const list: Stmt[] = [], audits: AuditEntry[] = [];
    const authorBefore = await approvedRows(env, s.author_id);
    const beforeBadges = badgesFromRows(authorBefore);
    let afterBadges = beforeBadges;
    if (to === 'approved') {
      const c = b.checklist ?? {}, claim = await rowOf(env, 'claims', s.claim_id), art = await rowOf(env, 'articles', s.article_id);
      if (!(c.evidence === true && c.compare === true && c.harm === true)) throw bad('근거, 현재 문장, 명예훼손과 사생활을 모두 확인해 주세요.');
      if (!['published', 'corrected'].includes(art.status)) throw conflict('BAD_STATE', '게시 중인 기사가 아닙니다.');
      if (claim.version !== s.base_version) throw conflict('STALE_BASE', '검토 중에 문장이 바뀌었습니다. 새 문장과 다시 비교해 주세요.');
      await checkEvidence(env, s, b);
      const newArticleVersion = art.version + 1, nowIsoClaim = nowIso;
      const claimsAfter = (await all(env, 'SELECT id,seq,text,version,status FROM claims WHERE article_id=? ORDER BY seq', art.id)).map(r => r.id === claim.id ? { ...r, text: s.proposed_text, version: claim.version + 1, status: 'corrected' } : r);
      list.push({ sql: "UPDATE claims SET text=?,version=version+1,status='corrected',checked_at=? WHERE id=? AND version=?", params: [s.proposed_text, nowIsoClaim, claim.id, claim.version] }, changesOne);
      list.push({ sql: "UPDATE articles SET status='corrected' WHERE id=? AND status IN('published','corrected')", params: [art.id] }, changesOne);
      list.push({ sql: 'INSERT INTO article_versions(article_id,version,claims_json,reason,suggestion_id,claim_id,old_text,new_text,actor_id,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)', params: [art.id, newArticleVersion, JSON.stringify(claimsAfter), reason, s.id, claim.id, claim.text, s.proposed_text, actor.id, nowIso] });
      list.push({ sql: 'UPDATE articles SET version=? WHERE id=? AND version=?', params: [newArticleVersion, art.id, art.version] }, changesOne);
      list.push({ sql: 'UPDATE suggestions SET prev_claim_status=?,applied_version=?,recurrence=? WHERE id=?', params: [claim.status, claim.version + 1, b.recurrence === true ? 1 : 0, s.id] });
      audits.push({ action: 'article.correct', target: `article:${art.id}`, detail: { version: newArticleVersion, suggestion: s.id } });
      const author = await rowOf(env, 'users', s.author_id);
      if (author.cohort !== 'control') {
        const official = await get(env, "SELECT 1 FROM evidence WHERE suggestion_id=? AND grade='A'", s.id);
        const want = s.type === 'typo' ? POLICY.typo : POLICY.base + (official ? POLICY.officialSource : 0);
        const used = async (like: string) => Number((await get<{ n: number }>(env, "SELECT coalesce(sum(p.pending_delta),0) n FROM point_ledger p JOIN suggestions s ON s.id=p.suggestion_id WHERE p.user_id=? AND p.kind='award' AND s.kst_day LIKE ?", s.author_id, like))!.n);
        const usedDay = await used(s.kst_day), usedMonth = await used(s.kst_day.slice(0, 7) + '%');
        const amt = Math.max(0, Math.min(want, POLICY.dailyCap - usedDay, POLICY.monthlyCap - usedMonth));
        if (amt < want) audits.push({ action: 'points.capped', target: `suggestion:${s.id}`, detail: { want, amt } });
        if (amt > 0) {
          list.push({ sql: "INSERT INTO point_ledger(user_id,suggestion_id,kind,pending_delta,confirmed_delta,idem_key,reason,actor_id,created_at) VALUES(?,?,'award',?,0,?,'승인된 기여',?,?)", params: [s.author_id, s.id, amt, `award:${s.id}`, actor.id, nowIso] });
          list.push(assertCond("(SELECT coalesce(sum(p.pending_delta),0) FROM point_ledger p JOIN suggestions s ON s.id=p.suggestion_id WHERE p.user_id=? AND p.kind='award' AND s.kst_day=?) <= ? AND (SELECT coalesce(sum(p.pending_delta),0) FROM point_ledger p JOIN suggestions s ON s.id=p.suggestion_id WHERE p.user_id=? AND p.kind='award' AND s.kst_day LIKE ?) <= ?", [s.author_id, s.kst_day, POLICY.dailyCap, s.author_id, s.kst_day.slice(0, 7) + '%', POLICY.monthlyCap]));
        }
      }
      afterBadges = badgesFromRows([...authorBefore, { id: s.id, type: s.type, topic: art.topic, lang: art.lang }]);
    }
    list.push({ sql: 'UPDATE suggestions SET status=?,decided_by=?,decision_reason=?,decided_at=? WHERE id=? AND status=?', params: [to, actor.id, reason, nowIso, id, s.status] }, changesOne);
    if (s.status === 'appealed') list.push({ sql: 'UPDATE appeals SET outcome=? WHERE suggestion_id=?', params: [action, id] });
    audits.push({ action: `review.${action}`, target: `suggestion:${id}`, detail: { from: s.status, to, reason } });
    const msgMap: Row = { approved: '승인', rejected: '반려', rejected_final: '이의 제기 기각', held: '보류, 근거를 보완해 주세요' };
    list.push(notifyStmt(s.author_id, `제안 S-${id}: ${msgMap[to]}. ${reason}`, nowIso));
    const bd = await badgeDiffStmts(env, actor.id, s.author_id, beforeBadges, afterBadges, nowIso);
    audits.push(...bd.audits); list.push(...bd.stmts);
    const auditList = await auditStmts(env, actor.id, audits, nowIso);
    list.push(...auditList);
    await runBatch(env, list);
    return { id, status: to };
  });
}

// ---- Admin sources, articles, revert ----

export async function addSource(env: WorkerEnv, actor: AppUser, b: Row, nowMs: number): Promise<Row> {
  if (actor.role !== 'admin') throw forbid('이 작업을 할 권한이 없습니다.');
  const name = str(b.name, '출처 이름', 100), { url } = link(b.home_url);
  const f = (k: string) => b[k] === true ? 1 : 0;
  if (!f('rights_confirmed') && (f('allow_search') || f('allow_display') || f('allow_training'))) throw bad('이용 권리를 확인한 뒤 허용 범위를 선택해 주세요.');
  return withRetry(async () => {
    const nowIso = nowIsoOf(nowMs), id = await nextId(env, 'sources');
    const audits = await auditStmts(env, actor.id, [{ action: 'source.create', target: `source:${id}`, detail: { name } }], nowIso);
    await runBatch(env, [
      { sql: 'INSERT INTO sources(id,name,home_url,rights_confirmed,allow_search,allow_display,allow_training,related_party,created_at) VALUES(?,?,?,?,?,?,?,?,?)', params: [id, name, url, f('rights_confirmed'), f('allow_search'), f('allow_display'), f('allow_training'), f('related_party'), nowIso] },
      ...audits,
    ]);
    return { id };
  });
}

export async function addArticle(env: WorkerEnv, actor: AppUser, b: Row, nowMs: number): Promise<Row> {
  if (actor.role !== 'admin') throw forbid('이 작업을 할 권한이 없습니다.');
  const src = await rowOf(env, 'sources', int(b.source_id, '출처')), { url } = link(b.source_url);
  const title = str(b.title, '제목', 200), lang = str(b.lang, '언어', 10), topic = str(b.topic, '주제', 40);
  const artist = b.artist ? str(b.artist, '아티스트', 80) : '', pub = Date.parse(str(b.source_published_at, '원문 발행 시각', 40));
  if (Number.isNaN(pub)) throw bad('원문 발행 시각을 확인해 주세요.');
  const claims = mockDraft.generate(str(b.notes, '핵심 내용', 3000));
  if (!claims.length) throw bad('핵심 내용을 한 문장 이상 입력해 주세요.');
  return withRetry(async () => {
    const dup = await get<{ id: number }>(env, 'SELECT id FROM articles WHERE source_url=?', url);
    if (dup) throw conflict('DUPLICATE_SOURCE', `이미 등록된 원문입니다. 기사 A-${dup.id}`);
    const nowIso = nowIsoOf(nowMs), id = await nextId(env, 'articles');
    const list: Stmt[] = [
      { sql: "INSERT INTO articles(id,source_id,source_url,title,lang,topic,artist,source_published_at,generated_at,model,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,'draft',?)", params: [id, src.id, url, title, lang, topic, artist, new Date(pub).toISOString(), nowIso, mockDraft.model, nowIso] },
      ...claims.map((t, i) => ({ sql: 'INSERT INTO claims(article_id,seq,text) VALUES(?,?,?)', params: [id, i + 1, t] })),
      ...(await auditStmts(env, actor.id, [{ action: 'article.create', target: `article:${id}`, detail: { model: mockDraft.model } }], nowIso)),
    ];
    try { await runBatch(env, list); } catch (e) {
      if (/articles\.source_url/i.test(e instanceof Error ? e.message : '')) throw conflict('DUPLICATE_SOURCE', '이미 등록된 원문입니다.');
      throw e;
    }
    return { id, status: 'draft' };
  });
}

export async function articleAction(env: WorkerEnv, actor: AppUser, id: number, action: string, b: Row, nowMs: number): Promise<Row> {
  if (actor.role !== 'admin') throw forbid('이 작업을 할 권한이 없습니다.');
  const T: Record<string, [string[], string]> = { submit: [['draft'], 'in_review'], publish: [['in_review'], 'published'], hold: [['in_review'], 'held'], resume: [['held'], 'in_review'], reject: [['in_review'], 'rejected'], retract: [['published', 'corrected'], 'retracted'] };
  if (!Object.hasOwn(T, action)) throw new AppError(404, 'NOT_FOUND', '지원하지 않는 작업입니다.');
  const [from, to] = T[action], reason = ['hold', 'reject', 'retract'].includes(action) ? str(b.reason, '사유', 500) : '';
  return withRetry(async () => {
    const art = await rowOf(env, 'articles', id);
    if (!from.includes(art.status)) throw conflict('BAD_STATE', `현재 상태(${art.status})에서는 할 수 없는 작업입니다.`);
    const nowIso = nowIsoOf(nowMs), list: Stmt[] = [];
    if (action === 'publish') {
      const src = await rowOf(env, 'sources', art.source_id), c = b.checklist ?? {};
      if (!src.rights_confirmed || !src.allow_display) throw conflict('RIGHTS_UNCONFIRMED', '출처의 표시 권리를 확인해야 게시할 수 있습니다.');
      if (!(c.duplicate === true && c.source === true && c.risk === true)) throw bad('중복, 출처, 오류 위험을 모두 확인해 주세요.');
      const claims = await all(env, 'SELECT id,seq,text,version,status FROM claims WHERE article_id=? ORDER BY seq', id);
      const byId = new Map(claims.map(r => [r.id, r]));
      const statuses: [number, string][] = [];
      for (const [cid, st] of Object.entries(b.claim_status ?? {})) {
        if (!['unverified', 'announced', 'cross_checked'].includes(st as string)) throw bad('문장 상태를 확인해 주세요.');
        const n = Number(cid), cl = byId.get(n);
        if (!cl) throw bad('기사에 없는 문장입니다.');
        statuses.push([n, st as string]);
        list.push({ sql: 'UPDATE claims SET status=?,checked_at=? WHERE id=? AND article_id=?', params: [st, st === 'unverified' ? null : nowIso, n, id] });
        cl.status = st as string; cl.checked_at = st === 'unverified' ? null : nowIso;
      }
      const claimsJson = JSON.stringify(claims.map(r => ({ id: r.id, seq: r.seq, text: r.text, version: r.version, status: r.status })));
      list.push({ sql: 'UPDATE articles SET status=?,status_reason=? WHERE id=? AND status=?', params: [to, reason, id, art.status] }, changesOne);
      list.push({ sql: 'INSERT INTO article_versions(article_id,version,claims_json,reason,suggestion_id,claim_id,old_text,new_text,actor_id,created_at) VALUES(?,?,?,?,NULL,NULL,NULL,NULL,?,?)', params: [id, art.version + 1, claimsJson, 'AI 초안을 검토 후 게시', actor.id, nowIso] });
      list.push({ sql: 'UPDATE articles SET version=? WHERE id=? AND version=?', params: [art.version + 1, id, art.version] }, changesOne);
    } else {
      list.push({ sql: 'UPDATE articles SET status=?,status_reason=? WHERE id=? AND status=?', params: [to, reason, id, art.status] }, changesOne);
    }
    list.push(...(await auditStmts(env, actor.id, [{ action: `article.${action}`, target: `article:${id}`, detail: { from: art.status, to, reason } }], nowIso)));
    await runBatch(env, list);
    return { id, status: to };
  });
}

export async function revertSuggestion(env: WorkerEnv, actor: AppUser, sid: number, b: Row, nowMs: number): Promise<Row> {
  if (actor.role !== 'admin') throw forbid('이 작업을 할 권한이 없습니다.');
  const reason = str(b.reason, '사유', 1000);
  return withRetry(async () => {
    const s = await rowOf(env, 'suggestions', sid), c = await rowOf(env, 'claims', s.claim_id), art = await rowOf(env, 'articles', s.article_id);
    if (s.status !== 'approved') throw conflict('BAD_STATE', '승인된 제안만 되돌릴 수 있습니다.');
    if (s.author_id === actor.id) throw forbid('본인 제안은 되돌릴 수 없습니다.');
    if (c.version !== s.applied_version) throw conflict('STALE_BASE', '이후에 문장이 다시 수정되어 자동으로 되돌릴 수 없습니다.');
    const nowIso = nowIsoOf(nowMs), list: Stmt[] = [];
    const newVersion = art.version + 1;
    const claimsAfter = (await all(env, 'SELECT id,seq,text,version,status FROM claims WHERE article_id=? ORDER BY seq', art.id)).map(r => r.id === c.id ? { ...r, text: s.old_text, version: c.version + 1, status: s.prev_claim_status } : r);
    list.push({ sql: 'UPDATE claims SET text=?,version=version+1,status=?,checked_at=? WHERE id=? AND version=?', params: [s.old_text, s.prev_claim_status, nowIso, c.id, c.version] }, changesOne);
    list.push({ sql: 'INSERT INTO article_versions(article_id,version,claims_json,reason,suggestion_id,claim_id,old_text,new_text,actor_id,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)', params: [art.id, newVersion, JSON.stringify(claimsAfter), reason, sid, c.id, c.text, s.old_text, actor.id, nowIso] });
    list.push({ sql: 'UPDATE articles SET version=? WHERE id=? AND version=?', params: [newVersion, art.id, art.version] }, changesOne);
    const beforeRows = await approvedRows(env, s.author_id), beforeBadges = badgesFromRows(beforeRows);
    const afterBadges = badgesFromRows(beforeRows.filter(r => r.id !== sid));
    list.push({ sql: "UPDATE suggestions SET status='reverted' WHERE id=? AND status='approved'", params: [sid] }, changesOne);
    const aw = await get<{ pending_delta: number }>(env, 'SELECT pending_delta FROM point_ledger WHERE idem_key=?', `award:${sid}`);
    if (aw) {
      const done = await get(env, 'SELECT 1 FROM point_ledger WHERE idem_key=?', `confirm:${sid}`);
      list.push({ sql: "INSERT INTO point_ledger(user_id,suggestion_id,kind,pending_delta,confirmed_delta,idem_key,reason,actor_id,created_at) VALUES(?,?,'reverse',?,?,?,?,?,?)", params: [s.author_id, sid, done ? 0 : -aw.pending_delta, done ? -aw.pending_delta : 0, `reverse:${sid}`, reason, actor.id, nowIso] });
    }
    const audits: AuditEntry[] = [{ action: 'suggestion.revert', target: `suggestion:${sid}`, detail: { reason } }];
    list.push(notifyStmt(s.author_id, `제안 S-${sid}의 승인이 취소되었습니다. ${reason}`, nowIso));
    const bd = await badgeDiffStmts(env, actor.id, s.author_id, beforeBadges, afterBadges, nowIso);
    audits.push(...bd.audits); list.push(...bd.stmts);
    list.push(...(await auditStmts(env, actor.id, audits, nowIso)));
    await runBatch(env, list);
    return { id: sid, status: 'reverted' };
  });
}

// ---- Points and reports ----

export async function balanceOf(env: WorkerEnv, uid: number): Promise<{ pending: number; confirmed: number }> {
  const r = await get<{ pending: number; confirmed: number }>(env, 'SELECT coalesce(sum(pending_delta),0) pending, coalesce(sum(confirmed_delta),0) confirmed FROM point_ledger WHERE user_id=?', uid);
  return { pending: r?.pending ?? 0, confirmed: r?.confirmed ?? 0 };
}
export async function ledgerList(env: WorkerEnv): Promise<Row[]> {
  return all(env, 'SELECT id,user_id,suggestion_id,kind,pending_delta,confirmed_delta,reason,created_at FROM point_ledger ORDER BY id DESC LIMIT 200');
}
export async function adjustPoints(env: WorkerEnv, actor: AppUser, b: Row, nowMs: number): Promise<Row> {
  if (actor.role !== 'admin') throw forbid('이 작업을 할 권한이 없습니다.');
  const uid = int(b.user_id, '기여자'), amt = int(b.amount, '조정 값'), reason = str(b.reason, '사유', 500), key = str(b.request_id, '요청 번호', 80, 8);
  if (!amt || Math.abs(amt) > POLICY.monthlyCap) throw bad(`조정 값은 0을 제외하고 ${POLICY.monthlyCap}까지 입력할 수 있습니다.`);
  if (uid === actor.id) throw forbid('본인 포인트는 조정할 수 없습니다.');
  return withRetry(async () => {
    await rowOf(env, 'users', uid);
    if (await get(env, 'SELECT 1 FROM point_ledger WHERE idem_key=?', `adjust:${key}`)) throw conflict('DUPLICATE_REQUEST', '이미 처리한 요청입니다.');
    const bal = await balanceOf(env, uid);
    if (bal.confirmed + amt < 0) throw conflict('INSUFFICIENT', '확정 포인트보다 많이 차감할 수 없습니다.');
    const nowIso = nowIsoOf(nowMs);
    const audits = await auditStmts(env, actor.id, [{ action: 'points.adjust', target: `user:${uid}`, detail: { amt, reason } }], nowIso);
    try {
      await runBatch(env, [
        { sql: "INSERT INTO point_ledger(user_id,kind,pending_delta,confirmed_delta,idem_key,reason,actor_id,created_at) VALUES(?,'adjust',0,?,?,?,?,?)", params: [uid, amt, `adjust:${key}`, reason, actor.id, nowIso] },
        assertCond('(SELECT coalesce(sum(confirmed_delta),0) FROM point_ledger WHERE user_id=?) >= 0', [uid]),
        notifyStmt(uid, `포인트 ${amt > 0 ? '+' : ''}${amt}P 조정. ${reason}`, nowIso),
        ...audits,
      ]);
    } catch (e) {
      const m = e instanceof Error ? e.message : '';
      if (/point_ledger\.idem_key/i.test(m)) throw conflict('DUPLICATE_REQUEST', '이미 처리한 요청입니다.');
      throw e;
    }
    return await balanceOf(env, uid);
  });
}
export async function confirmDue(env: WorkerEnv, actor: AppUser, nowMs: number): Promise<Row> {
  if (actor.role !== 'admin') throw forbid('이 작업을 할 권한이 없습니다.');
  return withRetry(async () => {
    const due = await all(env, "SELECT p.* FROM point_ledger p WHERE p.kind='award' AND p.created_at<=? AND NOT EXISTS(SELECT 1 FROM point_ledger q WHERE q.suggestion_id=p.suggestion_id AND q.kind IN('confirm','reverse'))", new Date(nowMs - POLICY.holdDays * DAY).toISOString());
    if (!due.length) return { confirmed: 0 };
    const nowIso = nowIsoOf(nowMs), list: Stmt[] = [];
    for (const p of due) list.push({ sql: "INSERT INTO point_ledger(user_id,suggestion_id,kind,pending_delta,confirmed_delta,idem_key,reason,actor_id,created_at) VALUES(?,?,'confirm',?,?,?,'보류 기간 경과',?,?)", params: [p.user_id, p.suggestion_id, -p.pending_delta, p.pending_delta, `confirm:${p.suggestion_id}`, actor.id, nowIso] });
    list.push(...(await auditStmts(env, actor.id, [{ action: 'points.confirm', target: 'ledger', detail: { count: due.length } }], nowIso)));
    await runBatch(env, list);
    return { confirmed: due.length };
  });
}

export async function reportsList(env: WorkerEnv): Promise<Row[]> {
  return all(env, 'SELECT id,target_type,target_id,category,detail,status,resolution,created_at FROM reports ORDER BY status,id DESC LIMIT 100');
}
export async function resolveReport(env: WorkerEnv, actor: AppUser, id: number, b: Row, nowMs: number): Promise<Row> {
  if (actor.role !== 'admin') throw forbid('이 작업을 할 권한이 없습니다.');
  const r = str(b.resolution, '처리 사유', 500);
  return withRetry(async () => {
    const rep = await rowOf(env, 'reports', id);
    if (rep.status !== 'open') throw conflict('BAD_STATE', '이미 처리한 신고입니다.');
    const nowIso = nowIsoOf(nowMs);
    const audits = await auditStmts(env, actor.id, [{ action: 'report.resolve', target: `report:${id}`, detail: { resolution: r } }], nowIso);
    await runBatch(env, [{ sql: "UPDATE reports SET status='resolved',resolution=? WHERE id=? AND status='open'", params: [r, id] }, changesOne, ...audits]);
    return { ok: true };
  });
}

export async function suspendUser(env: WorkerEnv, actor: AppUser, id: number, b: Row, nowMs: number): Promise<Row> {
  if (actor.role !== 'admin') throw forbid('이 작업을 할 권한이 없습니다.');
  const reason = str(b.reason, '사유', 500);
  if (id === actor.id) throw bad('본인 계정은 정지할 수 없습니다.');
  return withRetry(async () => {
    await rowOf(env, 'users', id);
    const nowIso = nowIsoOf(nowMs);
    const audits = await auditStmts(env, actor.id, [{ action: 'user.suspend', target: `user:${id}`, detail: { reason } }], nowIso);
    await runBatch(env, [{ sql: "UPDATE users SET status='suspended' WHERE id=?", params: [id] }, ...audits]);
    return { ok: true };
  });
}

// ---- Admin read models ----

export async function adminSources(env: WorkerEnv): Promise<Row[]> {
  return all(env, 'SELECT s.*,(SELECT count(*) FROM articles a WHERE a.source_id=s.id) articles FROM sources s ORDER BY s.id DESC');
}
export async function adminUsers(env: WorkerEnv): Promise<Row[]> {
  return all(env, `SELECT u.id,u.handle,u.role,u.status,u.cohort,u.created_at,
    (SELECT count(*) FROM suggestions s WHERE s.author_id=u.id) suggestions,
    (SELECT count(*) FROM suggestions s WHERE s.author_id=u.id AND s.status='approved') approved FROM users u ORDER BY u.id`);
}
export async function adminSuggestions(env: WorkerEnv): Promise<Row[]> {
  return all(env, `SELECT s.id,s.article_id,s.claim_id,s.type,s.severity,s.old_text,s.proposed_text,s.status,s.created_at,s.decided_at,s.decision_reason,a.title
    FROM suggestions s JOIN articles a ON a.id=s.article_id WHERE s.status IN('approved','reverted') ORDER BY s.id DESC LIMIT 100`);
}
export function adminSettings(): Row {
  return { policy: POLICY, badges: BADGES, types: TYPES };
}
export async function listInquiries(env: WorkerEnv, q: Row = {}): Promise<Row[]> {
  const w: string[] = [], p: unknown[] = [];
  if (q.status !== undefined && q.status !== '') {
    if (!INQUIRY_STATUSES.includes(q.status as any)) throw bad('문의 상태를 확인해 주세요.');
    w.push('status=?'); p.push(q.status);
  }
  if (q.product !== undefined && q.product !== '') {
    if (!PARTNER_PRODUCTS.includes(q.product as any)) throw bad('관심 상품을 확인해 주세요.');
    w.push('product=?'); p.push(q.product);
  }
  if (q.lang !== undefined && q.lang !== '') {
    if (!PARTNER_LANGS.includes(q.lang as any)) throw bad('언어를 확인해 주세요.');
    w.push('lang=?'); p.push(q.lang);
  }
  if (q.q !== undefined && q.q !== '') {
    const term = str(q.q, '검색어', 100).replace(/[\\%_]/g, '\\$&');
    w.push("(company LIKE ? ESCAPE '\\' OR name LIKE ? ESCAPE '\\' OR message LIKE ? ESCAPE '\\')");
    const like = `%${term}%`; p.push(like, like, like);
  }
  const where = w.length ? `WHERE ${w.join(' AND ')}` : '';
  return all(env, `SELECT id,company,name,email,lang,product,message,status,created_at FROM partner_inquiries ${where} ORDER BY id DESC LIMIT 100`, ...p);
}
export async function getInquiry(env: WorkerEnv, id: number): Promise<Row> {
  const target = idOf(id);
  const r = await get(env, 'SELECT id,company,name,email,lang,product,message,status,created_at FROM partner_inquiries WHERE id=?', target);
  if (!r) throw new AppError(404, 'NOT_FOUND', '문의를 찾을 수 없습니다.');
  return r;
}
export async function updateInquiryStatus(env: WorkerEnv, actor: AppUser, id: number, b: Row, nowMs: number): Promise<Row> {
  if (actor.role !== 'admin') throw forbid('이 작업을 할 권한이 없습니다.');
  const target = idOf(id);
  if (typeof b.status !== 'string' || !INQUIRY_STATUSES.includes(b.status as any)) throw bad('문의 상태를 확인해 주세요.');
  const note = b.note === undefined || b.note === '' ? '' : plainText(b.note, '처리 메모', 1000, { multiline: true });
  return withRetry(async () => {
    const current = await rowOf(env, 'partner_inquiries', target);
    /* 바뀐 것이 없으면 지울 수 없는 감사 로그에 빈 줄을 남기지 않는다 */
    if (current.status === b.status && !note) throw bad('상태가 그대로입니다. 바꿀 상태를 고르거나 처리 메모를 적어 주세요.');
    const nowIso = nowIsoOf(nowMs);
    const audits = await auditStmts(env, actor.id, [{ action: 'partner.inquiry.status', target: `inquiry:${target}`, detail: { from: current.status, to: b.status, ...(note ? { note } : {}) } }], nowIso);
    await runBatch(env, [
      { sql: 'UPDATE partner_inquiries SET status=? WHERE id=? AND status=?', params: [b.status, target, current.status] },
      changesOne,
      ...audits,
    ]);
    return { id: target, status: b.status };
  });
}
export async function auditData(env: WorkerEnv): Promise<Row> {
  let prev = 'genesis', n = 0, check: Row = { ok: true, count: 0 };
  for (const r of await all(env, 'SELECT * FROM audit_log ORDER BY id')) {
    const expected = await sha256Hex(JSON.stringify([prev, r.actor_id, r.action, r.target, r.detail, r.created_at]));
    if (r.prev_hash !== prev || r.hash !== expected) { check = { ok: false, count: n, broken_at: r.id }; break; }
    prev = r.hash; n++;
  }
  if (check.ok) check = { ok: true, count: n };
  const rows = await all(env, 'SELECT l.id,u.handle actor,l.action,l.target,l.detail,l.hash,l.created_at FROM audit_log l LEFT JOIN users u ON u.id=l.actor_id ORDER BY l.id DESC LIMIT 200');
  return { check, rows };
}

export async function metrics(env: WorkerEnv): Promise<Row> {
  const rate = (a: number, b: number) => b ? Math.round(a / b * 1000) / 1000 : null;
  const out: Row = {};
  for (const c of ['points', 'control']) {
    const n = async (sql: string) => Number((await get<{ n: number }>(env, sql, c))!.n);
    const S = "suggestions s JOIN users u ON u.id=s.author_id WHERE u.role='contributor' AND u.cohort=?", V = "events e JOIN users u ON u.id=e.user_id WHERE u.role='contributor' AND e.cohort=?";
    const viewers = await n(`SELECT count(DISTINCT user_id) n FROM ${V}`);
    const total = await n(`SELECT count(*) n FROM ${S}`);
    const ok = await n(`SELECT count(*) n FROM ${S} AND s.status='approved'`);
    const h = (await all<{ c: string; d: string }>(env, `SELECT s.created_at c,s.decided_at d FROM ${S} AND s.status='approved'`, c)).map(r => (Date.parse(r.d) - Date.parse(r.c)) / 3600_000).sort((x, y) => x - y);
    const m = h.length >> 1;
    out[c] = {
      viewers, suggestions: total,
      submit_rate: rate(await n(`SELECT count(DISTINCT s.author_id) n FROM ${S} AND EXISTS(SELECT 1 FROM events e WHERE e.user_id=s.author_id)`), viewers),
      evidence_rate: rate(await n(`SELECT count(*) n FROM ${S} AND EXISTS(SELECT 1 FROM evidence e WHERE e.suggestion_id=s.id)`), total),
      approval_rate: rate(ok, await n(`SELECT count(*) n FROM ${S} AND s.status IN('approved','rejected','appealed','rejected_final','reverted')`)),
      revisit_rate: rate(await n(`SELECT count(*) n FROM (SELECT e.user_id FROM ${V} GROUP BY e.user_id HAVING count(DISTINCT e.kst_day)>1)`), viewers),
      median_fix_hours: h.length ? Math.round((h.length % 2 ? h[m] : (h[m - 1] + h[m]) / 2) * 100) / 100 : null,
      recurrence_rate: rate(await n(`SELECT count(*) n FROM ${S} AND s.status='approved' AND s.recurrence=1`), ok),
    };
  }
  return out;
}

export async function dashboard(env: WorkerEnv, actor: AppUser, nowMs: number): Promise<Row> {
  if (actor.role !== 'admin') throw forbid('이 작업을 할 권한이 없습니다.');
  const q = await queueList(env, actor, nowMs);
  const nowIso = nowIsoOf(nowMs), kstDay = new Date(nowMs + 9 * 3600_000).toISOString().slice(0, 10), start = new Date(Date.parse(kstDay + 'T00:00:00Z') - 9 * 3600_000).toISOString();
  const n = async (sql: string, ...p: unknown[]) => Number((await get<{ n: number }>(env, sql, ...p))!.n);
  const articles = Object.fromEntries((await all<{ status: string; n: number }>(env, 'SELECT status,count(*) n FROM articles GROUP BY status')).map(r => [r.status, r.n]));
  return {
    waiting: q.length, critical: q.filter(s => s.severity === 'critical').length, oldest: q.map(s => s.created_at).sort()[0] ?? null, appeals: q.filter(s => s.status === 'appealed').length,
    high_reports: await n("SELECT count(*) n FROM reports WHERE status='open' AND category IN('privacy','defamation')"),
    published_today: await n("SELECT count(*) n FROM audit_log WHERE action='article.publish' AND created_at>=?", start),
    approved_today: await n("SELECT count(*) n FROM audit_log WHERE action IN('review.approve','review.overturn') AND created_at>=?", start),
    rights_unconfirmed: await n('SELECT count(*) n FROM sources WHERE rights_confirmed=0'),
    articles, top: q.slice(0, 6), metrics: await metrics(env),
  };
}

export interface InquiryCreated { id: number; company: string; lang: string; product: string }
/** 문의 접수. `onCreated`는 D1 저장이 끝난 뒤 한 번 불리며(알림용), 그 안의 오류는 접수 결과에 영향을 주지 않는다. */
export async function createInquiry(env: WorkerEnv, b: Row, nowMs: number, onCreated?: (created: InquiryCreated) => void): Promise<Row> {
  const company = plainText(b.company, '회사명', 120), name = plainText(b.name, '이름', 80), email = normalizeEmail(b.email);
  if (b.lang !== undefined && b.lang !== null && typeof b.lang !== 'string') throw bad('언어를 확인해 주세요.');
  const lang = PARTNER_LANGS.includes(b.lang as any) ? b.lang as string : 'ko';
  if (typeof b.product !== 'string' || !PARTNER_PRODUCTS.includes(b.product as any)) throw bad('관심 상품을 선택해 주세요.');
  const message = plainText(b.message, '문의 내용', 2000, { multiline: true });
  return withRetry(async () => {
    const nowIso = nowIsoOf(nowMs), id = await nextId(env, 'partner_inquiries');
    const audits = await auditStmts(env, 0, [{ action: 'partner.inquiry', target: `inquiry:${id}`, detail: { company, lang, product: b.product } }], nowIso);
    await runBatch(env, [
      { sql: 'INSERT INTO partner_inquiries(id,company,name,email,lang,product,message,created_at) VALUES(?,?,?,?,?,?,?,?)', params: [id, company, name, email, lang, b.product, message, nowIso] },
      ...audits,
    ]);
    if (onCreated) { try { onCreated({ id, company, lang, product: b.product }); } catch (e) { console.warn('inquiry onCreated failed', e instanceof Error ? e.message : 'unknown'); } }
    return { id };
  });
}

export { nowIsoOf, nextId, rowOf };
