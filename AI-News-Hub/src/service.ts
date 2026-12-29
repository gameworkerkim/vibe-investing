import { createHash, randomBytes } from 'node:crypto';
import { Db, type Row } from './db.ts';
import { burnPasswordCheck, hashPassword, verifyPassword } from './auth.ts';
import { mockDraft, type DraftGenerator } from './draft.ts';
import { AppError, type User, TYPES, POLICY, BADGES, INQUIRY_STATUSES, PARTNER_LANGS, PARTNER_PRODUCTS, bad, conflict, forbid, idOf, normalizeEmail, plainText, str, link, int } from './rules.ts';
export { AppError, type User, TYPES, POLICY, BADGES };

const DAY = 86400_000;
const sha = (s: string) => createHash('sha256').update(s).digest('hex');

export class Service {
  db: Db; clock: () => number; draft: DraftGenerator; attempts: Map<string, { n: number; until: number }>;
  constructor(db: Db, clock: () => number = Date.now, draft = mockDraft) { this.db = db; this.clock = clock; this.draft = draft; this.attempts = new Map(); }
  now() { return new Date(this.clock()).toISOString(); }
  day(iso = this.now()) { return new Date(Date.parse(iso) + 9 * 3600_000).toISOString().slice(0, 10); }

  // ---- 공통 ----
  audit(actor: number, action: string, target: string, detail: unknown = {}) {
    const prev = this.db.get('SELECT hash FROM audit_log ORDER BY id DESC LIMIT 1')?.hash ?? 'genesis';
    const at = this.now(), d = JSON.stringify(detail);
    this.db.run('INSERT INTO audit_log(actor_id,action,target,detail,prev_hash,hash,created_at) VALUES(?,?,?,?,?,?,?)', actor, action, target, d, prev, sha(JSON.stringify([prev, actor, action, target, d, at])), at);
  }
  verifyAudit() {
    let prev = 'genesis', n = 0;
    for (const r of this.db.all('SELECT * FROM audit_log ORDER BY id')) {
      if (r.prev_hash !== prev || r.hash !== sha(JSON.stringify([prev, r.actor_id, r.action, r.target, r.detail, r.created_at]))) return { ok: false, count: n, broken_at: r.id };
      prev = r.hash; n++;
    }
    return { ok: true, count: n };
  }
  notify(user: number, message: string) { this.db.run('INSERT INTO notifications(user_id,message,created_at) VALUES(?,?,?)', user, message, this.now()); }
  need(actor: User | null, ...roles: string[]): User {
    if (!actor) throw new AppError(401, 'LOGIN_REQUIRED', '로그인이 필요합니다.');
    if (actor.status !== 'active') throw new AppError(403, 'SUSPENDED', '이용이 정지된 계정입니다.');
    if (roles.length && !roles.includes(actor.role)) throw forbid('이 작업을 할 권한이 없습니다.');
    return actor;
  }
  row(table: 'articles' | 'suggestions' | 'claims' | 'sources' | 'users' | 'reports' | 'partner_inquiries', id: number): Row {
    const r = this.db.get(`SELECT * FROM ${table} WHERE id=?`, id);
    if (!r) throw new AppError(404, 'NOT_FOUND', '대상을 찾을 수 없습니다.');
    return r;
  }

  // ---- 계정 ----
  addUser(handle: string, role: User['role'], cohort: 'points' | 'control' = 'points'): User {
    const id = this.db.run('INSERT INTO users(handle,role,cohort,created_at) VALUES(?,?,?,?)', handle, role, cohort, this.now());
    return this.row('users', id) as User;
  }
  issueSession(u: Row) {
    const token = randomBytes(32).toString('base64url');
    this.db.run('INSERT INTO sessions VALUES(?,?,?)', sha(token), u.id, new Date(this.clock() + DAY / 2).toISOString());
    return { token, user: { id: u.id, handle: u.handle, role: u.role, email: u.email ?? null } };
  }
  login(handle: unknown) {
    const u = this.db.get('SELECT * FROM users WHERE handle=?', str(handle, '계정', 40));
    if (!u) throw new AppError(401, 'LOGIN_FAILED', '계정을 확인해 주세요.');
    return this.issueSession(u);
  }
  setLocalCredential(handle: string, role: User['role'], email: string, password: string) {
    const h = str(handle, '활동명', 40), e = str(email, '이메일', 200).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw bad('이메일 형식을 확인해 주세요.');
    if (!['contributor', 'reviewer', 'admin'].includes(role)) throw bad('역할을 확인해 주세요.');
    let hash: string;
    try { hash = hashPassword(password); } catch { throw bad('비밀번호는 8~200자여야 합니다.'); }
    return this.db.tx(() => {
      const byHandle = this.db.get('SELECT * FROM users WHERE handle=?', h), byEmail = this.db.get('SELECT * FROM users WHERE email=?', e);
      if (byHandle && byEmail && byHandle.id !== byEmail.id) throw conflict('EMAIL_TAKEN', '이미 다른 계정이 사용하는 이메일입니다.');
      const u = byHandle ?? byEmail;
      let id: number;
      if (u) { id = u.id; this.db.run('UPDATE users SET email=?,role=? WHERE id=?', e, role, id); }
      else id = this.db.run('INSERT INTO users(handle,role,cohort,email,created_at) VALUES(?,?,?,?,?)', h, role, 'points', e, this.now());
      this.db.run('INSERT INTO local_credentials(user_id,email,password_hash,created_at) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET email=excluded.email,password_hash=excluded.password_hash', id, e, hash, this.now());
      this.audit(id, 'auth.credential.set', `user:${id}`, { role });
      return { id, handle: u?.handle ?? h, role, email: e };
    });
  }
  loginWithPassword(emailRaw: unknown, passwordRaw: unknown) {
    const email = typeof emailRaw === 'string' ? emailRaw.trim().toLowerCase().slice(0, 200) : '';
    const password = typeof passwordRaw === 'string' ? passwordRaw.slice(0, 200) : '';
    const key = email || '(blank)', now = this.clock(), rec = this.attempts.get(key), count = rec && rec.until > now ? rec.n : 0;
    if (count >= 5) throw new AppError(429, 'TOO_MANY_ATTEMPTS', '로그인 시도가 많습니다. 잠시 후 다시 시도해 주세요.');
    const fail = () => { this.attempts.set(key, { n: count + 1, until: now + 10 * 60_000 }); throw new AppError(401, 'LOGIN_FAILED', '이메일 또는 비밀번호를 확인해 주세요.'); };
    const cred = email ? this.db.get('SELECT user_id,password_hash FROM local_credentials WHERE email=?', email) : undefined;
    if (!cred) { burnPasswordCheck(password); return fail(); }
    if (!verifyPassword(password, cred.password_hash)) return fail();
    const u = this.row('users', cred.user_id);
    if (u.status !== 'active') throw new AppError(403, 'SUSPENDED', '이용이 정지된 계정입니다.');
    this.attempts.delete(key);
    this.audit(u.id, 'auth.login', `user:${u.id}`, { method: 'password' });
    return this.issueSession(u);
  }
  logout(actor: User | null) {
    const a = this.need(actor);
    this.db.run('DELETE FROM sessions WHERE user_id=?', a.id);
    this.audit(a.id, 'auth.logout', `user:${a.id}`);
    return { ok: true };
  }
  auth(token: string | null): User | null {
    if (!token) return null;
    const u = this.db.get('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?', sha(token), this.now());
    if (!u) throw new AppError(401, 'SESSION_EXPIRED', '다시 로그인해 주세요.');
    return u as User;
  }
  suspend(actor: User | null, id: number, b: Row) {
    const a = this.need(actor, 'admin'), reason = str(b.reason, '사유', 500);
    if (id === a.id) throw bad('본인 계정은 정지할 수 없습니다.');
    return this.db.tx(() => { this.row('users', id); this.db.run("UPDATE users SET status='suspended' WHERE id=?", id); this.db.run('DELETE FROM sessions WHERE user_id=?', id); this.audit(a.id, 'user.suspend', `user:${id}`, { reason }); return { ok: true }; });
  }

  // ---- 출처와 기사 ----
  addSource(actor: User | null, b: Row) {
    const a = this.need(actor, 'admin'), name = str(b.name, '출처 이름', 100), { url } = link(b.home_url);
    const f = (k: string) => b[k] === true ? 1 : 0;
    if (!f('rights_confirmed') && (f('allow_search') || f('allow_display') || f('allow_training'))) throw bad('이용 권리를 확인한 뒤 허용 범위를 선택해 주세요.');
    return this.db.tx(() => {
      const id = this.db.run('INSERT INTO sources(name,home_url,rights_confirmed,allow_search,allow_display,allow_training,related_party,created_at) VALUES(?,?,?,?,?,?,?,?)', name, url, f('rights_confirmed'), f('allow_search'), f('allow_display'), f('allow_training'), f('related_party'), this.now());
      this.audit(a.id, 'source.create', `source:${id}`, { name }); return { id };
    });
  }
  addArticle(actor: User | null, b: Row) {
    const a = this.need(actor, 'admin'), src = this.row('sources', int(b.source_id, '출처')), { url } = link(b.source_url);
    const title = str(b.title, '제목', 200), lang = str(b.lang, '언어', 10), topic = str(b.topic, '주제', 40);
    const artist = b.artist ? str(b.artist, '아티스트', 80) : '', pub = Date.parse(str(b.source_published_at, '원문 발행 시각', 40));
    if (Number.isNaN(pub)) throw bad('원문 발행 시각을 확인해 주세요.');
    const claims = this.draft.generate(str(b.notes, '핵심 내용', 3000));
    if (!claims.length) throw bad('핵심 내용을 한 문장 이상 입력해 주세요.');
    return this.db.tx(() => {
      const dup = this.db.get('SELECT id FROM articles WHERE source_url=?', url);
      if (dup) throw conflict('DUPLICATE_SOURCE', `이미 등록된 원문입니다. 기사 A-${dup.id}`);
      const id = this.db.run("INSERT INTO articles(source_id,source_url,title,lang,topic,artist,source_published_at,generated_at,model,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,'draft',?)", src.id, url, title, lang, topic, artist, new Date(pub).toISOString(), this.now(), this.draft.model, this.now());
      claims.forEach((t, i) => this.db.run('INSERT INTO claims(article_id,seq,text) VALUES(?,?,?)', id, i + 1, t));
      this.audit(a.id, 'article.create', `article:${id}`, { model: this.draft.model }); return { id, status: 'draft' };
    });
  }
  snapshot(articleId: number, actor: number, reason: string, x: Row = {}): number {
    const v = this.row('articles', articleId).version + 1;
    const cs = this.db.all('SELECT id,seq,text,version,status FROM claims WHERE article_id=? ORDER BY seq', articleId);
    this.db.run('INSERT INTO article_versions(article_id,version,claims_json,reason,suggestion_id,claim_id,old_text,new_text,actor_id,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)', articleId, v, JSON.stringify(cs), reason, x.suggestion_id ?? null, x.claim_id ?? null, x.old_text ?? null, x.new_text ?? null, actor, this.now());
    this.db.run('UPDATE articles SET version=? WHERE id=?', v, articleId);
    return v;
  }
  articleAction(actor: User | null, id: number, action: string, b: Row) {
    const a = this.need(actor, 'admin');
    const T: Record<string, [string[], string]> = { submit: [['draft'], 'in_review'], publish: [['in_review'], 'published'], hold: [['in_review'], 'held'], resume: [['held'], 'in_review'], reject: [['in_review'], 'rejected'], retract: [['published', 'corrected'], 'retracted'] };
    if (!Object.hasOwn(T, action)) throw new AppError(404, 'NOT_FOUND', '지원하지 않는 작업입니다.');
    const [from, to] = T[action], reason = ['hold', 'reject', 'retract'].includes(action) ? str(b.reason, '사유', 500) : '';
    return this.db.tx(() => {
      const art = this.row('articles', id);
      if (!from.includes(art.status)) throw conflict('BAD_STATE', `현재 상태(${art.status})에서는 할 수 없는 작업입니다.`);
      if (action === 'publish') {
        const src = this.row('sources', art.source_id), c = b.checklist ?? {};
        if (!src.rights_confirmed || !src.allow_display) throw conflict('RIGHTS_UNCONFIRMED', '출처의 표시 권리를 확인해야 게시할 수 있습니다.');
        if (!(c.duplicate === true && c.source === true && c.risk === true)) throw bad('중복, 출처, 오류 위험을 모두 확인해 주세요.');
        for (const [cid, st] of Object.entries(b.claim_status ?? {})) {
          if (!['unverified', 'announced', 'cross_checked'].includes(st as string)) throw bad('문장 상태를 확인해 주세요.');
          if (!this.db.get('SELECT 1 FROM claims WHERE id=? AND article_id=?', Number(cid), id)) throw bad('기사에 없는 문장입니다.');
          this.db.run('UPDATE claims SET status=?,checked_at=? WHERE id=?', st as string, st === 'unverified' ? null : this.now(), Number(cid));
        }
      }
      this.db.run('UPDATE articles SET status=?,status_reason=? WHERE id=?', to, reason, id);
      if (action === 'publish') this.snapshot(id, a.id, 'AI 초안을 검토 후 게시');
      this.audit(a.id, `article.${action}`, `article:${id}`, { from: art.status, to, reason });
      return { id, status: to };
    });
  }
  listArticles(q: Row, actor: User | null = null) {
    const admin = q.scope === 'all'; if (admin) this.need(actor, 'admin');
    const w = [admin ? '1=1' : "a.status IN('published','corrected')"], p: string[] = [];
    for (const k of ['lang', 'topic', 'artist']) if (q[k]) { w.push(`a.${k}=?`); p.push(String(q[k])); }
    return this.db.all(`SELECT a.id,a.title,a.lang,a.topic,a.artist,a.status,a.version,a.generated_at,s.name source FROM articles a JOIN sources s ON s.id=a.source_id WHERE ${w.join(' AND ')} ORDER BY a.id DESC LIMIT 100`, ...p);
  }
  article(actor: User | null, id: number) {
    const a = this.row('articles', id);
    if (!['published', 'corrected'].includes(a.status) && actor?.role !== 'admin') throw new AppError(404, 'NOT_FOUND', '대상을 찾을 수 없습니다.');
    if (actor && actor.status === 'active') this.db.run("INSERT OR IGNORE INTO events(kind,user_id,article_id,cohort,kst_day,created_at) VALUES('view',?,?,?,?,?)", actor.id, id, actor.cohort, this.day(), this.now());
    const s = this.row('sources', a.source_id);
    return { id: a.id, title: a.title, lang: a.lang, topic: a.topic, artist: a.artist, status: a.status, version: a.version,
      source: { name: s.name, url: a.source_url, published_at: a.source_published_at, related_party: !!s.related_party, rights: { search: !!s.allow_search, display: !!s.allow_display, training: !!s.allow_training } },
      ai: { model: a.model, generated_at: a.generated_at, notice: 'AI가 요약한 글입니다. 문장마다 확인 상태가 다릅니다.' },
      claims: this.db.all('SELECT id,seq,text,version,status,checked_at FROM claims WHERE article_id=? ORDER BY seq', id),
      history: this.db.all('SELECT version,reason,suggestion_id,claim_id,old_text,new_text,created_at FROM article_versions WHERE article_id=? ORDER BY version DESC', id) };
  }
  publicClaims() {
    return this.db.all(`SELECT c.*,a.lang,a.source_url,s.name sname,s.allow_training FROM claims c JOIN articles a ON a.id=c.article_id JOIN sources s ON s.id=a.source_id
      WHERE a.status IN('published','corrected') AND c.status<>'unverified' AND s.rights_confirmed=1 AND s.allow_search=1 ORDER BY c.id LIMIT 500`).map(c => {
      const h = this.db.all('SELECT version article_version,old_text,new_text,suggestion_id,created_at FROM article_versions WHERE claim_id=? ORDER BY version', c.id);
      const ev = this.db.all("SELECT e.url,e.grade FROM evidence e JOIN suggestions s ON s.id=e.suggestion_id WHERE s.claim_id=? AND s.status='approved' AND e.grade<>'C'", c.id);
      return { claim_id: c.id, value: c.text, status: c.status, version: c.version, supersedes: h.at(-1)?.old_text ?? null, language: c.lang, checked_at: c.checked_at,
        sources: [{ name: c.sname, url: c.source_url }, ...ev], correction_history: h, license: { search: true, training: !!c.allow_training } };
    });
  }

  // ---- 제안 ----
  putEvidence(sid: number, list: unknown, min: number) {
    if (!Array.isArray(list) || list.length < min) throw bad('근거 링크를 한 개 이상 입력해 주세요.');
    if (list.length > 5) throw bad('근거는 한 번에 5개까지 입력할 수 있습니다.');
    for (const e of list) {
      if (!e || typeof e !== 'object' || !['A', 'B', 'C'].includes(e.grade)) throw bad('근거 종류를 선택해 주세요.');
      const { url, host } = link(e.url);
      if (this.db.get('SELECT 1 FROM evidence WHERE suggestion_id=? AND url=?', sid, url)) throw conflict('DUPLICATE_EVIDENCE', '이미 등록한 근거입니다.');
      this.db.run('INSERT INTO evidence(suggestion_id,url,host,grade,note,created_at) VALUES(?,?,?,?,?,?)', sid, url, host, e.grade, e.note ? str(e.note, '근거 설명', 300) : '', this.now());
    }
  }
  suggest(actor: User | null, articleId: number, b: Row) {
    const a = this.need(actor);
    if (typeof b.type !== 'string' || !Object.hasOwn(TYPES, b.type)) throw bad('오류 유형을 선택해 주세요.');
    if (b.policy_ack !== true) throw bad('사생활, 건강, 확인되지 않은 소문이 없는지 확인해 주세요.');
    const text = str(b.proposed_text, '수정 문장', 1000), why = str(b.rationale, '제안 이유', 1000), ai = b.seen_in_ai ? str(b.seen_in_ai, 'AI 이름', 40) : '';
    const norm = text.toLowerCase().replace(/[\s.,!?'"“”‘’]/g, '');
    return this.db.tx(() => {
      const art = this.row('articles', articleId), c = this.row('claims', int(b.claim_id, '문장'));
      if (c.article_id !== articleId || !['published', 'corrected'].includes(art.status)) throw new AppError(404, 'NOT_FOUND', '제안할 수 있는 문장이 아닙니다.');
      if (b.base_version !== c.version) throw conflict('STALE_BASE', '문장이 바뀌었습니다. 새 문장을 확인한 뒤 다시 제안해 주세요.');
      if (text === c.text) throw bad('현재 문장과 같습니다.');
      const dup = this.db.get("SELECT id FROM suggestions WHERE claim_id=? AND norm_text=? AND status IN('submitted','in_review','held','appealed')", c.id, norm);
      if (dup) throw conflict('DUPLICATE_SUGGESTION', `같은 수정안을 이미 검토하고 있습니다. 제안 S-${dup.id}`);
      if (this.db.get('SELECT count(*) n FROM suggestions WHERE author_id=? AND kst_day=?', a.id, this.day())!.n >= POLICY.dailySuggestions) throw new AppError(429, 'DAILY_LIMIT', `하루 ${POLICY.dailySuggestions}건까지 제안할 수 있습니다.`);
      const sev = TYPES[b.type].severity;
      const id = this.db.run("INSERT INTO suggestions(article_id,claim_id,base_version,author_id,type,severity,old_text,proposed_text,norm_text,rationale,seen_in_ai,status,kst_day,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,'submitted',?,?)", articleId, c.id, c.version, a.id, b.type, sev, c.text, text, norm, why, ai, this.day(), this.now());
      this.putEvidence(id, b.evidence ?? [], b.type === 'typo' ? 0 : 1);
      this.audit(a.id, 'suggestion.submit', `suggestion:${id}`, { type: b.type, severity: sev });
      return { id, status: 'submitted', severity: sev };
    });
  }
  addEvidence(actor: User | null, sid: number, b: Row) {
    const a = this.need(actor);
    return this.db.tx(() => {
      const s = this.row('suggestions', sid);
      if (s.author_id !== a.id) throw forbid('본인 제안에만 근거를 더할 수 있습니다.');
      if (s.status !== 'held') throw conflict('BAD_STATE', '보류된 제안에만 근거를 더할 수 있습니다.');
      this.putEvidence(sid, b.evidence, 1); this.audit(a.id, 'suggestion.evidence', `suggestion:${sid}`); return { ok: true };
    });
  }
  appeal(actor: User | null, sid: number, b: Row) {
    const a = this.need(actor), reason = str(b.reason, '이의 제기 이유', 1000);
    return this.db.tx(() => {
      const s = this.row('suggestions', sid);
      if (s.author_id !== a.id) throw forbid('본인 제안에만 이의를 제기할 수 있습니다.');
      if (s.status !== 'rejected') throw conflict('BAD_STATE', '반려된 제안에 한 번만 이의를 제기할 수 있습니다.');
      if (this.clock() - Date.parse(s.decided_at) > POLICY.appealDays * DAY) throw conflict('APPEAL_EXPIRED', `결정 후 ${POLICY.appealDays}일 안에만 이의를 제기할 수 있습니다.`);
      const same = this.db.get("SELECT id FROM suggestions WHERE claim_id=? AND norm_text=? AND id<>? AND status IN('submitted','in_review','held','appealed')", s.claim_id, s.norm_text, sid);
      if (same) throw conflict('DUPLICATE_SUGGESTION', `같은 수정안을 이미 검토하고 있습니다. 제안 S-${same.id}`);
      this.putEvidence(sid, b.evidence ?? [], s.type === 'typo' ? 0 : 1);
      this.db.run('INSERT INTO appeals(suggestion_id,reason,original_decider,created_at) VALUES(?,?,?,?)', sid, reason, s.decided_by, this.now());
      this.db.run("UPDATE suggestions SET status='appealed' WHERE id=?", sid);
      this.audit(a.id, 'suggestion.appeal', `suggestion:${sid}`, { reason }); return { id: sid, status: 'appealed' };
    });
  }
  badges(uid: number) {
    const r = this.db.get("SELECT count(*) n, coalesce(sum(a.topic<>'K-POP'),0) culture, count(DISTINCT a.lang) langs FROM suggestions s JOIN articles a ON a.id=s.article_id WHERE s.author_id=? AND s.status='approved' AND s.type<>'typo'", uid)!;
    const have: Row = { first: r.n, checker: r.n, culture: r.culture, multilingual: r.langs };
    return BADGES.map(b => ({ ...b, progress: Math.min(have[b.key], b.goal), earned: have[b.key] >= b.goal }));
  }
  badgeDiff(actorId: number, uid: number, before: { key: string; earned: boolean }[]) {
    for (const [i, b] of this.badges(uid).entries()) if (b.earned !== before[i].earned) {
      this.audit(actorId, b.earned ? 'badge.earned' : 'badge.removed', `user:${uid}`, { badge: b.key });
      this.notify(uid, b.earned ? `배지 획득: ${b.label}` : `승인 취소로 배지 '${b.label}'의 조건이 풀렸습니다.`);
    }
  }
  me(actor: User | null) {
    const a = this.need(actor);
    return { handle: a.handle, role: a.role, email: a.email ?? null, points: this.balance(a.id), badges: this.badges(a.id),
      suggestions: this.db.all('SELECT id,article_id,type,old_text,proposed_text,status,decision_reason,created_at,decided_at FROM suggestions WHERE author_id=? ORDER BY id DESC LIMIT 50', a.id),
      ledger: this.db.all('SELECT suggestion_id,kind,pending_delta,confirmed_delta,reason,created_at FROM point_ledger WHERE user_id=? ORDER BY id DESC LIMIT 50', a.id),
      notifications: this.db.all('SELECT message,created_at FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 20', a.id) };
  }

  // ---- 검토 ----
  flags(s: Row): string[] {
    const t = Date.parse(s.created_at), f: string[] = [];
    const n = this.db.get('SELECT count(DISTINCT author_id) n FROM suggestions WHERE claim_id=? AND created_at BETWEEN ? AND ?', s.claim_id, new Date(t - 3600_000).toISOString(), new Date(t + 3600_000).toISOString())!.n;
    if (n >= POLICY.burstUsers) f.push('동시 제출');
    if (this.db.get("SELECT count(*) n FROM suggestions WHERE author_id=? AND status IN('rejected','rejected_final') AND decided_at>?", s.author_id, new Date(this.clock() - 7 * DAY).toISOString())!.n >= 3) f.push('반복 반려');
    return f;
  }
  queue(actor: User | null) {
    this.need(actor, 'reviewer', 'admin');
    return this.db.all(`SELECT s.id,s.article_id,s.claim_id,s.author_id,s.type,s.severity,s.old_text,s.status,s.reviewer_id,s.created_at,a.title,a.lang,src.name source_name,
      (SELECT group_concat(grade,'') FROM evidence e WHERE e.suggestion_id=s.id) grades FROM suggestions s JOIN articles a ON a.id=s.article_id JOIN sources src ON src.id=a.source_id
      WHERE s.status IN('submitted','in_review','held','appealed') ORDER BY CASE s.severity WHEN 'critical' THEN 0 WHEN 'major' THEN 1 ELSE 2 END, s.created_at LIMIT 200`)
      .map(({ author_id, ...s }): Row => ({ ...s, type_label: TYPES[s.type].label, flags: this.flags({ ...s, author_id }) }));
  }
  reviewDetail(actor: User | null, id: number) {
    this.need(actor, 'reviewer', 'admin');
    const s = this.row('suggestions', id), a = this.row('articles', s.article_id), c = this.row('claims', s.claim_id);
    return { id: s.id, status: s.status, type: s.type, type_label: TYPES[s.type].label, severity: s.severity, old_text: s.old_text, proposed_text: s.proposed_text, rationale: s.rationale, seen_in_ai: s.seen_in_ai,
      contributor: `C-${s.author_id}`, own: s.author_id === actor!.id, stale: c.version !== s.base_version, base_version: s.base_version, created_at: s.created_at,
      article: { id: a.id, title: a.title, source_url: a.source_url }, evidence: this.db.all('SELECT url,host,grade,note FROM evidence WHERE suggestion_id=?', id),
      flags: this.flags(s), appeal: this.db.get('SELECT reason,created_at FROM appeals WHERE suggestion_id=?', id) ?? null, decision_reason: s.decision_reason };
  }
  checkEvidence(s: Row, b: Row) {
    if (s.type === 'typo') return;
    const ev = this.db.all('SELECT host,grade FROM evidence WHERE suggestion_id=?', s.id);
    if (ev.some(e => e.grade === 'A')) return;
    if (s.type === 'schedule') throw conflict('EVIDENCE_REQUIRED', '일정 수정은 A등급(공식 발표) 근거가 필요합니다.');
    if (new Set(ev.filter(e => e.grade === 'B').map(e => e.host)).size < 2) throw conflict('EVIDENCE_REQUIRED', 'A등급 1건 또는 서로 다른 매체의 B등급 2건이 필요합니다.');
    if (b.independent_confirmed !== true) throw bad('두 보도가 같은 보도자료를 옮긴 것이 아닌지 확인해 주세요.');
  }
  review(actor: User | null, id: number, action: string, b: Row) {
    const a = this.need(actor, 'reviewer', 'admin');
    const T: Record<string, string[]> = { start: ['submitted', 'held'], approve: ['in_review'], reject: ['in_review'], hold: ['in_review'], overturn: ['appealed'], uphold: ['appealed'] };
    if (!Object.hasOwn(T, action)) throw new AppError(404, 'NOT_FOUND', '지원하지 않는 작업입니다.');
    const reason = action === 'start' ? '' : str(b.reason, '결정 사유', 1000);
    return this.db.tx(() => {
      const s = this.row('suggestions', id);
      if (s.author_id === a.id) throw forbid('본인 제안은 검토할 수 없습니다.');
      if (!T[action].includes(s.status)) throw conflict('BAD_STATE', `현재 상태(${s.status})에서는 할 수 없는 작업입니다.`);
      if (action === 'start') { this.db.run("UPDATE suggestions SET status='in_review',reviewer_id=? WHERE id=?", a.id, id); this.audit(a.id, 'review.start', `suggestion:${id}`, { from: s.status }); return { id, status: 'in_review' }; }
      if (s.severity === 'critical' && a.role !== 'admin') throw forbid('중대 제안은 관리자만 결정할 수 있습니다.');
      if (s.status === 'in_review' && s.reviewer_id !== a.id && a.role !== 'admin') throw forbid('다른 검토자가 맡은 제안입니다.');
      if (s.status === 'appealed' && this.db.get('SELECT original_decider d FROM appeals WHERE suggestion_id=?', id)!.d === a.id) throw forbid('처음 결정한 사람은 이의 제기를 판단할 수 없습니다.');
      const to = ({ approve: 'approved', overturn: 'approved', reject: 'rejected', uphold: 'rejected_final', hold: 'held' } as Row)[action];
      const before = this.badges(s.author_id);
      if (to === 'approved') this.apply(a, s, reason, b);
      this.db.run('UPDATE suggestions SET status=?,decided_by=?,decision_reason=?,decided_at=? WHERE id=?', to, a.id, reason, this.now(), id);
      if (s.status === 'appealed') this.db.run('UPDATE appeals SET outcome=? WHERE suggestion_id=?', action, id);
      this.audit(a.id, `review.${action}`, `suggestion:${id}`, { from: s.status, to, reason });
      this.notify(s.author_id, `제안 S-${id}: ${({ approved: '승인', rejected: '반려', rejected_final: '이의 제기 기각', held: '보류, 근거를 보완해 주세요' } as Row)[to]}. ${reason}`);
      this.badgeDiff(a.id, s.author_id, before);
      return { id, status: to };
    });
  }
  apply(a: User, s: Row, reason: string, b: Row) {
    const c = b.checklist ?? {}, claim = this.row('claims', s.claim_id), art = this.row('articles', s.article_id);
    if (!(c.evidence === true && c.compare === true && c.harm === true)) throw bad('근거, 현재 문장, 명예훼손과 사생활을 모두 확인해 주세요.');
    if (!['published', 'corrected'].includes(art.status)) throw conflict('BAD_STATE', '게시 중인 기사가 아닙니다.');
    if (claim.version !== s.base_version) throw conflict('STALE_BASE', '검토 중에 문장이 바뀌었습니다. 새 문장과 다시 비교해 주세요.');
    this.checkEvidence(s, b);
    this.db.run("UPDATE claims SET text=?,version=version+1,status='corrected',checked_at=? WHERE id=?", s.proposed_text, this.now(), claim.id);
    this.db.run("UPDATE articles SET status='corrected' WHERE id=?", art.id);
    const v = this.snapshot(art.id, a.id, reason, { suggestion_id: s.id, claim_id: claim.id, old_text: claim.text, new_text: s.proposed_text });
    this.db.run('UPDATE suggestions SET prev_claim_status=?,applied_version=?,recurrence=? WHERE id=?', claim.status, claim.version + 1, b.recurrence === true ? 1 : 0, s.id);
    this.audit(a.id, 'article.correct', `article:${art.id}`, { version: v, suggestion: s.id });
    this.award(a, s);
  }
  award(a: User, s: Row) {
    if (this.row('users', s.author_id).cohort === 'control') return;
    const official = this.db.get("SELECT 1 FROM evidence WHERE suggestion_id=? AND grade='A'", s.id);
    const want = s.type === 'typo' ? POLICY.typo : POLICY.base + (official ? POLICY.officialSource : 0);
    const used = (like: string) => this.db.get("SELECT coalesce(sum(p.pending_delta),0) n FROM point_ledger p JOIN suggestions s ON s.id=p.suggestion_id WHERE p.user_id=? AND p.kind='award' AND s.kst_day LIKE ?", s.author_id, like)!.n as number;
    const amt = Math.max(0, Math.min(want, POLICY.dailyCap - used(s.kst_day), POLICY.monthlyCap - used(s.kst_day.slice(0, 7) + '%')));
    if (amt < want) this.audit(a.id, 'points.capped', `suggestion:${s.id}`, { want, amt });
    if (amt) this.db.run("INSERT INTO point_ledger(user_id,suggestion_id,kind,pending_delta,confirmed_delta,idem_key,reason,actor_id,created_at) VALUES(?,?,'award',?,0,?,'승인된 기여',?,?)", s.author_id, s.id, amt, `award:${s.id}`, a.id, this.now());
  }
  revert(actor: User | null, sid: number, b: Row) {
    const a = this.need(actor, 'admin'), reason = str(b.reason, '사유', 1000);
    return this.db.tx(() => {
      const s = this.row('suggestions', sid), c = this.row('claims', s.claim_id), art = this.row('articles', s.article_id);
      if (s.status !== 'approved') throw conflict('BAD_STATE', '승인된 제안만 되돌릴 수 있습니다.');
      if (s.author_id === a.id) throw forbid('본인 제안은 되돌릴 수 없습니다.');
      if (c.version !== s.applied_version) throw conflict('STALE_BASE', '이후에 문장이 다시 수정되어 자동으로 되돌릴 수 없습니다.');
      this.db.run('UPDATE claims SET text=?,version=version+1,status=?,checked_at=? WHERE id=?', s.old_text, s.prev_claim_status, this.now(), c.id);
      this.snapshot(art.id, a.id, reason, { suggestion_id: sid, claim_id: c.id, old_text: c.text, new_text: s.old_text });
      const before = this.badges(s.author_id);
      this.db.run("UPDATE suggestions SET status='reverted' WHERE id=?", sid);
      const aw = this.db.get('SELECT pending_delta n FROM point_ledger WHERE idem_key=?', `award:${sid}`);
      if (aw) { const done = this.db.get('SELECT 1 FROM point_ledger WHERE idem_key=?', `confirm:${sid}`);
        this.db.run("INSERT INTO point_ledger(user_id,suggestion_id,kind,pending_delta,confirmed_delta,idem_key,reason,actor_id,created_at) VALUES(?,?,'reverse',?,?,?,?,?,?)", s.author_id, sid, done ? 0 : -aw.n, done ? -aw.n : 0, `reverse:${sid}`, reason, a.id, this.now()); }
      this.audit(a.id, 'suggestion.revert', `suggestion:${sid}`, { reason }); this.notify(s.author_id, `제안 S-${sid}의 승인이 취소되었습니다. ${reason}`);
      this.badgeDiff(a.id, s.author_id, before);
      return { id: sid, status: 'reverted' };
    });
  }

  // ---- 포인트, 신고, 지표 ----
  balance(uid: number) { return this.db.get('SELECT coalesce(sum(pending_delta),0) pending, coalesce(sum(confirmed_delta),0) confirmed FROM point_ledger WHERE user_id=?', uid)!; }
  confirmDue(actor: User | null) {
    const a = this.need(actor, 'admin');
    return this.db.tx(() => {
      const due = this.db.all(`SELECT p.* FROM point_ledger p WHERE p.kind='award' AND p.created_at<=? AND NOT EXISTS(SELECT 1 FROM point_ledger q WHERE q.suggestion_id=p.suggestion_id AND q.kind IN('confirm','reverse'))`, new Date(this.clock() - POLICY.holdDays * DAY).toISOString());
      for (const p of due) this.db.run("INSERT INTO point_ledger(user_id,suggestion_id,kind,pending_delta,confirmed_delta,idem_key,reason,actor_id,created_at) VALUES(?,?,'confirm',?,?,?,'보류 기간 경과',?,?)", p.user_id, p.suggestion_id, -p.pending_delta, p.pending_delta, `confirm:${p.suggestion_id}`, a.id, this.now());
      if (due.length) this.audit(a.id, 'points.confirm', 'ledger', { count: due.length });
      return { confirmed: due.length };
    });
  }
  adjust(actor: User | null, b: Row) {
    const a = this.need(actor, 'admin'), uid = int(b.user_id, '기여자'), amt = int(b.amount, '조정 값'), reason = str(b.reason, '사유', 500), key = str(b.request_id, '요청 번호', 80, 8);
    if (!amt || Math.abs(amt) > POLICY.monthlyCap) throw bad(`조정 값은 0을 제외하고 ${POLICY.monthlyCap}까지 입력할 수 있습니다.`);
    if (uid === a.id) throw forbid('본인 포인트는 조정할 수 없습니다.');
    return this.db.tx(() => {
      this.row('users', uid);
      if (this.db.get('SELECT 1 FROM point_ledger WHERE idem_key=?', `adjust:${key}`)) throw conflict('DUPLICATE_REQUEST', '이미 처리한 요청입니다.');
      if (this.balance(uid).confirmed + amt < 0) throw conflict('INSUFFICIENT', '확정 포인트보다 많이 차감할 수 없습니다.');
      this.db.run("INSERT INTO point_ledger(user_id,kind,pending_delta,confirmed_delta,idem_key,reason,actor_id,created_at) VALUES(?,'adjust',0,?,?,?,?,?)", uid, amt, `adjust:${key}`, reason, a.id, this.now());
      this.audit(a.id, 'points.adjust', `user:${uid}`, { amt, reason }); this.notify(uid, `포인트 ${amt > 0 ? '+' : ''}${amt}P 조정. ${reason}`); return this.balance(uid);
    });
  }
  ledger(actor: User | null) { this.need(actor, 'admin'); return this.db.all('SELECT id,user_id,suggestion_id,kind,pending_delta,confirmed_delta,reason,created_at FROM point_ledger ORDER BY id DESC LIMIT 200'); }
  auditList(actor: User | null) { this.need(actor, 'admin'); return { check: this.verifyAudit(), rows: this.db.all('SELECT l.id,u.handle actor,l.action,l.target,l.detail,l.hash,l.created_at FROM audit_log l LEFT JOIN users u ON u.id=l.actor_id ORDER BY l.id DESC LIMIT 200') }; }
  report(actor: User | null, b: Row) {
    const a = this.need(actor), detail = str(b.detail, '신고 내용', 1000), id = int(b.target_id, '대상');
    if (!['article', 'suggestion'].includes(b.target_type) || !['privacy', 'defamation', 'copyright', 'abuse', 'other'].includes(b.category)) throw bad('신고 대상과 종류를 선택해 주세요.');
    return this.db.tx(() => {
      const t = this.row(b.target_type === 'article' ? 'articles' : 'suggestions', id);
      const visible = b.target_type === 'article' ? ['published', 'corrected'].includes(t.status) : t.author_id === a.id || a.role !== 'contributor';
      if (!visible) throw new AppError(404, 'NOT_FOUND', '대상을 찾을 수 없습니다.');
      if (this.db.get("SELECT 1 FROM reports WHERE reporter_id=? AND target_type=? AND target_id=? AND status='open'", a.id, b.target_type, id)) throw conflict('DUPLICATE_REPORT', '이미 신고한 대상입니다.');
      const rid = this.db.run('INSERT INTO reports(reporter_id,target_type,target_id,category,detail,created_at) VALUES(?,?,?,?,?,?)', a.id, b.target_type, id, b.category, detail, this.now());
      this.audit(a.id, 'report.create', `report:${rid}`, { category: b.category }); return { id: rid };
    });
  }
  reports(actor: User | null) { this.need(actor, 'admin'); return this.db.all('SELECT id,target_type,target_id,category,detail,status,resolution,created_at FROM reports ORDER BY status,id DESC LIMIT 100'); }
  adminSources(actor: User | null) {
    this.need(actor, 'admin');
    return this.db.all('SELECT s.*,(SELECT count(*) FROM articles a WHERE a.source_id=s.id) articles FROM sources s ORDER BY s.id DESC');
  }
  adminUsers(actor: User | null) {
    this.need(actor, 'admin');
    return this.db.all(`SELECT u.id,u.handle,u.role,u.status,u.cohort,u.created_at,
      (SELECT count(*) FROM suggestions s WHERE s.author_id=u.id) suggestions,
      (SELECT count(*) FROM suggestions s WHERE s.author_id=u.id AND s.status='approved') approved FROM users u ORDER BY u.id`);
  }
  adminSuggestions(actor: User | null) {
    this.need(actor, 'admin');
    return this.db.all(`SELECT s.id,s.article_id,s.claim_id,s.type,s.severity,s.old_text,s.proposed_text,s.status,s.created_at,s.decided_at,s.decision_reason,a.title
      FROM suggestions s JOIN articles a ON a.id=s.article_id WHERE s.status IN('approved','reverted') ORDER BY s.id DESC LIMIT 100`);
  }
  adminSettings(actor: User | null) {
    this.need(actor, 'admin');
    return { policy: POLICY, badges: BADGES, types: TYPES };
  }
  resolveReport(actor: User | null, id: number, b: Row) {
    const a = this.need(actor, 'admin'), r = str(b.resolution, '처리 사유', 500);
    return this.db.tx(() => { if (this.row('reports', id).status !== 'open') throw conflict('BAD_STATE', '이미 처리한 신고입니다.'); this.db.run("UPDATE reports SET status='resolved',resolution=? WHERE id=?", r, id); this.audit(a.id, 'report.resolve', `report:${id}`, { resolution: r }); return { ok: true }; });
  }
  createInquiry(b: Row) {
    const company = plainText(b.company, '회사명', 120), name = plainText(b.name, '이름', 80), email = normalizeEmail(b.email);
    if (b.lang !== undefined && b.lang !== null && typeof b.lang !== 'string') throw bad('언어를 확인해 주세요.');
    const lang = PARTNER_LANGS.includes(b.lang as any) ? b.lang as string : 'ko';
    if (typeof b.product !== 'string' || !PARTNER_PRODUCTS.includes(b.product as any)) throw bad('관심 상품을 선택해 주세요.');
    const message = plainText(b.message, '문의 내용', 2000, { multiline: true });
    return this.db.tx(() => {
      const id = this.db.run('INSERT INTO partner_inquiries(company,name,email,lang,product,message,created_at) VALUES(?,?,?,?,?,?,?)', company, name, email, lang, b.product, message, this.now());
      this.audit(0, 'partner.inquiry', `inquiry:${id}`, { company, lang, product: b.product });
      // 로컬 서버는 외부 알림 대신 콘솔 로그로 대신한다(이메일·본문은 남기지 않음).
      console.log(`[inquiry] 새 LLM 고객사 문의 I-${id} company=${JSON.stringify(company)} product=${b.product} lang=${lang}`);
      return { id };
    });
  }
  listInquiries(actor: User | null, q: Row = {}) {
    this.need(actor, 'admin');
    const w: string[] = [], p: string[] = [];
    if (q.status !== undefined && q.status !== '') {
      if (!INQUIRY_STATUSES.includes(q.status as any)) throw bad('문의 상태를 확인해 주세요.');
      w.push('status=?'); p.push(String(q.status));
    }
    if (q.product !== undefined && q.product !== '') {
      if (!PARTNER_PRODUCTS.includes(q.product as any)) throw bad('관심 상품을 확인해 주세요.');
      w.push('product=?'); p.push(String(q.product));
    }
    if (q.lang !== undefined && q.lang !== '') {
      if (!PARTNER_LANGS.includes(q.lang as any)) throw bad('언어를 확인해 주세요.');
      w.push('lang=?'); p.push(String(q.lang));
    }
    if (q.q !== undefined && q.q !== '') {
      const term = str(q.q, '검색어', 100).replace(/[\\%_]/g, '\\$&');
      w.push("(company LIKE ? ESCAPE '\\' OR name LIKE ? ESCAPE '\\' OR message LIKE ? ESCAPE '\\')");
      const like = `%${term}%`; p.push(like, like, like);
    }
    const where = w.length ? `WHERE ${w.join(' AND ')}` : '';
    return this.db.all(`SELECT id,company,name,email,lang,product,message,status,created_at FROM partner_inquiries ${where} ORDER BY id DESC LIMIT 100`, ...p);
  }
  getInquiry(actor: User | null, id: number) {
    this.need(actor, 'admin');
    const target = idOf(id);
    const r = this.db.get('SELECT id,company,name,email,lang,product,message,status,created_at FROM partner_inquiries WHERE id=?', target);
    if (!r) throw new AppError(404, 'NOT_FOUND', '문의를 찾을 수 없습니다.');
    return r;
  }
  updateInquiryStatus(actor: User | null, id: number, b: Row) {
    const a = this.need(actor, 'admin');
    const target = idOf(id);
    if (typeof b.status !== 'string' || !INQUIRY_STATUSES.includes(b.status as any)) throw bad('문의 상태를 확인해 주세요.');
    const note = b.note === undefined || b.note === '' ? '' : plainText(b.note, '처리 메모', 1000, { multiline: true });
    return this.db.tx(() => {
      const current = this.row('partner_inquiries', target);
      /* 바뀐 것이 없으면 지울 수 없는 감사 로그에 빈 줄을 남기지 않는다 */
      if (current.status === b.status && !note) throw bad('상태가 그대로입니다. 바꿀 상태를 고르거나 처리 메모를 적어 주세요.');
      this.db.run('UPDATE partner_inquiries SET status=? WHERE id=?', b.status, target);
      this.audit(a.id, 'partner.inquiry.status', `inquiry:${target}`, { from: current.status, to: b.status, ...(note ? { note } : {}) });
      return { id: target, status: b.status };
    });
  }
  dashboard(actor: User | null) {
    this.need(actor, 'admin'); const q = this.queue(actor), start = new Date(Date.parse(this.day() + 'T00:00:00Z') - 9 * 3600_000).toISOString();
    const n = (sql: string, ...p: any[]) => this.db.get(sql, ...p)!.n as number;
    return { waiting: q.length, critical: q.filter(s => s.severity === 'critical').length, oldest: q.map(s => s.created_at).sort()[0] ?? null, appeals: q.filter(s => s.status === 'appealed').length,
      high_reports: n("SELECT count(*) n FROM reports WHERE status='open' AND category IN('privacy','defamation')"), published_today: n("SELECT count(*) n FROM audit_log WHERE action='article.publish' AND created_at>=?", start),
      approved_today: n("SELECT count(*) n FROM audit_log WHERE action IN('review.approve','review.overturn') AND created_at>=?", start), rights_unconfirmed: n('SELECT count(*) n FROM sources WHERE rights_confirmed=0'),
      articles: Object.fromEntries(this.db.all('SELECT status,count(*) n FROM articles GROUP BY status').map(r => [r.status, r.n])), top: q.slice(0, 6), metrics: this.metrics(actor) };
  }
  metrics(actor: User | null) {
    this.need(actor, 'admin'); const rate = (a: number, b: number) => b ? Math.round(a / b * 1000) / 1000 : null;
    return Object.fromEntries(['points', 'control'].map(c => {
      const n = (sql: string) => this.db.get(sql, c)!.n as number, S = "suggestions s JOIN users u ON u.id=s.author_id WHERE u.role='contributor' AND u.cohort=?", V = "events e JOIN users u ON u.id=e.user_id WHERE u.role='contributor' AND e.cohort=?";
      const viewers = n(`SELECT count(DISTINCT user_id) n FROM ${V}`), all = n(`SELECT count(*) n FROM ${S}`), ok = n(`SELECT count(*) n FROM ${S} AND s.status='approved'`);
      const h = this.db.all(`SELECT s.created_at c,s.decided_at d FROM ${S} AND s.status='approved'`, c).map(r => (Date.parse(r.d) - Date.parse(r.c)) / 3600_000).sort((x, y) => x - y), m = h.length >> 1;
      return [c, { viewers, suggestions: all, submit_rate: rate(n(`SELECT count(DISTINCT s.author_id) n FROM ${S} AND EXISTS(SELECT 1 FROM events e WHERE e.user_id=s.author_id)`), viewers),
        evidence_rate: rate(n(`SELECT count(*) n FROM ${S} AND EXISTS(SELECT 1 FROM evidence e WHERE e.suggestion_id=s.id)`), all),
        approval_rate: rate(ok, n(`SELECT count(*) n FROM ${S} AND s.status IN('approved','rejected','appealed','rejected_final','reverted')`)),
        revisit_rate: rate(n(`SELECT count(*) n FROM (SELECT e.user_id FROM ${V} GROUP BY e.user_id HAVING count(DISTINCT e.kst_day)>1)`), viewers),
        median_fix_hours: h.length ? Math.round((h.length % 2 ? h[m] : (h[m - 1] + h[m]) / 2) * 100) / 100 : null, recurrence_rate: rate(n(`SELECT count(*) n FROM ${S} AND s.status='approved' AND s.recurrence=1`), ok) }];
    }));
  }
}
