// 모든 외부 문자열은 textContent로만 넣는다.
const $ = (t, a = {}, ...k) => { const e = document.createElement(t); for (const [n, v] of Object.entries(a)) { if (n.startsWith('on')) e.addEventListener(n.slice(2), v); else if (n === 'style') e.style.cssText = v; else if (v === true) e.setAttribute(n, ''); else if (v !== false && v != null) e.setAttribute(n, v); } e.append(...k.flat(9).filter(x => x != null && x !== false)); return e; };
const qrSrc = v => { if (typeof v !== 'string' || !v) return null; const s = v.trim(); if (s.startsWith('data:image/')) return s; if (s.includes('<svg')) return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); return null; };
let token = sessionStorage.getItem('t'), me = JSON.parse(sessionStorage.getItem('u') || 'null'), types = {}, sel = null, pendingMfa = null;
const msg = $('div', { class: 'msg', role: 'status' }); let timer;
const say = t => { msg.textContent = t; clearTimeout(timer); timer = setTimeout(() => msg.textContent = '', 4500); };
async function apiAs(p, b, tok) { const r = await fetch(p, { method: b ? 'POST' : 'GET', headers: { ...(b && { 'content-type': 'application/json' }), ...(tok && { authorization: `Bearer ${tok}` }) }, body: b && JSON.stringify(b) }); const j = await r.json(); if (!r.ok) throw new Error(j.error?.message ?? '요청을 처리하지 못했습니다.'); return j; }
async function api(p, b) { const r = await fetch(p, { method: b ? 'POST' : 'GET', headers: { ...(b && { 'content-type': 'application/json' }), ...(token && { authorization: `Bearer ${token}` }) }, body: b && JSON.stringify(b) }); const j = await r.json(); if (!r.ok) { if (r.status === 401 && token) { setUser(null); } throw new Error(j.error.message); } return j; }
const act = (fn, done) => async ev => { const b = ev?.currentTarget; if (b) b.disabled = true; try { const r = await fn(); if (done) say(typeof done === 'function' ? done(r) : done); await draw(); } catch (e) { say(e.message); if (b) b.disabled = false; } };
function setUser(x) { token = x?.token ?? null; me = x?.user ?? null; if (x) { sessionStorage.setItem('t', token); sessionStorage.setItem('u', JSON.stringify(me)); } else sessionStorage.clear(); }
async function logout() { try { if (token) await api('/api/auth/logout', {}); } catch {} pendingMfa = null; setUser(null); say('로그아웃했습니다.'); if (location.pathname.startsWith('/p/admin')) { location.href = '/news#list'; return; } if (location.hash === '#list') draw(); else location.hash = '#list'; }
const time = s => s ? new Date(s).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '없음';
const tag = (t, c = '') => $('span', { class: `tag ${c}` }, t);
const SEV = { critical: ['중대', 'red'], major: ['일반', 'amber'], minor: ['경미', ''] }, CS = { unverified: ['미확인', 'amber'], announced: ['발표 확인', 'green'], cross_checked: ['교차 검증', 'green'], corrected: ['정정', 'blue'] };
const ST = { submitted: '접수', in_review: '검토 중', held: '보류', approved: '승인', rejected: '반려', appealed: '이의 제기', rejected_final: '반려 확정', reverted: '승인 취소', draft: '초안', published: '게시', corrected: '수정됨', retracted: '철회' };
const KIND = { award: '지급 예정', confirm: '확정', reverse: '회수', adjust: '관리자 조정' };
const table = (h, rows) => $('div', { class: 'scroll' }, $('table', {}, $('tr', {}, h.map(x => $('th', {}, x))), rows.length ? rows.map(r => $('tr', {}, r.map(c => $('td', {}, c ?? '')))) : $('tr', {}, $('td', { colspan: h.length }, '아직 없습니다.'))));
const card = (t, ...k) => $('section', { class: 'card' }, t && $('h2', {}, t), k);
const field = (l, el) => { const id = 'f' + Math.random().toString(36).slice(2); el.id = id; return [$('label', { for: id }, l), el]; };
const opts = o => Object.entries(o).map(([v, l]) => $('option', { value: v }, l));
const safe = u => /^https?:\/\//.test(u) ? u : '#';
const EMAIL_RE = /^[a-z0-9_'+-]+(?:\.[a-z0-9_'+-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/i;
const safeMailto = e => typeof e === 'string' && e.length <= 200 && EMAIL_RE.test(e) ? 'mailto:' + e : null;
const emailLink = e => { const h = safeMailto(e); return h ? $('a', { href: h, rel: 'noopener noreferrer' }, e) : $('span', {}, e || ''); };
const out = (u, t) => $('a', { href: safe(u), target: '_blank', rel: 'noopener noreferrer' }, t);
function diff(a, b) { const x = a.split(/(\s+)/), y = b.split(/(\s+)/); let i = 0, j = 0; while (i < x.length && i < y.length && x[i] === y[i]) i++; while (j < x.length - i && j < y.length - i && x.at(-1 - j) === y.at(-1 - j)) j++; const m = (z) => z.slice(i, z.length - j).join(''); return [x.slice(0, i).join(''), m(x) && $('del', {}, m(x)), ' ', m(y) && $('ins', {}, m(y)), x.slice(x.length - j).join('')]; }
const ADMIN_PAGES = ['dash', 'articles', 'queue', 'sources', 'points', 'reports', 'inquiries', 'labkeys', 'audit', 'users'];
const ADMIN_MENU = [['dash', '대시보드'], ['articles', '기사'], ['queue', '검토 큐'], ['sources', '출처'], ['points', '포인트'], ['reports', '신고'], ['inquiries', 'LLM 문의'], ['labkeys', 'Lab API 키'], ['audit', '감사 로그'], ['users', '구성원·설정']];
const ROLE = { contributor: '기여자', reviewer: '검토자', admin: '관리자' }, LANGNAME = { ko: '한국어', en: '영어', zh: '중국어' };
const CAT = { privacy: '사생활', defamation: '명예훼손', copyright: '저작권', abuse: '어뷰징', other: '기타' };
const PRODUCT = { k_culture_feed: 'K-컬처 검증 피드', news_grounding: '뉴스 그라운딩 API', multilingual: '다국어 정본', evaluation: '평가 서비스', other: '기타' };
const qf = { status: '', lang: '', severity: '', source: '', text: '' };
const iqf = { status: '', product: '', lang: '', q: '' };
const INQ_STATUS = { new: ['신규', 'amber'], contacted: ['연락됨', 'blue'], closed: ['종료', 'green'] };
const LAB_TIERS = { internal: '기업 내부용', up_to_10m: '1천만 명 이하', up_to_50m: '5천만 명 이하', up_to_100m: '1억 명 이하', up_to_300m: '3억 명 이하', under_500m: '5억 명 미만', global: '글로벌' };
const LAB_SCOPES = { 'feed:read': '피드 조회 (검색·엔터티·문장·기사)', 'usage:read': '계정·사용량 조회', 'keys:manage': '자기 키 목록·해지' };
const KEY_STATUS = { active: ['사용 중', 'green'], expiring: ['곧 만료', 'amber'], expired: ['만료', ''], revoked: ['해지', 'red'] };
let labSecret = null; // 방금 발급한 키. 서버는 해시만 저장하므로 화면을 떠나면 다시 볼 수 없다.
let aui = null, pub = null, rv = null;

const V = {
  async list() {
    const q = new URLSearchParams(location.hash.split('?')[1] || ''), all = await api('/api/articles'), xs = q.size ? await api('/api/articles?' + q) : all;
    const pick = (k, l) => $('select', { 'aria-label': l, style: 'width:auto', onchange: e => { e.target.value ? q.set(k, e.target.value) : q.delete(k); location.hash = '#list?' + q; } }, $('option', { value: '' }, l + ' 전체'), [...new Set(all.map(a => a[k]).filter(Boolean))].map(v => $('option', { value: v, selected: q.get(k) === v }, v)));
    return [$('div', { class: 'head' }, $('div', {}, $('h1', {}, '뉴스'), $('p', {}, '틀린 문장을 찾으면 근거와 함께 알려 주세요.')), $('div', { class: 'row' }, pick('lang', '언어'), pick('topic', '주제'), pick('artist', '아티스트'))),
      $('div', { class: 'cards' }, xs.length ? xs.map(a => $('a', { class: 'card', href: `#article/${a.id}` }, $('div', { class: 'row' }, tag(ST[a.status], a.status === 'corrected' ? 'blue' : ''), $('span', { class: 'sub' }, [a.topic, a.artist, a.source].filter(Boolean).join(', '))), $('h2', { style: 'margin:8px 0 0' }, a.title))) : card('', '조건에 맞는 기사가 없습니다. 필터를 바꿔 보세요.'))];
  },
  async article(id) {
    const a = await api(`/api/articles/${id}`), pick = a.claims.find(c => c.id === sel) ?? a.claims[0];
    const t = $('select', { name: 'type' }, opts(Object.fromEntries(Object.entries(types).map(([k, v]) => [k, v.label])))), p = $('textarea', { rows: 2, name: 'text' }), g = $('select', { name: 'grade' }, opts({ A: 'A: 공식 발표', B: 'B: 독립 취재 보도', C: 'C: 그 밖의 출처' })), u = $('input', { type: 'url', name: 'url', placeholder: 'https://' }), u2 = $('input', { type: 'url', name: 'url2', placeholder: 'https://' }), w = $('textarea', { rows: 2, name: 'why' }), s = $('input', { type: 'text', name: 'ai' }), ok = $('input', { type: 'checkbox', name: 'ack' }); p.value = pick.text;
    const form = me ? card('오류 또는 번역 제안', $('p', { class: 'sub' }, '선택한 문장: ' + pick.text), field('유형', t), field('수정 문장', p), field('제안 이유', w), field('근거 종류', g), field('근거 링크 (오탈자는 생략 가능)', u), field('같은 종류의 두 번째 링크 (B는 서로 다른 매체 2건 필요)', u2), field('같은 오류를 본 AI (선택)', s), $('label', { class: 'ck' }, ok, '사생활, 건강, 확인되지 않은 소문이 들어 있지 않습니다'),
      $('div', { class: 'row', style: 'margin-top:14px' }, $('button', { class: 'btn main', id: 'send', onclick: act(() => api(`/api/articles/${id}/suggestions`, { claim_id: pick.id, base_version: pick.version, type: t.value, proposed_text: p.value, rationale: w.value, seen_in_ai: s.value, policy_ack: ok.checked, evidence: [u.value, u2.value].filter(Boolean).map(url => ({ url, grade: g.value })) }), '제안을 접수했습니다.') }, '제안 보내기'))) : card('오류 또는 번역 제안', $('p', {}, '제안하려면 로그인해 주세요.'));
    return [$('div', { class: 'head' }, $('div', {}, $('p', {}, [a.topic, a.artist].filter(Boolean).join(', ')), $('h1', {}, a.title)), $('div', { class: 'row' }, tag(ST[a.status], 'blue'), tag(`버전 ${a.version}`))), $('div', { class: 'note' }, a.ai.notice + ' 원문과 함께 읽어 주세요.'),
      $('div', { class: 'two' }, $('div', {}, card('', a.claims.map(c => { const h = a.history.find(x => x.claim_id === c.id); return $('div', { class: 'claim' }, h ? diff(h.old_text, c.text) : c.text, $('footer', {}, tag(...CS[c.status]), c.checked_at && $('span', {}, time(c.checked_at)), $('button', { class: 'linkbtn', onclick: () => { sel = c.id; draw().then(() => document.querySelector('[name=text]')?.focus()); } }, '오류 제안'))); })), form),
        $('div', {}, card('출처와 생성 정보', $('dl', {}, [['원문', out(a.source.url, a.source.name)], ['원문 발행', time(a.source.published_at)], ['언어', a.lang], ['AI 생성', time(a.ai.generated_at)], ['모델', a.ai.model], ['학습 이용', a.source.rights.training ? '허용' : '불가'], ['이해관계', a.source.related_party ? '운영사와 관련된 매체' : '없음']].map(([k, v]) => [$('dt', {}, k), $('dd', {}, v)]))),
          card('수정 이력', $('ul', { class: 'hist' }, a.history.map(h => $('li', {}, $('b', {}, `버전 ${h.version}`), ', ' + time(h.created_at), $('br'), h.reason, h.suggestion_id ? ` (제안 S-${h.suggestion_id})` : '')))), me && V.reportBox('article', a.id)))];
  },
  reportBox(type, id) { const c = $('select', {}, opts({ privacy: '사생활', defamation: '명예훼손', copyright: '저작권', abuse: '어뷰징', other: '기타' })), d = $('textarea', { rows: 2 }); return card('신고', field('종류', c), field('내용', d), $('button', { class: 'btn', style: 'margin-top:12px', onclick: act(() => api('/api/reports', { target_type: type, target_id: id, category: c.value, detail: d.value }), '신고를 접수했습니다.') }, '신고하기')); },
  async me() {
    const m = await api('/api/me');
    return [$('div', { class: 'head' }, $('h1', {}, '내 기여')), $('div', { class: 'kpis', style: 'grid-template-columns:1fr 1fr' }, $('div', {}, $('span', {}, '확정 포인트'), $('strong', {}, m.points.confirmed + 'P')), $('div', {}, $('span', {}, '지급 예정'), $('strong', {}, m.points.pending + 'P'), $('em', {}, '승인 후 7일이 지나면 확정됩니다'))),
      card('업적 배지', $('div', { class: 'badges' }, m.badges.map(b => $('div', { class: b.earned ? 'badge on' : 'badge' }, $('b', {}, b.label), $('progress', { max: b.goal, value: b.progress, 'aria-label': `${b.label} 진행` }), $('span', { class: 'sub' }, b.earned ? '획득' : `${b.unit} ${b.progress}/${b.goal}`)))), $('p', { class: 'sub', style: 'margin:12px 0 0' }, '포인트와 배지는 상품이나 현금으로 바꿀 수 없습니다. 오탈자 수정은 배지에 포함하지 않습니다.')),
      card('내 제안', $('ul', { class: 'hist' }, m.suggestions.length ? m.suggestions.map(s => { const extra = ['rejected', 'held'].includes(s.status); const r = $('input', { type: 'text' }), u = $('input', { type: 'url', placeholder: 'https://' }), g = $('select', {}, opts({ A: 'A: 공식 발표', B: 'B: 독립 취재 보도' }));
        return $('li', {}, tag(ST[s.status], { approved: 'green', rejected: 'red' }[s.status]), ` S-${s.id} `, $('div', {}, diff(s.old_text, s.proposed_text)), s.decision_reason && $('div', { class: 'sub' }, '사유: ' + s.decision_reason), extra && $('details', {}, $('summary', {}, s.status === 'held' ? '근거 보완' : '이의 제기'), s.status === 'rejected' && field('이유', r), field('새 근거 링크', u), field('근거 종류', g), $('button', { class: 'btn', style: 'margin-top:10px', onclick: act(() => api(`/api/suggestions/${s.id}/${s.status === 'held' ? 'evidence' : 'appeal'}`, { reason: r.value, evidence: u.value ? [{ url: u.value, grade: g.value }] : [] }), '접수했습니다.') }, '보내기'))); }) : '아직 제안이 없습니다. 기사에서 틀린 문장을 골라 보세요.')),
      card('알림', $('ul', { class: 'hist' }, m.notifications.length ? m.notifications.map(n => $('li', {}, n.message, ' ', $('span', { class: 'sub' }, time(n.created_at)))) : '새 알림이 없습니다.'))];
  },
  async login() {
    const toDest = r => { const d = r.user.role === 'admin' ? '/p/admin#dash' : r.user.role === 'reviewer' ? '/p/admin#queue' : '/news#list'; location.href = d; };
    if (pendingMfa) {
      const m = pendingMfa;
      const code = $('input', { type: 'text', name: 'code', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 6, pattern: '\\d{6}', required: true, placeholder: '123456' });
      const msgEl = $('p', { class: 'sub', role: 'status' });
      const pendingList = m.enrolled ? (m.factors ?? []) : (m.pending ?? []);
      const factorSel = !m.secret && pendingList.length ? $('select', { name: 'factor_id' }, pendingList.map(f => $('option', { value: f.id, selected: f.id === m.factorId }, f.friendly_name || f.id))) : null;
      const canSubmit = Boolean(m.enrolled || m.secret || m.pending?.length);
      const mfaBtn = canSubmit ? $('button', { class: 'btn main', type: 'submit' }, m.secret || !m.enrolled ? '등록 확인' : '인증 확인') : null;
      const enrollBtn = !m.enrolled && !m.secret ? $('button', { class: 'btn', type: 'button', onclick: async () => { try { const r = await apiAs('/api/auth/mfa/enroll', {}, m.token); m.factorId = r.id; m.secret = r.secret; m.uri = r.uri; m.qr = r.qr_code; m.pending = []; pendingMfa = m; await draw(); } catch (e) { msgEl.textContent = e.message; } } }, m.pending?.length ? '새로 등록' : '인증 앱 등록') : null;
      const form = $('form', { class: 'card', onsubmit: async ev => { ev.preventDefault(); if (!mfaBtn) return; mfaBtn.disabled = true; try { const factorId = factorSel ? factorSel.value : m.factorId; const r = await apiAs('/api/auth/mfa/verify', { code: code.value, ...(factorId ? { factor_id: factorId } : {}) }, m.token); pendingMfa = null; setUser(r); say('로그인했습니다.'); toDest(r); } catch (e) { msgEl.textContent = e.message; mfaBtn.disabled = false; } } },
        $('h2', {}, m.enrolled ? '2단계 인증' : m.secret ? '인증 앱 등록' : m.pending?.length ? 'TOTP 등록 미완료' : 'TOTP 첫 등록'),
        $('p', { class: 'sub' }, m.secret ? 'QR 코드를 스캔하거나 수동 설정 키를 인증 앱에 추가한 뒤 6자리 코드를 입력해 주세요.' : m.enrolled ? '등록한 인증 앱의 6자리 코드를 입력해 주세요.' : m.pending?.length ? '이전에 시작한 TOTP 등록이 완료되지 않았습니다. 인증 앱의 코드를 입력해 완료하거나 새로 등록하세요.' : '아직 등록된 인증 앱이 없습니다. 인증 앱을 먼저 등록해 주세요.'),
        m.secret && card('QR / 수동 설정',
          qrSrc(m.qr) ? $('img', { class: 'qr', src: qrSrc(m.qr), alt: 'TOTP QR 코드', width: '220', height: '220' }) : $('p', { class: 'sub' }, 'QR 이미지를 표시할 수 없습니다. 아래 수동 설정 키를 사용해 주세요.'),
          $('p', { class: 'sub' }, '수동 설정 키'),
          $('p', {}, $('code', {}, m.secret)),
          m.uri && [$('p', { class: 'sub', style: 'margin-top:8px' }, 'otpauth URI'), $('p', {}, $('code', {}, m.uri))]),
        factorSel && field(m.enrolled ? '인증 수단' : '미완료 인증 수단', factorSel),
        canSubmit && field('인증 코드', code),
        msgEl,
        $('div', { class: 'row', style: 'margin-top:14px' }, mfaBtn, $('button', { class: 'btn', type: 'button', onclick: () => { pendingMfa = null; draw(); } }, '취소'), enrollBtn),
        $('p', { class: 'sub', style: 'margin:10px 0 0' }, m.enrolled ? '등록한 인증 앱의 6자리 코드를 입력해 주세요.' : m.pending?.length && !m.secret ? '인증 앱이 없다면 "새로 등록"을 눌러 다시 시작할 수 있습니다.' : ''));
      return [$('div', { class: 'head' }, $('div', {}, $('h1', {}, '2단계 인증'), $('p', {}, '관리자 계정 보호를 위해 추가 인증이 필요합니다.'))), $('div', { style: 'max-width:460px' }, form)];
    }
    const em = $('input', { type: 'email', name: 'email', autocomplete: 'username', required: true, placeholder: 'name@example.com' }), pw = $('input', { type: 'password', name: 'password', autocomplete: 'current-password', required: true }), btn = $('button', { class: 'btn main', type: 'submit' }, '로그인');
    const form = $('form', { class: 'card', onsubmit: async ev => { ev.preventDefault(); btn.disabled = true; try { const r = await apiAs('/api/auth/login', { email: em.value, password: pw.value }, token); pw.value = ''; if (r.mfa_required) { pendingMfa = { token: r.token, user: r.user, enrolled: r.mfa_enrolled !== false, factors: r.mfa_factors ?? [], pending: r.mfa_pending_factors ?? [], factorId: r.mfa_factors?.[0]?.id ?? r.mfa_pending_factors?.[0]?.id ?? null, secret: null, uri: null }; await draw(); return; } setUser(r); say('로그인했습니다.'); toDest(r); } catch (e) { say(e.message); btn.disabled = false; } } }, $('h2', {}, '이메일 로그인'), $('p', { class: 'sub' }, 'Supabase Auth 계정으로 로그인합니다. 관리자 계정은 추가로 2단계 인증(TOTP)이 필요합니다.'), field('이메일', em), field('비밀번호', pw), $('div', { class: 'row', style: 'margin-top:14px' }, btn, $('span', { class: 'sub' }, '비밀번호는 저장하지 않습니다.')));
    return [$('div', { class: 'head' }, $('div', {}, $('h1', {}, '로그인'), $('p', {}, '이메일과 비밀번호를 입력해 주세요.'))), $('div', { style: 'max-width:460px' }, form), me && card('현재 로그인', $('p', {}, `${me.handle} (${ROLE[me.role] ?? me.role})`), $('button', { class: 'btn', onclick: logout }, '로그아웃'))];
  },
  async queue(id) {
    const all = await api('/api/review/queue'), text = qf.text.trim().toLowerCase();
    const q = all.filter(s => (!qf.status || s.status === qf.status) && (!qf.lang || s.lang === qf.lang) && (!qf.severity || s.severity === qf.severity) && (!qf.source || s.source_name === qf.source) && (!text || (s.old_text + ' ' + s.title).toLowerCase().includes(text)));
    const cur = id || q[0]?.id, d = cur ? await api(`/api/review/suggestions/${cur}`) : null;
    const uniq = k => [...new Set(all.map(s => s[k]).filter(Boolean))];
    const fs = (k, l, vals, lab = v => v) => $('select', { 'aria-label': l, style: 'width:auto', onchange: e => { qf[k] = e.target.value; draw(); } }, $('option', { value: '' }, l + ' 전체'), vals.map(v => $('option', { value: v, selected: qf[k] === v }, lab(v))));
    const filters = $('div', { class: 'row' }, fs('status', '상태', ['submitted', 'in_review', 'held', 'appealed'], v => ST[v]), fs('lang', '언어', uniq('lang'), v => LANGNAME[v] ?? v), fs('severity', '위험도', ['critical', 'major', 'minor'], v => SEV[v][0]), fs('source', '출처', uniq('source_name')), $('input', { type: 'search', placeholder: '기사·문장 검색', 'aria-label': '검색', style: 'width:170px', value: qf.text, onchange: e => { qf.text = e.target.value; draw(); } }));
    const list = $('div', { class: 'card list' }, q.length ? q.map(s => $('button', { class: 'item', 'aria-pressed': String(s.id == cur), onclick: () => location.hash = `#queue/${s.id}` }, tag(...SEV[s.severity]), ' ', s.status !== 'submitted' && tag(ST[s.status], 'blue'), ' ', s.flags.map(f => tag(f, 'red')), $('b', {}, s.old_text.slice(0, 44)), $('span', { class: 'sub' }, `S-${s.id}, ${s.type_label}, ${time(s.created_at)}`))) : $('p', { style: 'padding:16px;margin:0' }, all.length ? '조건에 맞는 제안이 없습니다.' : '검토할 제안이 없습니다.'));
    if (!d) return [$('div', { class: 'head' }, $('div', {}, $('h1', {}, '검토 큐'), $('p', {}, '심각도가 높고 오래 기다린 순서입니다.')), filters), list];
    const ck = { evidence: '근거 원문을 직접 확인했습니다', compare: '현재 게시 문장과 비교했습니다', harm: '명예훼손, 사생활 문제가 없는지 확인했습니다' }, box = {}, r = $('textarea', { rows: 2, name: 'reason' }), ind = $('input', { type: 'checkbox' }), rec = $('input', { type: 'checkbox' });
    const go = a => act(() => api(`/api/review/suggestions/${d.id}/${a}`, { reason: r.value, recurrence: rec.checked, independent_confirmed: ind.checked, checklist: Object.fromEntries(Object.entries(box).map(([k, e]) => [k, e.checked])) }), { start: '검토를 시작했습니다.', approve: '승인하고 새 버전을 게시했습니다.', overturn: '이의 제기를 받아들였습니다.' }[a] ?? '결정을 기록했습니다.');
    const lock = d.own ? '본인 제안은 검토할 수 없습니다.' : d.severity === 'critical' && me.role !== 'admin' ? '중대 제안은 관리자가 결정합니다.' : '', [yes, no] = d.status === 'appealed' ? ['overturn', 'uphold'] : ['approve', 'reject'];
    const ap = $('button', { class: 'btn main', id: 'approve', disabled: true, onclick: go(yes) }, yes === 'approve' ? '승인하고 새 버전 게시' : '이의 제기 인용');
    const decide = ['in_review', 'appealed'].includes(d.status) ? (lock ? $('p', {}, lock) : [Object.entries(ck).map(([k, l]) => $('label', { class: 'ck' }, box[k] = $('input', { type: 'checkbox', name: k, onchange: () => ap.disabled = d.stale || !Object.values(box).every(e => e.checked) }), l)), $('label', { class: 'ck' }, ind, 'B등급 근거가 서로 독립된 취재입니다 (해당 시)'), $('label', { class: 'ck' }, rec, '이전에 고친 오류가 다시 나온 경우입니다'), field('결정 사유 (제안자에게 공개)', r), $('div', { class: 'row', style: 'margin-top:14px' }, ap, d.status === 'in_review' && $('button', { class: 'btn', onclick: go('hold') }, '보류'), $('button', { class: 'btn danger', onclick: go(no) }, no === 'reject' ? '반려' : '기각'))]) : ['submitted', 'held'].includes(d.status) ? (d.own ? $('p', {}, lock) : $('button', { class: 'btn main', id: 'start', onclick: go('start') }, '검토 시작')) : $('p', {}, `${ST[d.status]}: ${d.decision_reason}`);
    return [$('div', { class: 'head' }, $('div', {}, $('h1', {}, '검토 큐'), $('p', {}, '심각도가 높고 오래 기다린 순서입니다.')), filters), $('div', { class: 'queue' }, list, $('div', {}, card('', $('div', { class: 'row', style: 'margin-bottom:12px' }, tag(...SEV[d.severity]), tag(d.type_label), $('span', { class: 'sub' }, `S-${d.id}, 기준 버전 ${d.base_version}`)), $('h2', {}, out(d.article.source_url, d.article.title)), d.stale && $('div', { class: 'note' }, '제안 이후 문장이 바뀌었습니다. 승인할 수 없습니다.'), $('div', { class: 'proof' }, diff(d.old_text, d.proposed_text)), $('h3', {}, '제안 이유'), $('p', {}, d.rationale), d.appeal && [$('h3', {}, '이의 제기'), $('p', {}, d.appeal.reason)], $('h3', {}, '근거'), table(['등급', '링크'], d.evidence.map(e => [tag(e.grade, e.grade === 'A' ? 'green' : ''), out(e.url, e.url)])), $('p', { class: 'sub', style: 'margin:12px 0 0' }, `제안자 ${d.contributor}`, d.seen_in_ai && `, 같은 오류를 본 AI: ${d.seen_in_ai}`, d.flags.length ? `, 확인할 신호: ${d.flags.join(', ')}` : '')), card('결정', decide)))];
  },
  async dash() {
    const d = await api('/api/admin/dashboard'), pc = v => v == null ? '측정 전' : Math.round(v * 1000) / 10 + '%', M = { submit_rate: '수정 제출률', evidence_rate: '근거 첨부율', approval_rate: '승인율', revisit_rate: '재방문율', recurrence_rate: '오류 재발률' };
    return [$('div', { class: 'head' }, $('div', {}, $('h1', {}, d.critical ? `먼저 볼 것은 중대 제안 ${d.critical}건입니다` : '대기 중인 중대 제안이 없습니다'), $('p', {}, '운영 환경입니다. 표시되는 수치는 실제 저장된 데이터 기준입니다.')), $('a', { class: 'btn main', href: '#queue', style: 'text-decoration:none' }, '검토 큐 열기')),
      $('div', { class: 'kpis' }, [['검토 대기', d.waiting + '건', '가장 오래된 접수 ' + time(d.oldest)], ['고위험 신고', d.high_reports + '건', '사생활, 명예훼손'], ['오늘 게시', d.published_today + '건', `권리 미확인 출처 ${d.rights_unconfirmed}곳`], ['오늘 승인된 수정', d.approved_today + '건', `이의 제기 ${d.appeals}건 대기`]].map(([a, b, c]) => $('div', {}, $('span', {}, a), $('strong', {}, b), $('em', {}, c)))),
      $('div', { class: 'two' }, $('div', {}, card('먼저 처리할 제안', table(['심각도', '대상 문장', '유형', '근거', '접수'], d.top.map(s => [tag(...SEV[s.severity]), $('a', { href: `#queue/${s.id}` }, s.old_text), s.type_label, s.grades || '없음', time(s.created_at)]))), card('기사 처리 현황', table(['상태', '건수'], Object.entries(d.articles).map(([k, n]) => [ST[k] ?? k, n])))), card('실험 지표', table(['지표', '포인트', '대조'], [...Object.entries(M).map(([k, l]) => [l, pc(d.metrics.points[k]), pc(d.metrics.control[k])]), ['수정 소요 시간(중앙값)', ...['points', 'control'].map(c => d.metrics[c].median_fix_hours == null ? '측정 전' : d.metrics[c].median_fix_hours + '시간')]]), $('p', { class: 'sub', style: 'margin:12px 0 0' }, '목표 수치는 실험 전 합의가 필요합니다.')))];
  },
  async articles() {
    const [xs, srcs, aps] = await Promise.all([api('/api/articles?scope=all'), api('/api/admin/sources'), api('/api/admin/suggestions')]);
    const f = {}, inp = (k, l, el = $('input', { type: 'text', name: k })) => field(l, f[k] = el);
    const NEXT = { draft: ['submit'], in_review: ['publish', 'hold', 'reject'], held: ['resume'], published: ['retract'], corrected: ['retract'] }, L = { submit: '검토 요청', publish: '게시', hold: '보류', reject: '반려', resume: '검토 재개', retract: '철회' };
    const run = (a, k) => async () => { if (['publish', 'hold', 'reject', 'retract'].includes(k)) { if (k === 'publish') pub = { id: a.id }; else aui = { id: a.id, action: k }; await draw(); return; } await act(() => api(`/api/admin/articles/${a.id}/${k}`, {}), '처리했습니다.')(); };
    let panel = null;
    if (aui) {
      const a = xs.find(x => x.id === aui.id), r = $('textarea', { rows: 2, name: 'reason', placeholder: '사유 (필수)' });
      panel = card(`${L[aui.action]} 사유 — A-${a.id} ${a.title}`, field('사유 (필수)', r), $('div', { class: 'row', style: 'margin-top:12px' }, $('button', { class: 'btn main', onclick: act(async () => { if (!r.value.trim()) throw new Error('사유가 필요합니다.'); await api(`/api/admin/articles/${a.id}/${aui.action}`, { reason: r.value }); aui = null; }, '처리했습니다.') }, L[aui.action] + ' 기록'), $('button', { class: 'btn', onclick: () => { aui = null; draw(); } }, '취소')));
    }
    if (pub) {
      const pa = await api(`/api/articles/${pub.id}`), ck = { duplicate: '중복 기사가 아닙니다', source: '출처와 이용 범위를 확인했습니다', risk: '오류·위험 내용이 없습니다' }, boxes = {};
      const sts = pa.claims.map(c => [c, $('select', {}, opts({ unverified: '미확인', announced: '발표 확인', cross_checked: '교차 검증' })), c.status === 'corrected' ? 'unverified' : c.status]);
      const btn = $('button', { class: 'btn main', disabled: true, onclick: act(async () => { await api(`/api/admin/articles/${pa.id}/publish`, { checklist: Object.fromEntries(Object.entries(boxes).map(([k, e]) => [k, e.checked])), claim_status: Object.fromEntries(sts.map(([c, s]) => [c.id, s.value])) }); pub = null; }, '게시했습니다.') }, '게시하고 버전 기록');
      panel = card(`게시 확인 — A-${pa.id} ${pa.title}`, $('p', { class: 'sub' }, '게시 전 중복, 출처, 오류 위험을 확인하고 문장별 확인 상태를 지정합니다.'), sts.map(([c, s, v]) => { s.value = v; return $('div', { class: 'claim' }, `문장 ${c.seq}: ${c.text}`, field('확인 상태', s)); }), Object.entries(ck).map(([k, l]) => $('label', { class: 'ck' }, boxes[k] = $('input', { type: 'checkbox', name: k, onchange: () => btn.disabled = !Object.values(boxes).every(e => e.checked) }), l)), $('div', { class: 'row', style: 'margin-top:12px' }, btn, $('button', { class: 'btn', onclick: () => { pub = null; draw(); } }, '취소')));
    }
    let revertPanel = null;
    if (rv) {
      const s = aps.find(x => x.id === rv.id), r = $('textarea', { rows: 2, name: 'revert_reason', placeholder: '되돌림 사유 (필수)' });
      revertPanel = card(`승인 되돌림 — S-${rv.id}`, s && $('p', { class: 'sub' }, `A-${s.article_id} ${s.title}`), field('사유 (필수)', r), $('div', { class: 'row', style: 'margin-top:12px' }, $('button', { class: 'btn danger', onclick: act(async () => { if (!r.value.trim()) throw new Error('사유가 필요합니다.'); await api(`/api/admin/suggestions/${rv.id}/revert`, { reason: r.value }); rv = null; }, '승인을 되돌렸습니다.') }, '되돌림 기록'), $('button', { class: 'btn', onclick: () => { rv = null; draw(); } }, '취소')));
    }
    return [$('div', { class: 'head' }, $('div', {}, $('h1', {}, '기사'), $('p', {}, '등록, 검토 요청, 게시, 보류, 철회와 승인 되돌림을 처리합니다.'))), panel, revertPanel,
      $('div', { class: 'two' }, card('기사 목록', table(['번호', '제목', '출처', '언어', '상태', '버전', '작업'], xs.map(a => [`A-${a.id}`, $('a', { href: `#article/${a.id}` }, a.title), a.source, LANGNAME[a.lang] ?? a.lang, tag(ST[a.status] ?? a.status, a.status === 'corrected' ? 'blue' : a.status === 'published' ? 'green' : ''), a.version, $('div', { class: 'row' }, (NEXT[a.status] ?? []).map(k => $('button', { class: 'btn', onclick: run(a, k) }, L[k])))]))),
        card('기사 등록', (() => { const prefer = srcs.find(s => s.rights_confirmed && s.allow_display)?.id; const sel = $('select', { name: 'source_id' }, srcs.map(s => $('option', { value: s.id, selected: s.id === prefer }, `S-${s.id} ${s.name}${!s.rights_confirmed ? ' (권리 미확인)' : !s.allow_display ? ' (표시 권한 없음)' : ''}`))); const lang = $('select', { name: 'lang' }, opts({ ko: '한국어', en: '영어', zh: '중국어' })); const dt = $('input', { type: 'datetime-local', name: 'source_published_at' }); dt.value = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16); return [field('출처', f.source_id = sel), inp('source_url', '원문 링크 (http/https)', $('input', { type: 'url', placeholder: 'https://' })), inp('title', '제목'), field('언어', f.lang = lang), inp('topic', '주제'), inp('artist', '아티스트 (선택)'), inp('notes', '핵심 내용 (문장 단위, 원문 전문은 넣지 않습니다)', $('textarea', { rows: 4 })), field('원문 발행 시각', f.source_published_at = dt), $('button', { class: 'btn main', style: 'margin-top:14px', onclick: act(async () => { await api('/api/admin/articles', { source_id: Number(f.source_id.value), source_published_at: new Date(f.source_published_at.value || Date.now()).toISOString(), ...Object.fromEntries(['source_url', 'title', 'lang', 'topic', 'artist', 'notes'].map(k => [k, f[k].value])) }); ['source_url', 'title', 'topic', 'artist', 'notes'].forEach(k => f[k].value = ''); }, '초안을 만들었습니다.') }, 'AI 초안 만들기')]; })())),
      card('승인된 수정 되돌림', $('p', { class: 'sub' }, '승인된 제안을 되돌리면 문장이 이전 내용으로 돌아가고 포인트를 회수합니다. 이후 같은 문장이 다시 수정된 경우에는 자동 되돌림이 차단됩니다.'), table(['제안', '기사', '이전 문장', '새 문장', '상태', '작업'], aps.length ? aps.map(s => [`S-${s.id}`, $('a', { href: `#article/${s.article_id}` }, s.title), s.old_text, s.proposed_text, tag(ST[s.status], s.status === 'approved' ? 'green' : 'red'), s.status === 'approved' ? $('button', { class: 'btn danger', onclick: () => { rv = { id: s.id }; draw(); } }, '되돌림') : '처리됨']) : []))];
  },
  async points() {
    const [l, a, r] = await Promise.all([api('/api/admin/points'), api('/api/admin/audit'), api('/api/admin/reports')]), u = $('input', { type: 'number' }), n = $('input', { type: 'number' }), w = $('textarea', { rows: 2 }), req = crypto.randomUUID();
    return [$('div', { class: 'head' }, $('div', {}, $('h1', {}, '포인트 및 감사'), $('p', {}, '포인트는 현금 가치가 없으며 거래할 수 없습니다.')), $('button', { class: 'btn', onclick: act(() => api('/api/admin/points/confirm-due', {}), '기한이 지난 포인트를 확정했습니다.') }, '기한 지난 포인트 확정')),
      $('div', { class: 'two' }, $('div', {}, card('포인트 원장', table(['시각', '기여자', '항목', '제안', '예정', '확정', '사유'], l.map(x => [time(x.created_at), `C-${x.user_id}`, tag(KIND[x.kind], { award: 'amber', confirm: 'green', reverse: 'red', adjust: 'blue' }[x.kind]), x.suggestion_id ? `S-${x.suggestion_id}` : '없음', x.pending_delta, x.confirmed_delta, x.reason]))), card('감사 로그', table(['번호', '시각', '행위자', '행위', '대상', '해시'], a.rows.map(x => [x.id, time(x.created_at), x.actor, x.action, x.target, $('code', {}, x.hash.slice(0, 8))])))),
        $('div', {}, card('포인트 조정', field('기여자 번호', u), field('조정 값', n), field('사유 (필수)', w), $('button', { class: 'btn main', style: 'margin-top:14px', onclick: act(() => api('/api/admin/points/adjust', { user_id: Number(u.value), amount: Number(n.value), reason: w.value, request_id: req }), '조정을 기록했습니다.') }, '조정 기록')), card('기록 점검', a.check.ok ? [tag('정상', 'green'), ` 해시 연결 ${a.check.count}건 일치`] : [tag('이상', 'red'), ` ${a.check.broken_at}번 기록이 맞지 않습니다.`]),
          card('신고', $('ul', { class: 'hist' }, r.length ? r.map(x => $('li', {}, `${x.target_type === 'article' ? '기사 A' : '제안 S'}-${x.target_id}, ${x.detail}`, $('br'), x.status === 'open' ? $('button', { class: 'linkbtn', onclick: act(async () => { const t = prompt('처리 사유를 입력해 주세요.'); if (!t) throw new Error('사유가 필요합니다.'); await api(`/api/admin/reports/${x.id}/resolve`, { resolution: t }); }, '처리했습니다.') }, '처리하기') : $('span', { class: 'sub' }, '처리됨: ' + x.resolution))) : '접수된 신고가 없습니다.'))))];
  },
  async sources() {
    const xs = await api('/api/admin/sources');
    const name = $('input', { type: 'text', name: 'name' }), home = $('input', { type: 'url', name: 'home_url', placeholder: 'https://' });
    const box = (k, l) => { const e = $('input', { type: 'checkbox', name: k }); return [k, e, $('label', { class: 'ck' }, e, l)]; };
    const [rc, rcEl, rcL] = box('rights_confirmed', '이용 권리를 확인했습니다 (필수)'), [as, asEl, asL] = box('allow_search', '검색·색인 허용'), [ad, adEl, adL] = box('allow_display', '게시·표시 허용 (게시에 필요)'), [at, atEl, atL] = box('allow_training', '학습 허용 (기본 불가)'), [rp, rpEl, rpL] = box('related_party', '운영사와 이해관계가 있는 매체');
    return [$('div', { class: 'head' }, $('div', {}, $('h1', {}, '출처'), $('p', {}, '권리 근거가 없는 출처는 게시할 수 없습니다. 검색, 표시, 학습 허용을 따로 기록하고 학습은 기본 불가입니다.'))),
      $('div', { class: 'two' }, card('출처 목록', table(['번호', '출처', '권리', '허용 범위', '이해관계', '기사'], xs.map(s => [`S-${s.id}`, out(s.home_url, s.name), tag(s.rights_confirmed ? '권리 확인' : '권리 미확인', s.rights_confirmed ? 'green' : 'amber'), [s.allow_search && '검색', s.allow_display && '표시', s.allow_training && '학습'].filter(Boolean).join(', ') || '없음', s.related_party ? tag('이해관계', 'amber') : '없음', s.articles]))),
        card('출처 등록', field('출처 이름', name), field('홈 주소', home), rcL, asL, adL, atL, rpL, $('p', { class: 'sub' }, '학습 허용은 원칙적으로 불가이며, 별도 권리 확인이 있을 때만 켭니다.'), $('button', { class: 'btn main', style: 'margin-top:10px', onclick: act(async () => { await api('/api/admin/sources', { name: name.value, home_url: home.value, rights_confirmed: rcEl.checked, allow_search: asEl.checked, allow_display: adEl.checked, allow_training: atEl.checked, related_party: rpEl.checked }); name.value = ''; home.value = ''; [rcEl, asEl, adEl, atEl, rpEl].forEach(e => e.checked = false); }, '출처를 등록했습니다.') }, '출처 등록')))];
  },
  async reports() {
    const xs = await api('/api/admin/reports');
    return [$('div', { class: 'head' }, $('div', {}, $('h1', {}, '신고'), $('p', {}, '사생활, 명예훼손, 저작권, 어뷰징 신고를 확인하고 처리 사유를 남깁니다.'))),
      card('신고 목록', xs.length ? $('div', {}, xs.map(x => { const r = $('textarea', { rows: 2, placeholder: '처리 사유 (필수)' }), target = x.target_type === 'article' ? `#article/${x.target_id}` : `#queue/${x.target_id}`; return $('div', { class: 'rep' }, $('div', { class: 'row' }, tag(x.status === 'open' ? '대기' : '처리됨', x.status === 'open' ? 'red' : 'green'), tag(CAT[x.category] ?? x.category), $('a', { href: target }, x.target_type === 'article' ? `기사 A-${x.target_id}` : `제안 S-${x.target_id}`), $('span', { class: 'sub' }, time(x.created_at))), $('p', { style: 'margin:8px 0' }, x.detail), x.status === 'open' ? $('details', {}, $('summary', {}, '처리하기'), field('처리 사유 (필수)', r), $('button', { class: 'btn main', style: 'margin-top:8px', onclick: act(async () => { if (!r.value.trim()) throw new Error('처리 사유가 필요합니다.'); await api(`/api/admin/reports/${x.id}/resolve`, { resolution: r.value }); }, '처리했습니다.') }, '처리 기록')) : $('p', { class: 'sub' }, '처리 사유: ' + x.resolution)); })) : $('p', {}, '접수된 신고가 없습니다.'))];
  },
  async audit() {
    const a = await api('/api/admin/audit');
    return [$('div', { class: 'head' }, $('div', {}, $('h1', {}, '감사 로그'), $('p', {}, '모든 관리자 행위와 상태 변경은 수정·삭제할 수 없으며 해시로 연결됩니다.'))),
      card('기록 점검', a.check.ok ? [tag('정상', 'green'), ` 해시 연결 ${a.check.count}건 일치`] : [tag('이상', 'red'), ` ${a.check.broken_at}번 기록이 맞지 않습니다.`], $('p', { class: 'sub', style: 'margin:10px 0 0' }, '해시 연결은 기록 변조를 발견하기 위한 장치입니다. 운영에서는 외부 보관이 필요합니다.')),
      card('감사 로그', table(['번호', '시각', '행위자', '행위', '대상', '상세', '해시'], a.rows.map(x => [x.id, time(x.created_at), x.actor ?? '시스템', x.action, x.target, $('code', {}, x.detail), $('code', {}, x.hash.slice(0, 8))])))];
  },
  async users() {
    const [us, inq, set] = await Promise.all([api('/api/admin/users'), api('/api/admin/inquiries'), api('/api/admin/settings')]);
    const P = { base: '정정 지급', officialSource: 'A등급 근거 추가', typo: '오탈자 지급', dailyCap: '하루 상한', monthlyCap: '월 상한', dailySuggestions: '하루 제안 한도', holdDays: '포인트 확정 대기(일)', appealDays: '이의 제기 기한(일)', burstUsers: '동시 제출 신호 기준' };
    return [$('div', { class: 'head' }, $('div', {}, $('h1', {}, '구성원·설정'), $('p', {}, '구성원, 이용 정지, 포인트 정책, LLM 고객사 문의를 관리합니다.'))),
      $('div', { class: 'two' }, $('div', {}, card('구성원', table(['번호', '활동명', '역할', '실험 그룹', '상태', '제안/승인', '작업'], us.map(u => [`U-${u.id}`, u.handle, ROLE[u.role] ?? u.role, u.cohort === 'control' ? '대조' : '포인트', tag(u.status === 'active' ? '활성' : '정지', u.status === 'active' ? 'green' : 'red'), `${u.suggestions}/${u.approved}`, u.status === 'active' && me && u.id !== me.id ? (() => { const r = $('input', { type: 'text', placeholder: '정지 사유' }); return $('div', { class: 'row' }, r, $('button', { class: 'btn danger', onclick: act(async () => { if (!r.value.trim()) throw new Error('사유가 필요합니다.'); await api(`/api/admin/users/${u.id}/suspend`, { reason: r.value }); }, '이용을 정지했습니다.') }, '정지')); })() : '-']))),
        card('LLM 고객사 문의', inq.length ? $('ul', { class: 'hist' }, inq.map(x => $('li', {}, tag(PRODUCT[x.product] ?? x.product, 'blue'), ' ', tag((x.lang || '').toUpperCase()), ` ${x.company} · ${x.name}`, $('br'), emailLink(x.email), $('br'), x.message, $('br'), $('span', { class: 'sub' }, time(x.created_at))))) : $('p', {}, '접수된 LLM 고객사 문의가 없습니다. 고객사 페이지는 /LLMLab 입니다.'))),
        $('div', {}, card('포인트·기여 정책', table(['항목', '값'], Object.entries(set.policy).map(([k, v]) => [P[k] ?? k, v]))), card('업적 배지', table(['배지', '조건'], set.badges.map(b => [b.label, `${b.unit} ${b.goal}`]))), card('결정이 필요한 사항', $('ul', { class: 'hist' }, ['원문 이용 범위와 첫 시험에 쓸 출처', '참여 연령 (첫 실험 성인 권장)', '포인트 지급 값과 하루·월 상한', 'KPI 목표와 중단 기준', '신고된 글을 긴급 비공개할 담당자'].map(t => $('li', {}, t)))), card('고객사 페이지', $('p', { class: 'sub' }, 'LLM 사업자용 데이터 공급 안내 페이지입니다. 한국어, English, 中文를 지원하며 모바일과 웹뷰에서 열립니다.'), $('a', { class: 'btn', href: '/LLMLab', target: '_blank', rel: 'noopener', style: 'text-decoration:none' }, 'LLM 고객사 페이지 열기'))))];
  },
  async labkeys() {
    const { keys } = await api('/api/admin/lab/keys');
    const customer = $('input', { type: 'text', name: 'customer', maxlength: 80, required: true, placeholder: '예: 예시 LLM 주식회사', autocomplete: 'off' });
    const label = $('input', { type: 'text', name: 'label', maxlength: 80, placeholder: '예: 연동 시험용', autocomplete: 'off' });
    const days = $('select', { name: 'expires_in_days' }, [[30, '30일'], [90, '90일'], [180, '180일'], [365, '365일']].map(([v, l]) => $('option', { value: v, selected: v === 90 }, l)));
    const envSel = $('select', { name: 'environment' }, [['test', '시험 (anh_test_, 가상 데이터, 과금 없음)'], ['live', '실데이터 (anh_live_, 계약 고객만, 과금 집계)']].map(([v, l]) => $('option', { value: v }, l)));
    const tierSel = $('select', { name: 'tier' }, Object.entries(LAB_TIERS).map(([v, l]) => $('option', { value: v, selected: v === 'up_to_10m' }, l)));
    const overSel = $('select', { name: 'overage_policy' }, [['bill', '초과분 과금 (기본)'], ['block', '포함량 도달 시 차단']].map(([v, l]) => $('option', { value: v }, l)));
    const liveOnly = $('div', { class: 'row', hidden: true }, field('요금 구간 (고객사 계약)', tierSel), field('포함량 초과 시', overSel));
    envSel.addEventListener('change', () => { liveOnly.hidden = envSel.value !== 'live'; });
    const boxes = Object.entries(LAB_SCOPES).map(([v, l]) => { const c = $('input', { type: 'checkbox', name: 'scope', value: v, checked: v !== 'keys:manage' }); return $('label', { class: 'check' }, c, ' ', $('code', {}, v), ' ', l); });
    const issue = act(async () => {
      const scopes = boxes.map(l => l.querySelector('input')).filter(c => c.checked).map(c => c.value);
      const live = envSel.value === 'live';
      if (live && !confirm(`${customer.value.trim()}에 실데이터 키를 발급할까요? 이 키의 조회는 과금 집계에 들어갑니다.`)) throw new Error('발급을 취소했습니다.');
      const r = await api('/api/admin/lab/keys', { customer: customer.value.trim(), label: label.value.trim() || '기본 키', scopes, expires_in_days: Number(days.value), environment: envSel.value, ...(live ? { tier: tierSel.value, overage_policy: overSel.value } : {}) });
      labSecret = r; return r;
    }, r => `${r.environment === 'live' ? '실데이터' : '시험'} 키 ${r.id}를 발급했습니다. 아래에 한 번만 표시됩니다.`);
    const secretCard = labSecret && card(`방금 발급한 ${labSecret.environment === 'live' ? '실데이터' : '시험'} 키 (지금만 보입니다)`,
      $('p', { class: 'sub' }, `${labSecret.customer.name} · ${labSecret.label} · 만료 ${time(labSecret.expires_at)}. 서버에는 해시만 저장하므로 이 화면을 떠나면 다시 볼 수 없습니다. 고객사에 안전한 경로로 전달하세요.`),
      $('pre', { class: 'secret' }, $('code', {}, labSecret.secret)),
      $('div', { class: 'row' },
        $('button', { class: 'btn main', onclick: async e => { try { await navigator.clipboard.writeText(labSecret.secret); say('키를 복사했습니다.'); } catch { say('복사하지 못했습니다. 직접 선택해 복사해 주세요.'); } e.preventDefault(); } }, '복사'),
        $('button', { class: 'btn', onclick: () => { labSecret = null; draw(); } }, '닫기'),
        $('a', { href: '/LLMLab/sandbox', target: '_blank', rel: 'noopener noreferrer' }, '모의 시험 페이지에서 바로 써 보기')));
    const rows = keys.map(k => { const st = KEY_STATUS[k.status] ?? [k.status, '']; return [
      $('code', {}, k.id), k.environment === 'live' ? tag('실데이터', 'blue') : tag('시험'), `${k.customer.name} · ${LAB_TIERS[k.customer.tier] ?? k.customer.tier}`, k.label, $('code', {}, k.prefix + '…'), k.scopes.join(', '), tag(st[0], st[1]), time(k.expires_at), k.last_used_at ? time(k.last_used_at) : '없음',
      k.status === 'revoked' ? '' : $('button', { class: 'btn', onclick: act(() => { if (!confirm(`${k.customer.name}의 키 ${k.id}를 지금 해지할까요? 되돌릴 수 없습니다.`)) throw new Error('해지를 취소했습니다.'); return api(`/api/admin/lab/keys/${k.id}/revoke`, {}); }, `키 ${k.id}를 해지했습니다.`) }, '해지')]; });
    return [$('div', { class: 'head' }, $('div', {}, $('h1', {}, 'LLM Lab API 키'), $('p', {}, '고객사의 /api/v1 키를 발급합니다. 시험 키(anh_test_)는 가상 데이터만 돌려주고 과금하지 않습니다. 실데이터 키(anh_live_)는 게시된 검증 문장을 돌려주고 요금 구간의 분당 제한과 월 포함량으로 집계합니다. 고객사당 환경별 활성 키는 10개까지입니다.'))),
      secretCard,
      card('시험 키 발급', $('form', { class: 'form', onsubmit: e => { e.preventDefault(); issue(e); } },
        $('div', { class: 'row' }, field('고객사 이름 (같은 이름이면 같은 고객사로 묶입니다)', customer), field('키 라벨', label), field('환경', envSel), field('유효 기간', days)),
        liveOnly,
        $('div', { class: 'row' }, boxes),
        $('button', { class: 'btn main', type: 'submit' }, '키 발급'))),
      card('발급된 키', table(['키 ID', '환경', '고객사 · 구간', '라벨', '앞부분', '권한', '상태', '만료', '마지막 사용', ''], rows))];
  },
  async inquiries() {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(iqf)) if (v) qs.set(k, v);
    const xs = await api('/api/admin/inquiries' + (qs.size ? '?' + qs : ''));
    const pick = (k, label, options) => $('select', { 'aria-label': label, style: 'width:auto', onchange: e => { iqf[k] = e.target.value; draw(); } }, $('option', { value: '' }, label + ' 전체'), Object.entries(options).map(([v, l]) => $('option', { value: v, selected: iqf[k] === v }, l)));
    const search = $('input', { type: 'search', 'aria-label': '문의 검색', placeholder: '회사·이름·내용 검색', maxlength: 100, value: iqf.q, style: 'width:200px', onchange: e => { iqf.q = e.target.value.trim(); draw(); } });
    return [$('div', { class: 'head' }, $('div', {}, $('h1', {}, 'LLM 문의'), $('p', {}, 'LLM 고객사 문의를 조회하고 처리 상태를 기록합니다. 문의 내용은 관리자만 볼 수 있습니다.'))),
      $('div', { class: 'row', style: 'margin-bottom:14px' }, pick('status', '상태', { new: '신규', contacted: '연락됨', closed: '종료' }), pick('lang', '언어', { ko: '한국어', en: '영어', zh: '중국어' }), pick('product', '상품', PRODUCT), search, $('span', { class: 'sub' }, `${xs.length}건`)),
      xs.length ? $('div', {}, xs.map(x => {
        const cur = INQ_STATUS[x.status] ?? [x.status, ''];
        const st = $('select', { name: 'status', 'aria-label': `문의 I-${x.id} 상태` }, Object.entries(INQ_STATUS).map(([v, [l]]) => $('option', { value: v, selected: x.status === v }, l)));
        const note = $('input', { type: 'text', name: 'note', maxlength: 1000, placeholder: '예: 견적 회신함', title: '메모는 감사 로그에 남아 지울 수 없습니다. 개인정보는 적지 마세요.', style: 'min-width:180px;flex:1' });
        const btn = $('button', { class: 'btn main', style: 'align-self:flex-end', onclick: act(() => api(`/api/admin/inquiries/${x.id}/status`, { status: st.value, ...(note.value.trim() ? { note: note.value.trim() } : {}) }), r => `문의 I-${x.id} 상태를 "${(INQ_STATUS[r.status] ?? [r.status])[0]}"(으)로 저장했습니다.`) }, '상태 저장');
        /* 바뀐 것이 없으면 저장할 수 없다. 서버도 같은 요청을 거절한다 */
        const sync = () => { btn.disabled = st.value === x.status && !note.value.trim(); btn.title = btn.disabled ? '처리 상태를 바꾸거나 메모를 적으면 저장할 수 있습니다.' : ''; };
        st.addEventListener('change', sync); note.addEventListener('input', sync); sync();
        return card('', $('div', { class: 'row' }, tag(cur[0], cur[1]), tag(PRODUCT[x.product] ?? x.product, 'blue'), tag((x.lang || '').toUpperCase()), $('span', { class: 'sub' }, `I-${x.id} · ${time(x.created_at)}`)),
          $('h2', { style: 'margin:8px 0 4px' }, `${x.company} · ${x.name}`),
          $('p', { style: 'margin:0 0 8px' }, emailLink(x.email)),
          $('p', { style: 'white-space:pre-wrap;margin:0 0 12px' }, x.message),
          $('div', { class: 'row' }, field('처리 상태', st), field('처리 메모 (지울 수 없음, 개인정보 금지)', note), btn));
      })) : card('', '조건에 맞는 문의가 없습니다. 고객사 페이지는 /LLMLab 입니다.')];
  },
};
let seq = 0;
const HANDS = ['mia', 'jihun', 'yuki', 'reviewer1', 'admin1', 'admin2'];
async function draw() {
  const path = location.pathname.replace(/\/+$/, '') || '/', defPage = path === '/p/admin' ? 'dash' : path === '/login' ? 'login' : 'list';
  const n = ++seq, [name, id] = (location.hash.slice(1).split('?')[0] || defPage).split('/'), role = me?.role;
  const onAdminPage = ADMIN_PAGES.includes(name);
  const menu = [['list', '뉴스'], me && ['me', '내 기여'], role && ['queue', '검토 큐'], ...(role === 'admin' ? [['dash', '관리자 콘솔']] : []), !me && ['login', '이메일 로그인']].filter(Boolean);
  let v; try { v = await (V[name] && name !== 'reportBox' ? V[name] : V.list)(id && Number(id)); } catch (e) { v = [card('', e.message)]; }
  if (n !== seq) return;
  const who = $('select', { 'aria-label': '가상 계정', id: 'who', onchange: async e => { try { setUser(e.target.value ? await api('/api/dev/login', { handle: e.target.value }) : null); } catch (x) { say(x.message); } const r = me?.role; if (onAdminPage) { if (r === 'admin' || (r === 'reviewer' && name === 'queue')) draw(); else location.hash = r === 'reviewer' ? '#queue' : '#list'; } else if (name === 'article' || name === 'list') draw(); else if (location.hash === '#list') draw(); else location.hash = '#list'; } }, $('option', { value: '' }, '로그인 안 함'), HANDS.map(h => $('option', { value: h, selected: me?.handle === h }, h)));
  // 개발용 로그인은 로컬 서버에만 있다. 운영 주소에서는 선택기를 보이지 않는다.
  const dev = ['127.0.0.1', 'localhost'].includes(location.hostname);
  const adminShell = onAdminPage && (role === 'admin' || (role === 'reviewer' && name === 'queue'));
  if (adminShell) {
    const items = ADMIN_MENU.filter(([k]) => role === 'admin' || k === 'queue');
    const side = $('nav', { class: 'side', 'aria-label': '관리자 메뉴' }, $('b', {}, 'K-Verified'), $('small', {}, '뉴스 허브 관리자'), items.map(([k, l]) => $('a', { href: '#' + k, 'aria-current': name === k && 'page' }, $('span', {}, l), $('span', {}, ''))), $('div', { class: 'sidefoot' }, me && $('span', { class: 'sub' }, `${me.handle} · ${ROLE[role] ?? role}`), me && $('button', { class: 'linkbtn', style: 'color:#fff', onclick: logout }, '로그아웃'), dev && $('span', { class: 'sub' }, '비운영 가상 계정'), dev && who, $('a', { href: '#list', class: 'back' }, '팬 화면 보기')));
    const mainWrap = $('div', { class: 'shellmain' }, $('main', {}, v), $('footer', { class: 'foot' }, '운영 주체 베타랩스 (Betalabs Inc.) · ', $('a', { href: '/privacy' }, '개인정보 처리방침')));
    document.getElementById('app').replaceChildren($('div', { class: 'shell' }, side, mainWrap), msg);
    return;
  }
  const nav = $('nav', { 'aria-label': '주 메뉴' }, $('b', {}, 'K-Verified 뉴스 허브'), menu.map(([k, l]) => $('a', { href: '#' + k, 'aria-current': name === k && 'page' }, l)), $('a', { href: '/LLMLab' }, 'LLM 고객사'));
  const account = me ? $('span', { class: 'whoami' }, `${me.handle} · ${ROLE[role] ?? role}`, $('button', { class: 'linkbtn', style: 'color:#fff', onclick: logout }, '로그아웃')) : null;
  document.getElementById('app').replaceChildren($('header', { class: 'top' }, nav, $('div', { class: 'row' }, account, dev && '비운영 가상 계정', dev && who)), $('main', { class: 'plain' }, v), $('footer', { class: 'foot' }, '운영 주체 베타랩스 (Betalabs Inc.) · ', $('a', { href: '/privacy' }, '개인정보 처리방침')), msg);
}
addEventListener('hashchange', () => { sel = null; msg.textContent = ''; draw().then(() => scrollTo(0, 0)); });
types = await api('/api/types'); draw();
