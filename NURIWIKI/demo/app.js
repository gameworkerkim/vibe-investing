/* NuriWiki Demo · app. 정적 모의. 외부 의존 없음. */
(() => {
'use strict';
const D = window.NW_DATA;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const view = $('#view');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => Number(n || 0).toLocaleString('ko-KR');
const today = () => new Date().toISOString().slice(0, 10);
const KEY = 'nw_demo_v1';

/* ---------- 누리 AI · pixel art (별 + 물음표) ---------- */
const PIX = {
  nuri:{ w:17, pal:{ q:'#4A86C5', Y:'#E8A317', y:'#FFD966', k:'#1B1A2E', p:'#FFB3C7' }, rows:['......qqqq.......','.....q....q......','..........q......','.........q.......','........q........','........q........','........Y........','.......YyY.......','.......YyY.......','......YyyyY......','YYYYYYYyyyYYYYYYY','.YyyyyyyyyyyyyyY.','..YyyykyyykyyyY..','...YyykyyykyyY...','...YypyyyyypyY...','....YyyyYyyyY....','....YyyyyyyyY....','...YyyyYYYyyyY...','..YyyYY...YYyyY..','..YYY.......YYY..'] },
  nuriface:{ w:9, pal:{ q:'#4A86C5', Y:'#E8A317', y:'#FFD966', k:'#1B1A2E' }, rows:['....q....','....Y....','...YyY...','YYYyyyYYY','.YykykyY.','..YyyyY..','.YYy.yYY.'] },
  user:{ w:12, pal:{ h:'#6B4A2B', f:'#FFE0C2', k:'#1B1A2E', p:'#FFB3C7', s:'#FF7FB0', b:'#4A86C5' }, rows:['...hhhhhh...','..hhhhhhhh..','..hhffffhh..','..hffffffh..','..hfkffkfh..','..hffffffh..','..hfpffpfh..','...ffffff...','....ffff....','...ssssss...','..sssssssss.','.fssssssssf.','.fssssssssf.','..ssssssss..','...bbbbbb...','...bb..bb...','...bb..bb...','..kkk..kkk..'] },
  earth:{ w:12, pal:{ b:'#5BA3E6', g:'#7FD37F' }, rows:['....bbbb....','..bbggbbbb..','.bbgggbbbbb.','.bbbggbbgbb.','bbbbbbbgggbb','bbbbbbbggbbb','bbggbbbbbbbb','bbgggbbbbbbb','.bbggbbbgbb.','.bbbbbbgggb.','..bbbbbbbb..','....bbbb....'] },
};
function pix(name, sc){ const m = PIX[name]; let out = ''; m.rows.forEach((r, y) => { for (let x = 0; x < m.w; x++) { const c = r[x]; if (c && c !== '.') out += `<rect x="${x}" y="${y}" width="1" height="1" fill="${m.pal[c]}"/>`; } }); return `<svg class="px" xmlns="http://www.w3.org/2000/svg" width="${m.w * sc}" height="${m.rows.length * sc}" viewBox="0 0 ${m.w} ${m.rows.length}" shape-rendering="crispEdges" aria-hidden="true">${out}</svg>`; }
const NURI = {
  hello:'안녕, 나는 누리 AI야. 알파 센타우리에서 지구가 궁금해서 왔어. 오늘은 무엇을 알려줄래?',
  back:n => `다시 왔구나, 지구인 ${n}. 오늘은 무엇을 알려줄래?`,
  empty:'이 칸은 아직 몰라. 출처와 함께 알려줄래?',
  wrong:'내가 쓴 초안이 틀렸나 봐. 맞는 값을 골라 줄래?',
  hint:'음, 그건 이전 공지의 날짜야. 새 공지를 다시 볼래? 나도 같이 볼게.',
  gradeA:'이 출처는 지구인들이 공식이라고 부르는 거구나. 기록할게.',
  done:'고마워. 알파 센타우리에 보낼 기록이 하나 늘었어.',
  nores:'지구에 이런 이름이 있구나. 아직 내 노트엔 없어. 등재 신청할래?',
  mission:'오늘도 지구 연구 도와줄래? 출석만 해도 100 P야.',
  crew:'네가 부른 친구들이 한 팀이 됐어. 같이 하면 더 많이 모여.',
  join:n => `반가워, 지구인 ${n}. 네 방을 꾸며 줄게.`,
  room:k => k ? `배지가 ${k}개나 있네!` : '방이 아직 비었네. 같이 꾸며 볼까?',
  doc:k => k ? `이 문서엔 내가 모르는 칸이 ${k}개 있어. 알려줄래?` : '이 문서는 다 아는 것 같아. 틀린 게 있으면 알려줄래?',
};
const nuriLine = t => `<div class="nuriline">${pix('nuriface', 2)}<span>${esc(t)}</span></div>`;
const dcls = d => d[0] === '▲' ? 'up' : d[0] === '▼' ? 'dn' : d === 'NEW' ? 'nw' : 'eq';
function obsRoom(h, sc, say){
  const big = h > 140;
  return `<div class="scene" style="height:${h}px"><span class="lab">누리의 관측실</span><span class="win" style="left:${big ? 16 : 10}px;top:${big ? 12 : 20}px;width:${big ? 64 : 42}px;height:${big ? 46 : 30}px"><span class="earth">${pix('earth', big ? 2 : 1)}</span></span><span class="bk" style="right:${big ? 12 : 8}px;${big ? 'bottom:54px;width:58px;height:34px' : 'top:30px;width:34px;height:24px'}"><i></i><i></i><i></i><i></i>${big ? '<i></i>' : ''}</span>${big ? '<span class="desk" style="right:84px;bottom:40px;width:50px;height:10px"></span>' : ''}${say ? `<span class="say" style="left:${big ? 98 : 40}px;top:${big ? 30 : 8}px">${esc(say)}</span>` : ''}<span style="left:${big ? 28 : 34}px;bottom:${big ? 14 : 10}px">${pix('nuri', sc)}</span></div>`;
}
function userRoom(t, badges, who, flag, h = 200){
  const k = badges.length;
  return `<div class="scene" data-t="${esc(t)}" style="height:${h}px"><span class="lab">${esc(who)}의 방</span><span class="win" style="left:22px;top:20px;width:64px;height:48px"><span class="earth">${pix('earth', 2)}</span></span>${[0, 1, 2].map(i => `<span class="frm ${badges[i] ? '' : 'ghost'}" style="left:${120 + i * 36}px;top:18px" title="${esc(badges[i] || '빈 액자')}">${badges[i] ? badgeIcon(badges[i]) : '?'}</span>`).join('')}<span class="bk" style="right:16px;top:40px;width:70px;height:40px"><i></i><i></i><i></i><i></i><i></i></span><span class="bed" style="right:24px;bottom:30px;width:96px;height:44px"></span><span class="rug" style="left:60px;bottom:14px;width:120px;height:36px"></span><span class="desk" style="left:30px;bottom:58px;width:70px;height:12px"></span><span class="flag" data-f="${esc(flag)}" style="right:130px;bottom:22px;height:60px"></span><span class="say" style="left:110px;bottom:98px">${esc(NURI.room(k))}</span><span style="left:112px;bottom:28px">${pix('nuri', 3)}</span><span style="left:176px;bottom:36px">${pix('user', 3)}</span></div>`;
}
function askBar(){ return `<form class="ask mt" data-ask><input name="q" placeholder="○○" aria-label="무엇에 대해 알려줄까요" autocomplete="off" maxlength="30"><span class="tail">에 대해서 알려줄래?</span><button class="btn sm primary">물어보기</button></form>`; }
function bindAsk(){ $$('[data-ask]').forEach(f => f.onsubmit = e => { e.preventDefault(); const q = f.q.value.trim(); if (!q) { toast('이름을 넣어 줄래? 예: 루메'); return; } go('/search?q=' + encodeURIComponent(q)); }); }
function nuriCard(){ return `<section class="card"><div class="obs">${obsRoom(124, 3, '')}<div class="bubble"><div class="who">누리 AI</div>${esc(S.nick ? NURI.back(nick()) : NURI.hello)}</div></div>${askBar()}<p class="tiny mt">인물·작품·단체 이름을 넣으면 누리가 아는 것(검증됨)과 모르는 것(빈 칸)을 나눠 보여 줘. 캐릭터 "누리 AI"와 알파 센타우리 설정은 허구이고, 사실은 사람이 출처로 확인합니다.</p></section>`; }

/* ---------- state ---------- */
const DEF = { nick:'', skin:'', roomTheme:'day', pts:3200, pending:0, badges:['첫 의견'], quests:{}, judged:{}, props:[], talk:{}, drafts:{}, att:{ date:'', streak:3 }, missions:{ date:'', done:[] }, overrides:{}, hist:{}, changes:[], invitesLeft:3, pub:'all', reads:0, crew:null, mtab:'daily', claimed:[] };
let S = load();
function load(){ try { return Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { return { ...DEF }; } }
function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }
const level = () => Math.min(10, 1 + Math.floor(S.pts / 2000));
const nick = () => S.nick || '손님';
function crew(){ if (!S.crew) { S.crew = D.CREW_SEED.map(m => ({ ...m })); save(); } return S.crew; }
const crewScore = () => S.pts + crew().reduce((a, m) => a + m.pts, 0);
const myTeam = () => ({ id:'me', name:`${nick()}의 크루`, flag:'★', members:1 + crew().length, score:crewScore(), leader:nick(), invites:crew().filter(m => m.state === 'accepted').length, mine:true });
const TEAM_MAP = { t1:2, t2:0, t3:4, t4:1 };
const crewOf = u => u ? D.CREW_LB[TEAM_MAP[u.team]] : myTeam();
function stat(key){
  const c = crew();
  switch (key) {
    case 'judged': return Object.keys(S.judged).length;
    case 'accepted': return S.props.filter(p => p.status === '승인').length;
    case 'filled': return S.props.filter(p => !p.before).length;
    case 'crewAtt': return 1 + c.filter(m => m.att).length;
    case 'quests': return Object.keys(S.quests).length;
    case 'crewScore': return crewScore();
    case 'validInvites': return c.filter(m => m.state === 'accepted').length;
  } return 0;
}

/* ---------- ui helpers ---------- */
let toastT;
function toast(msg){ const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }
function award(n, why, pendingOnly){
  if (pendingOnly) S.pending += n; else S.pts += n;
  save(); toast(`+${fmt(n)} P · ${why}${pendingOnly ? ' (7일 보류)' : ''} · 예시`);
  renderSides();
}
function sheet(title, html, after){
  /* security-ok: static demo template; dynamic values pass esc() */ const sh = $('#sheet'); $('#sheettitle').textContent = title; $('#sheetbody').innerHTML = html; sh.hidden = false;
  document.body.style.overflow = 'hidden';
  setTimeout(() => { const f = $('#sheetbody [autofocus], #sheettitle'); f && f.focus({ preventScroll:true }); }, 30);
  after && after($('#sheetbody'));
}
function closeSheet(){ const sh = $('#sheet'); if (sh.hidden) return; sh.hidden = true; document.body.style.overflow = ''; }
$('#sheet').addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

function tagSt(c){
  const st = c.st; if (st === 'verified') return '<span class="tag verified">검증됨</span>';
  if (st === 'official') return '<span class="tag official">공식 계정 연동</span>';
  if (st === 'rookie') return '<span class="tag rookie">루키 · 본인 제공</span>';
  const m = (c.src || '').match(/AI 초안 · (\w+)/); return `<span class="tag ai">AI 초안${m ? ' · ' + esc(m[1]) : ''}</span>`;
}
const tagGr = g => g === 'A' ? '<span class="tag gA">A 공식</span>' : g === 'B' ? '<span class="tag gB">B 독립</span>' : '<span class="tag gN">근거 없음</span>';
const leagueTag = l => l === 'official' ? '<span class="tag official">공식</span>' : l === 'verified' ? '<span class="tag verified">정식</span>' : '<span class="tag rookie">루키</span>';
const ent = slug => D.E.find(e => e.slug === slug);
function claimsOf(e){ return e.claims.map(c => { const o = S.overrides[e.slug + '|' + c.f]; return o ? { ...c, ...o } : c; }); }
const link = (href, text, cls = '') => `<a href="${href}" class="${cls}">${text}</a>`;

/* ---------- router ---------- */
function parse(){
  const h = location.hash.replace(/^#\/?/, '') || 'home';
  const [path, qs] = h.split('?'); const q = Object.fromEntries(new URLSearchParams(qs || ''));
  return { parts: path.split('/').map(decodeURIComponent), q };
}
function go(h){ location.hash = h; }
window.addEventListener('hashchange', route);

function route(){
  closeSheet();
  const { parts, q } = parse(); const [p0, p1, p2, p3] = parts;
  let tab = p0;
  if (p0 === 'home' || p0 === '') renderHome();
  else if (p0 === 'search') { renderSearch(q.q || ''); tab = 'feed'; }
  else if (p0 === 'dir') { renderDir(q); tab = 'feed'; }
  else if (p0 === 'e' && p1) { const e = ent(p1); if (!e) return renderMissing(); if (p2 === 'edit' && p3) { renderEntity(e, 'facts'); openEditor(e, p3); } else if (p2 === 'talk') renderEntity(e, 'talk'); else renderEntity(e, q.tab || 'facts'); tab = ''; }
  else if (p0 === 'me') renderMe(p1 || 'room');
  else if (p0 === 'quests') renderQuests();
  else if (p0 === 'join') { renderJoin(q); tab = ''; }
  else if (p0 === 'claim') { renderClaim(); tab = ''; }
  else if (p0 === 'report') { renderReport(); tab = ''; }
  else if (p0 === 'feed') renderFeed();
  else if (p0 === 'review') { renderReview(); tab = ''; }
  else if (p0 === 'propose') renderPropose();
  else if (p0 === 'u' && p1) { renderUser(p1); tab = ''; }
  else if (p0 === 'random') { const e = D.E[Math.floor(Math.random() * D.E.length)]; return go(`/e/${e.slug}`); }
  else renderMissing();
  $$('.tabs a, .vtabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
  renderSides();
  if (!route.first) { view.focus({ preventScroll:true }); } route.first = false;
  window.scrollTo({ top:0, behavior:'instant' });
}
route.first = true;

/* ---------- shared blocks ---------- */
function missionState(){
  if (S.missions.date !== today()) { S.missions = { date: today(), done: [] }; save(); }
  return S.missions.done;
}
function doneMission(id){ const d = missionState(); if (!d.includes(id)) { d.push(id); save(); const m = D.MISSIONS.find(x => x.id === id); if (m && m.reward) award(m.reward, m.name, true); } }
function streakHtml(){
  const n = S.att.streak % 7 || (S.att.streak ? 7 : 0);
  return `<div class="streak"><div class="row between"><b>연속 출석 <span class="num">${S.att.streak}일</span></b><span class="tiny">7일마다 +500 P</span></div><div class="dots">${[1,2,3,4,5,6,7].map(i => `<i class="${i <= n ? 'on' : ''}">${i <= n ? '✓' : i}</i>`).join('')}</div></div>`;
}
function missionRow(m, kind){
  const done = kind === 'daily' ? missionState().includes(m.id) : stat(m.key) >= m.goal;
  const prog = kind === 'daily' ? '' : `<div class="progress sm"><i style="width:${Math.min(100, stat(m.key) / m.goal * 100)}%"></i></div><div class="tiny">${fmt(Math.min(stat(m.key), m.goal))} / ${fmt(m.goal)}${m.badge ? ' · 배지 「' + m.badge + '」' : ''}</div>`;
  const claimed = S.claimed.includes(m.id);
  const btn = done ? (claimed ? '<span class="tag verified">받음</span>' : (kind === 'daily' ? '<span class="tag verified">완료</span>' : `<button class="btn sm primary" data-claim="${m.id}">받기</button>`)) : (m.crew ? '<span class="tag prem">크루</span>' : (kind === 'daily' && m.id === 'invite' ? '<a class="btn sm ghost" href="#/me/crew">초대</a>' : '<span class="tag ai">진행</span>'));
  return `<li class="mrow ${done ? 'done' : ''}"><div><b>${esc(m.name)}</b>${m.crew ? ' <span class="tiny">크루 미션</span>' : ''}<div class="small">${esc(m.desc)}</div>${prog}</div><div class="r"><div class="big num">${m.reward ? '+' + fmt(m.reward) : '퀘스트'}<small>${m.reward ? ' P' : ''}</small></div>${btn}</div></li>`;
}
function missionsHtml(){
  const tab = S.mtab || 'daily';
  const list = tab === 'daily' ? D.MISSIONS : tab === 'weekly' ? D.MISSIONS_WEEKLY : D.MISSIONS_SEASON;
  const doneN = tab === 'daily' ? missionState().length : list.filter(m => stat(m.key) >= m.goal).length;
  const sum = list.reduce((a, m) => a + m.reward, 0);
  return `<div class="card board" id="board"><div class="row between"><h2><span class="ico ico-star"></span>미션 보드</h2><span class="tiny">오늘 받을 수 있는 최대 <b class="pts">${fmt(D.MISSIONS.reduce((a, m) => a + m.reward, 0))} P</b></span></div>
    ${nuriLine(NURI.mission)}
    ${streakHtml()}
    <div class="btabs">${[['daily', '일일'], ['weekly', '주간'], ['season', '시즌']].map(([k, n]) => `<button data-mtab="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div class="row between small"><span>${doneN} / ${list.length} 완료</span><span>합계 <b class="pts num">${fmt(sum)} P</b></span></div>
    <ul class="mlist">${list.map(m => missionRow(m, tab)).join('')}</ul>
    <p class="tiny mt">숫자는 예시. 소액 보상은 7일 보류 뒤 확정, 일일 합계 상한 3,000 P. 크루 미션은 내가 초대한 사람들과 함께 셉니다. 포인트는 현금이 아니고 환급되지 않습니다.</p></div>`;
}
function bindBoard(){
  $$('[data-mtab]').forEach(b => b.onclick = () => { S.mtab = b.dataset.mtab; save(); const el = $('#board'); el && (el.outerHTML = missionsHtml()); bindBoard(); });
  $$('[data-claim]').forEach(b => b.onclick = () => { const id = b.dataset.claim; const m = [...D.MISSIONS_WEEKLY, ...D.MISSIONS_SEASON].find(x => x.id === id); if (!m || S.claimed.includes(id)) return; S.claimed.push(id); if (m.badge && !S.badges.includes(m.badge)) S.badges.push(m.badge); save(); award(m.reward, m.name, true); const el = $('#board'); el && (el.outerHTML = missionsHtml()); bindBoard(); });
}
function questCard(qu){
  const done = !!S.quests[qu.id];
  return `<div class="quest ${done ? 'done' : ''}"><div class="t">${esc(qu.title)}</div><div class="small">${esc(qu.type)} · ${esc(qu.desc)}</div><div class="r"><div class="pts num">+${fmt(qu.reward)} P</div>${done ? '<span class="tag verified">완료</span>' : `<a class="btn sm" href="#/e/${qu.e}?f=${encodeURIComponent(qu.f)}">가기</a>`}</div></div>`;
}
function hotItem(h){ return `<a href="#/e/${h.e}?f=${encodeURIComponent(h.f)}"><b>${esc(h.t)}</b><div class="s">${esc(h.s)}</div><div class="tiny">${esc(h.by)} · ${esc(h.model)} · 원문 링크</div></a>`; }
function changeItem(c){ const e = ent(c.e); return `<div class="chg"><div class="row between"><b>${esc(e ? e.name : c.e)} · ${esc(c.f)}</b><span class="tiny">${esc(c.t)}</span></div><div class="d"><span class="strike">${esc(c.from)}</span> → <b>${esc(c.to)}</b> ${tagGr(c.gr)} ${tagSt({ st:c.st, src:'' })}</div><div class="tiny">기여 ${esc(c.who)}</div></div>`; }
const allChanges = () => [...S.changes, ...D.CHANGES];

/* ---------- D0 home ---------- */
function renderHome(){
  // attendance
  if (S.att.date !== today()) { S.att.date = today(); S.att.streak += 1; save(); setTimeout(() => { doneMission('att'); }, 600); }
  const qs = D.QUESTS.slice(0, 3);
  /* security-ok: static demo template; dynamic values pass esc() */ view.innerHTML = `
  ${nuriCard()}
  <section class="card"><div class="row between"><h2>누리가 틀린 것 같아 <span class="tiny">오류 수정 체험</span></h2><span class="lvl">Lv.${level()}</span></div>
    <p class="small">AI가 쓴 초안을 출처로 고치면 포인트와 배지가 쌓입니다. 보유 <b class="pts num">${fmt(S.pts)} P</b>${S.pending ? ` · 보류 ${fmt(S.pending)} P` : ''}</p>
    <div class="row mt"><a class="btn primary" href="#/e/lume?f=${encodeURIComponent('서울 공연 날짜')}">오류 수정 체험하기 · 1,000 P</a><a class="btn ghost" href="#/random"><span class="ico ico-random"></span>아무 방이나 놀러가기</a></div></section>
  ${missionsHtml()}
  <section class="card"><h2><span class="ico ico-star"></span>오늘의 퀘스트 <span class="tiny">시즌 1 · K-POP 신인 사전</span></h2>${qs.map(questCard).join('')}<a class="btn ghost wide" href="#/quests">퀘스트 전체 보기</a></section>
  <section class="card"><h2><span class="ico ico-fact"></span>방금 고쳐진 사실</h2>${allChanges().slice(0, 5).map(changeItem).join('')}<a class="btn ghost wide mt" href="#/feed">더 보기</a></section>
  <section class="card"><h2><span class="ico ico-flag"></span>내 크루 <span class="tiny">초대한 사람이 곧 팀</span></h2>${crewCard()}</section>
  <section class="card plain"><div class="row between"><span class="small">이 항목의 당사자이신가요?</span><span class="row"><a class="btn sm ghost" href="input-demo.html">입력기 데모</a><a class="btn sm" href="#/claim">등재·정정 신청</a></span></div></section>`;
  bindBoard(); bindAsk();
}
function crewCard(){
  const t = myTeam(); const rank = crewRank();
  return `<div class="row between"><div><b>${t.flag} ${esc(t.name)}</b> <span class="small">${t.members}명 · 유효 초대 ${t.invites}</span></div><div class="right"><div class="pts num">${fmt(t.score)} P</div><div class="tiny">크루 보드 ${rank}위</div></div></div>
    <div class="crewrow mt">${[{ h:nick(), state:'accepted', me:true }, ...crew()].map(m => `<span class="av ${m.state}" title="${esc(m.h)}">${esc(m.h.slice(0, 2))}</span>`).join('')}<a class="av add" href="#/me/crew" aria-label="크루에 초대">＋</a></div>
    <div class="small mt">${D.CREW_QUESTS[0].title} · ${D.CREW_QUESTS[0].done}/${D.CREW_QUESTS[0].goal}</div><div class="progress sm"><i style="width:${D.CREW_QUESTS[0].done / D.CREW_QUESTS[0].goal * 100}%"></i></div>
    <div class="row mt"><a class="btn sm primary" href="#/me/crew">크루 보기</a><a class="btn sm ghost" href="#/quests">크루 퀘스트</a></div>${nuriLine(NURI.crew)}`;
}
function crewBoard(){ return [...D.CREW_LB, myTeam()].sort((a, b) => b.score - a.score); }
function crewRank(){ return crewBoard().findIndex(t => t.mine) + 1; }

/* ---------- D1 search / dir ---------- */
function searchAll(q){
  q = q.trim().toLowerCase(); if (!q) return { ents:[], claims:[], srcs:[] };
  const ents = D.E.filter(e => (e.name + e.sub + e.cat).toLowerCase().includes(q));
  const claims = []; const srcs = new Map();
  D.E.forEach(e => claimsOf(e).forEach(c => { if ((c.f + ' ' + c.v).toLowerCase().includes(q)) claims.push({ e, c }); if (c.src && c.src.toLowerCase().includes(q)) srcs.set(c.src, (srcs.get(c.src) || 0) + 1); }));
  return { ents, claims: claims.slice(0, 8), srcs: [...srcs].slice(0, 5) };
}
function entRow(e){ return `<a href="#/e/${e.slug}"><div class="row between"><b>${esc(e.name)}</b>${leagueTag(e.league)}</div><div class="small">${esc(e.cat)} · ${esc(e.sub)}</div></a>`; }
function renderSearch(q){
  const r = searchAll(q);
  const prem = r.ents.filter(e => e.premium), norm = r.ents.filter(e => !e.premium);
  /* security-ok: static demo template; dynamic values pass esc() */ view.innerHTML = `<section class="card"><h1 class="px">검색</h1><form class="row mt" id="sform"><input class="in" name="q" value="${esc(q)}" placeholder="○○에 대해서 알려줄래?" autofocus aria-label="검색어"><button class="btn primary">찾기</button></form>
    <div class="filters"><a class="btn sm ghost" href="#/dir">범주 디렉터리</a></div>
    ${q ? `${prem.length ? `<div class="premzone"><div class="row between"><span class="tag prem">프리미엄</span><span class="tiny">노출만 삽니다 · 사실 판정·AI 공급과 무관</span></div><div class="sres">${prem.map(entRow).join('')}</div></div>` : ''}
    <div class="sres">${norm.map(entRow).join('') || `<div class="empty"><div style="display:inline-block">${pix('nuri', 3)}</div><div class="small mt">${esc(NURI.nores)}</div><a class="btn sm mt" href="#/claim">이 항목 등재 신청하기</a></div>`}</div>
    ${r.claims.length ? `<h2 class="mt">속성</h2><div class="sres">${r.claims.map(({ e, c }) => `<a href="#/e/${e.slug}?f=${encodeURIComponent(c.f)}"><div class="row between"><span><b>${esc(e.name)}</b> · ${esc(c.f)}</span>${tagSt(c)}</div><div class="small">${esc(c.v || '(빈 값)')}</div></a>`).join('')}</div>` : ''}
    ${r.srcs.length ? `<h2 class="mt">출처</h2><ul class="list">${r.srcs.map(([s, n]) => `<li class="row between"><span>${esc(s)}</span><span class="tiny">${n}건</span></li>`).join('')}</ul>` : ''}
    <p class="tiny mt">정렬: 검증 수준 → 최근 갱신 → 이름순. 동명이인은 생년·분야 꼬리표로 구분합니다.</p>` : '<p class="small mt">예: 루메, 공연 날짜, 영업시간, 주최사 공지</p>'}</section>`;
  $('#sform').addEventListener('submit', e => { e.preventDefault(); go('/search?q=' + encodeURIComponent(e.target.q.value)); });
}
function renderDir(q){
  const cat = q.cat || '전체', lg = q.league || '전체';
  const cats = ['전체', '인물', '기업·단체', '장소', '작품·공연', '공직'];
  const lgs = [['전체', '전체'], ['rookie', '루키'], ['verified', '정식'], ['official', '공식']];
  let list = D.E.filter(e => (cat === '전체' || e.cat === cat) && (lg === '전체' || e.league === lg));
  const order = { official:0, verified:1, rookie:2 }; list.sort((a, b) => order[a.league] - order[b.league] || a.name.localeCompare(b.name, 'ko'));
  const prem = list.filter(e => e.premium); list = list.filter(e => !e.premium);
  /* security-ok: static demo template; dynamic values pass esc() */ view.innerHTML = `<section class="card"><h1 class="px">범주 디렉터리</h1>
    <div class="filters">${cats.map(c => `<button data-cat="${c}" class="${c === cat ? 'on' : ''}">${c}</button>`).join('')}</div>
    <div class="filters">${lgs.map(([v, n]) => `<button data-lg="${v}" class="${v === lg ? 'on' : ''}">${n} 리그</button>`).join('')}</div>
    ${prem.length ? `<div class="premzone"><span class="tag prem">프리미엄</span> <span class="tiny">라벨이 붙은 상단 구역에만 들어갑니다</span><div class="sres">${prem.map(entRow).join('')}</div></div>` : ''}
    <div class="sres">${list.map(entRow).join('') || `<div class="empty"><span class="ico ico-search"></span>이 범주는 비어 있어요.${cat === '공직' ? '<br><span class="tiny">공직 항목은 선거일 100일 전부터 유료 노출이 정지됩니다.</span>' : ''}</div>`}</div></section>`;
  $$('[data-cat]').forEach(b => b.onclick = () => go(`/dir?cat=${encodeURIComponent(b.dataset.cat)}&league=${lg}`));
  $$('[data-lg]').forEach(b => b.onclick = () => go(`/dir?cat=${encodeURIComponent(cat)}&league=${b.dataset.lg}`));
}

/* ---------- D2 entity ---------- */
function renderEntity(e, tab){
  const cs = claimsOf(e); const groups = [...new Set(cs.map(c => c.g))];
  const { q } = parse(); const focusF = q.f;
  const tabs = [['facts', '사실', 'ico-fact'], ['sources', '근거', 'ico-src'], ['history', '역사', 'ico-hist'], ['talk', '의견', 'ico-talk']];
  let body = '';
  const emptyN = cs.filter(c => c.empty).length;
  if (tab === 'facts') body = `<div class="bubble doc">${pix('nuri', 2)}<div><div class="who">누리 AI</div>${esc(NURI.doc(emptyN))}</div></div><div class="jump">${groups.map(g => `<a href="#g-${esc(g)}" data-jump="${esc(g)}">${esc(g)}</a>`).join('')}</div>` + groups.map(g => `<h3 id="g-${esc(g)}" class="mb">${esc(g)}</h3>` + cs.filter(c => c.g === g).map(c => claimCard(e, c, focusF === c.f)).join('')).join('') +
    `<div class="card plain mt"><h3>함께 언급된 항목</h3><div class="sres">${related(e).map(entRow).join('')}</div></div>`;
  else if (tab === 'sources') body = `<ul class="list">${cs.filter(c => c.src).map(c => `<li><div class="row between"><b>${esc(c.f)}</b>${c.gr ? tagGr(c.gr) : tagGr(null)}</div><div class="small">${esc(c.src)}</div>${c.url ? `<div class="tiny">원문 위치: ${esc(c.url)}</div>` : ''}<div class="tiny">${c.va ? '검수 ' + c.va : '미검수'}${c.vu ? ' · 유효 ' + c.vu : ''}</div></li>`).join('')}</ul><p class="tiny mt">A 공식 = 당사자 발표, B 독립 = 독립 보도·기록. 커뮤니티·익명 글은 근거로 쓰지 않습니다.</p>`;
  else if (tab === 'history') {
    const keys = Object.keys({ ...D.HISTORY, ...S.hist }).filter(k => k.startsWith(e.slug + '|'));
    body = keys.length ? keys.map(k => { const items = [...(S.hist[k] || []), ...(D.HISTORY[k] || [])]; return `<h3 class="mb">${esc(k.split('|')[1])}</h3><ul class="timeline">${items.map(it => `<li class="${/AI 초안/.test(it.who) ? 'ai' : ''}"><b>v${it.ver}</b> ${esc(it.v)}<div class="tiny">${esc(it.who)} · ${esc(it.when)}${it.note ? ' · ' + esc(it.note) : ''}</div></li>`).join('')}</ul>`; }).join('') : '<div class="empty"><span class="ico ico-hist"></span>아직 변경 이력이 없어요.</div>';
    body += '<p class="tiny mt">되돌리기도 새 버전으로 남습니다. 삭제·권리 철회 자료는 과거판에서도 다시 보이지 않습니다.</p>';
  }
  else if (tab === 'talk') body = talkHtml(e, focusF);
  /* security-ok: static demo template; dynamic values pass esc() */ view.innerHTML = `<section class="ehead"><div class="row">${leagueTag(e.league)}<span class="tag ai">${esc(e.cat)}</span>${e.premium ? '<span class="tag prem">프리미엄</span>' : ''}</div><h1 class="px">${esc(e.name)}</h1><div class="small">${esc(e.sub)}${e.qid ? ` · 외부 식별자 ${esc(e.qid)}` : ''}</div>
    <div class="row"><button class="btn sm ghost" id="watch">☆ 관심 등록</button><a class="btn sm ghost" href="#/claim">당사자 신청</a><a class="btn sm ghost" href="#/report">정정·신고</a></div></section>
    <nav class="etabs">${tabs.map(([k, n, i]) => `<a href="#/e/${e.slug}?tab=${k}${focusF ? '&f=' + encodeURIComponent(focusF) : ''}" class="${tab === k ? 'on' : ''}"><span class="ico ${i}"></span>${n}</a>`).join('')}</nav>${body}`;
  $('#watch') && ($('#watch').onclick = () => toast('관심 등록 · 변경되면 알려드릴게요 (데모)'));
  $$('[data-jump]').forEach(a => a.onclick = ev => { ev.preventDefault(); const t = document.getElementById('g-' + a.dataset.jump); t && t.scrollIntoView({ behavior:'smooth', block:'start' }); });
  $$('[data-edit]').forEach(b => b.onclick = () => openEditor(e, b.dataset.edit));
  $$('[data-src]').forEach(b => b.onclick = () => { const c = cs.find(x => x.f === b.dataset.src); sheet('근거', `<div class="card plain"><div class="row between"><b>${esc(c.f)}</b>${tagGr(c.gr)}</div><p class="mt">${esc(c.src)}</p>${c.url ? `<p class="tiny">${esc(c.url)}</p>` : ''}<dl class="kv mt"><dt>발표 주체</dt><dd>${esc(c.src.split(' ·')[0])}</dd><dt>검수</dt><dd>${c.va || '미검수'}</dd><dt>유효일</dt><dd>${c.vu || '—'}</dd><dt>버전</dt><dd>v${c.ver}</dd></dl></div><p class="tiny mt">데모의 링크는 가상 주소입니다.</p>`); });
  $$('[data-judge]').forEach(b => b.onclick = () => openJudge(e, b.dataset.judge));
  if (focusF && tab === 'facts') setTimeout(() => { const el = $(`[data-claim="${CSS.escape(focusF)}"]`); el && el.scrollIntoView({ behavior:'smooth', block:'center' }); }, 60);
  if (tab === 'talk') bindTalk(e, focusF);
}
function related(e){ return D.E.filter(x => x !== e && (x.sub.includes(e.name.split(' ')[0]) || e.sub.includes(x.name.split(' ')[0]) || claimsOf(e).some(c => c.v.includes(x.name.split(' ')[0])))).slice(0, 3); }
function claimCard(e, c, focus){
  const feed = (c.st === 'verified' || c.st === 'official') ? '<span class="tag official">AI 공급 대상</span>' : '';
  const isAI = c.st === 'ai' && !c.empty;
  return `<div class="claim ${c.demoWrong ? 'wrong' : ''} ${focus ? 'pop' : ''}" data-claim="${esc(c.f)}"><div class="f">${esc(c.f)}</div><div class="v ${c.empty ? 'empty' : ''}">${esc(c.v || '아직 몰라 · 누리가 궁금해해요')}</div>
    <div class="meta">${tagSt(c)}${c.gr ? tagGr(c.gr) : c.empty ? '' : tagGr(null)}${feed}${c.vu ? `<span class="tiny">유효 ${c.vu}</span>` : ''}${c.va ? `<span class="tiny">검수 ${c.va}</span>` : ''}<span class="ver">v${c.ver}</span>${c.src ? `<button class="srcbtn" data-src="${esc(c.f)}">출처</button>` : ''}${isAI ? `<button class="srcbtn" data-judge="${esc(c.f)}">한 줄 검증</button>` : ''}</div>
    <button class="btn sm edit" data-edit="${esc(c.f)}">${c.empty ? '알려주기' : '고치기'}</button>
    ${c.demoWrong ? '<div class="tiny" style="grid-column:1/-1;color:var(--peach2)">누리: 지금 뜨는 주제에 이 날짜를 바꾸는 새 공지가 있어. 고쳐 주면 1,000 P.</div>' : ''}</div>`;
}

/* ---------- D3 editor ---------- */
function bindValAssist(input, box, d){
  const aiBox = $('#val-ai', box);
  if (!aiBox || !window.NuriInput) return;
  const track = name => window.NuriInput.track && window.NuriInput.track(name);
  window.NuriInput.attachAI(input, {
    delay: 350,
    suggest: async (value, ctx) => {
      if (!value.trim()) return null;
      try {
        const fromApi = await window.NuriInput.apiNormalize(value, ctx && ctx.signal);
        if (fromApi) return { value: fromApi.value, engine: 'api' };
      } catch {}
      const norm = window.NuriInput.normalizeValue(value, 'auto');
      if (!norm || norm === value) return null;
      return { value: norm, engine: 'rules' };
    },
    onSuggestion: s => {
      if (!aiBox.isConnected) return;
      /* security-ok: static demo template; dynamic values pass esc() */ aiBox.innerHTML = '';
      if (!s) { aiBox.hidden = true; return; }
      track('suggestion_shown');
      aiBox.hidden = false;
      const row = document.createElement('div'); row.className = 'ai-sug';
      const tag = document.createElement('span'); tag.className = 'tag ai'; tag.textContent = 'AI 제안';
      const txt = document.createElement('span'); txt.className = 'txt'; txt.textContent = '값 정규화: ';
      const code = document.createElement('code'); code.textContent = s.value;
      const apply = document.createElement('button'); apply.type = 'button'; apply.className = 'btn sm primary'; apply.textContent = '적용';
      const dismiss = document.createElement('button'); dismiss.type = 'button'; dismiss.className = 'btn sm ghost'; dismiss.textContent = '닫기';
      /* security-ok: static demo template; dynamic values pass esc() */ apply.onclick = () => { track('suggestion_applied'); input.value = s.value; d.val = s.value; aiBox.hidden = true; aiBox.innerHTML = ''; input.dispatchEvent(new Event('input', { bubbles:true })); input.focus(); };
      /* security-ok: static demo template; dynamic values pass esc() */ dismiss.onclick = () => { track('suggestion_dismissed'); aiBox.hidden = true; aiBox.innerHTML = ''; input.focus(); };
      row.append(tag, txt, code, apply, dismiss);
      aiBox.append(row);
    }
  });
}
function bindUrlAssist(u, box, d){
  if (!u) return;
  let ctrl = null, timer = 0;
  const applyMeta = m => {
    d.sourceMeta = m;
    const res = $('#url-result', box);
    /* security-ok: static demo template; dynamic values pass esc() */ if (res) res.innerHTML = m ? sourceResultHtml(m) : '<p class="tiny mt">붙여 넣으면 제목·발표 주체·날짜를 추출하고 등급을 추정합니다 (데모는 도메인별 가상 응답).</p>';
    const next = $('[data-next]', box);
    if (next) next.disabled = !(m && m.gr);
  };
  u.oninput = () => {
    d.url = u.value.trim();
    applyMeta(extract(d.url));
    clearTimeout(timer);
    if (ctrl) ctrl.abort();
    if (!d.url || !window.NuriInput || !window.NuriInput.apiBase || !window.NuriInput.apiBase()) return;
    ctrl = new AbortController();
    timer = setTimeout(async () => {
      try {
        const s = await window.NuriInput.apiSource(d.url, ctrl.signal);
        if (ctrl.signal.aborted) return;
        if (s) applyMeta(s);
      } catch {}
    }, 350);
  };
  u.onchange = () => bind(box);
}
function bindReasonAssist(r, box, d, f, c){
  if (!r || !window.NuriInput) return;
  const aiBox = $('#reason-ai', box);
  if (!aiBox) return;
  let ctrl = null, timer = 0;
  /* security-ok: static demo template; dynamic values pass esc() */ const clear = () => { aiBox.hidden = true; aiBox.innerHTML = ''; };
  r.oninput = () => {
    d.reason = r.value;
    clearTimeout(timer);
    if (ctrl) ctrl.abort();
    if (!d.reason.trim()) { clear(); return; }
    ctrl = new AbortController();
    timer = setTimeout(async () => {
      try {
        const meta = d.sourceMeta || extract(d.url);
        const text = await window.NuriInput.apiReason({
          field: f,
          before: c.v || '',
          after: d.val || '',
          sourceTitle: meta && meta.title ? meta.title : ''
        }, ctrl.signal);
        if (ctrl.signal.aborted || !text || text === r.value.trim()) return;
        aiBox.hidden = false;
        /* security-ok: static demo template; dynamic values pass esc() */ aiBox.innerHTML = '';
        const row = document.createElement('div'); row.className = 'ai-sug';
        const tag = document.createElement('span'); tag.className = 'tag ai'; tag.textContent = 'AI 제안';
        const txt = document.createElement('span'); txt.className = 'txt'; txt.textContent = '사유: ';
        const code = document.createElement('code'); code.textContent = text;
        const apply = document.createElement('button'); apply.type = 'button'; apply.className = 'btn sm primary'; apply.textContent = '적용';
        const dismiss = document.createElement('button'); dismiss.type = 'button'; dismiss.className = 'btn sm ghost'; dismiss.textContent = '닫기';
        apply.onclick = () => { r.value = text; d.reason = text; clear(); r.focus(); };
        dismiss.onclick = () => { clear(); r.focus(); };
        row.append(tag, txt, code, apply, dismiss);
        aiBox.append(row);
      } catch {}
    }, 650);
  };
}
function openEditor(e, f){
  const c = claimsOf(e).find(x => x.f === f); if (!c) return;
  const key = e.slug + '|' + f; const d = S.drafts[key] || { step:1, val:'', url:'', reason:'' };
  const isDate = /날짜|일$|발매|공연$|발매일|데뷔일|설립일|공개일|휴무일/.test(f) && !/휴무일|영업시간/.test(f);
  const choices = c.demoWrong ? [['2027-05-03', '5월 3일'], ['2027-05-10', '5월 10일']] : null;
  function stepHtml(){
    const steps = `<div class="steps">${[1, 2, 3, 4].map(i => `<i class="${d.step >= i ? 'on' : ''}"></i>`).join('')}</div>`;
    if (d.step === 1) return steps + `<p class="small">1 · 속성</p><div class="card plain"><b>${esc(e.name)}</b> · ${esc(f)}<div class="small mt">현재 값: ${esc(c.v || '(빈 값)')} ${tagSt(c)}</div></div>${nuriLine(c.empty ? NURI.empty : c.st === 'ai' ? NURI.wrong : '같은 속성에 보류 중인 다른 제안은 없어.')}<p class="tiny mt">${c.empty ? '출처와 함께 채우면 채택 시 1,500 P.' : '채택되면 1,000 P. 출처는 A 공식 1건 또는 B 독립 2건.'}</p><button class="btn primary wide mt" data-next>다음 · 값 입력</button>`;
    if (d.step === 2) return steps + `<p class="small">2 · 값</p>${choices ? `<div class="notice mb"><div class="row between"><b>새 공지가 있어요</b><button class="btn sm" data-notice>새 공지 열기</button></div><div class="tiny">${esc(D.NOTICE.by)}</div></div><div class="choice" id="choice">${choices.map(([v, n]) => `<button data-val="${v}" class="${d.val === v ? 'on' : ''}">${n}<span class="tiny">${v}</span></button>`).join('')}</div><p class="tiny mt" id="hint">AI 초안은 이전 공지를 읽고 썼습니다. 주최사의 새 공지에 맞는 날짜를 고르세요.</p>` :
      `<label class="lbl" for="val">${isDate ? '날짜 (현지 시각 · KST)' : '값'}</label><input class="in" id="val" type="${isDate ? 'date' : 'text'}" value="${esc(d.val)}" placeholder="${isDate ? '' : '예: @serin_lume'}" style="width:100%" autofocus><p class="tiny mt">전각 숫자·날짜 형식은 자동 정규화됩니다 (AI 보조).</p><div class="ai-box" id="val-ai" hidden aria-live="polite"></div>`}
      <div class="row mt"><button class="btn" data-prev>이전</button><button class="btn primary" data-next style="flex:1">다음 · 출처</button></div>`;
    if (d.step === 3) { const m = d.sourceMeta || extract(d.url); return steps + `<p class="small">3 · 출처</p><label class="lbl" for="url">출처 URL</label><input class="in" id="url" type="url" value="${esc(d.url)}" placeholder="https://" style="width:100%" autofocus><div id="url-result">${m ? sourceResultHtml(m) : '<p class="tiny mt">붙여 넣으면 제목·발표 주체·날짜를 추출하고 등급을 추정합니다 (데모는 도메인별 가상 응답).</p>'}</div><p class="tiny mt">A 공식 1건 또는 B 독립 2건이 필요합니다.</p><div class="row mt"><button class="btn" data-prev>이전</button><button class="btn primary" data-next style="flex:1" ${m && m.gr ? '' : 'disabled'}>다음 · 사유</button></div>`; }
    const m = d.sourceMeta || extract(d.url);
    return steps + `<p class="small">4 · 사유와 미리보기</p><div class="diff"><span class="old">${esc(c.v || '(빈 값)')}</span><span>→</span><span class="new">${esc(d.val)}</span></div><label class="lbl" for="reason">한 줄 사유</label><input class="in" id="reason" value="${esc(d.reason)}" placeholder="${choices ? '주최사 공지로 일주일 연기' : '출처 기준으로 보완'}" style="width:100%" autofocus><div class="ai-box" id="reason-ai" hidden aria-live="polite"></div><div class="tiny mt">영향 받는 번역: en · zh-Hans (자동 표시)</div><div class="tiny">출처: ${esc(m ? m.title : d.url)} ${m ? tagGr(m.gr) : ''}</div><div class="row mt"><button class="btn" data-prev>이전</button><button class="btn primary" data-send style="flex:1">제안 보내기</button></div>`;
  }
  function bind(box){
    /* security-ok: static demo template; dynamic values pass esc() */ box.innerHTML = stepHtml(); S.drafts[key] = d; save();
    const valInp = $('#val', box);
    if (valInp && !isDate) bindValAssist(valInp, box, d);
    const nx = $('[data-next]', box), pv = $('[data-prev]', box);
    pv && (pv.onclick = () => { d.step--; bind(box); });
    nx && (nx.onclick = () => {
      if (d.step === 2) { const inp = $('#val', box); if (inp) d.val = inp.value.trim(); if (!d.val) { toast('값을 입력하세요'); return; } if (choices && d.val === '2027-05-03') { $('#choice', box).classList.add('shake'); $('#hint', box).textContent = '누리: ' + NURI.hint; setTimeout(() => $('#choice', box) && $('#choice', box).classList.remove('shake'), 350); return; } if (choices && !d.url) d.url = D.NOTICE.url; }
      if (d.step === 3) { d.url = $('#url', box).value.trim(); }
      d.step++; bind(box);
    });
    $$('[data-val]', box).forEach(b => b.onclick = () => { d.val = b.dataset.val; $$('[data-val]', box).forEach(x => x.classList.toggle('on', x === b)); });
    const nt = $('[data-notice]', box); nt && (nt.onclick = () => { nt.closest('.notice').insertAdjacentHTML('beforeend', `<div class="card plain mt"><b>${esc(D.NOTICE.title)}</b><p class="small mt">${esc(D.NOTICE.body)}</p><div class="tiny">${esc(D.NOTICE.url)}</div></div>`); nt.remove(); });
    const u = $('#url', box);
    bindUrlAssist(u, box, d);
    const r = $('#reason', box);
    bindReasonAssist(r, box, d, f, c);
    const sd = $('[data-send]', box); sd && (sd.onclick = () => submit(box));
  }
  function submit(box){
    d.reason = ($('#reason', box) || {}).value || d.reason; const m = d.sourceMeta || extract(d.url);
    const p = { id:'p' + Date.now(), e:e.slug, f, before:c.v, after:d.val, url:d.url, gr:m.gr, reason:d.reason, status:'대기', t:today() };
    S.props.unshift(p); delete S.drafts[key]; save(); doneMission('src');
    /* security-ok: static demo template; dynamic values pass esc() */ box.innerHTML = `<div class="center"><p class="small">검수 대기 중…</p><div class="progress"><i id="pg" style="width:10%;transition:width 1.4s"></i></div></div>`;
    requestAnimationFrame(() => { $('#pg').style.width = '100%'; });
    setTimeout(() => {
      if (choices && d.val === '2027-05-10') {
        p.status = '승인'; const ver = c.ver + 1;
        S.overrides[key] = { v:d.val, st:'verified', gr:'A', src:'주최사 공지 · 페이퍼문 스튜디오', url:d.url, va:today(), vu:'2027-05-10', ver, demoWrong:false };
        S.hist[key] = [{ ver, v:d.val, who:`검수 승인 · 기여자 ${nick()}`, when:today(), note:d.reason || '주최사 공지로 일주일 연기' }, ...(S.hist[key] || [])];
        S.changes.unshift({ e:e.slug, f, from:c.v, to:d.val, gr:'A', st:'verified', t:'방금', who:nick() });
        S.quests.q2 = true; save();
        let badge = ''; if (!S.badges.includes('첫 정정')) { S.badges.push('첫 정정'); badge = '<div class="row mt"><span class="badge">✓</span><div><b>배지 해제 · 첫 정정</b><div class="tiny">+1,000 P · 칭호 "새내기"</div></div></div>'; S.pts += 1000; }
        S.pts += 1000; save(); checkLevelUnlock();
        /* security-ok: static demo template; dynamic values pass esc() */ box.innerHTML = `<div class="pop"><div class="row"><span class="tag verified">검수자 2명 확인</span><span class="tag gA">A 공식</span></div><p class="mt"><b>정정된 기록이 준비됐습니다.</b> 두 검수자가 주최사 공지와 공연 정보를 대조했습니다. 이전 날짜는 변경 이력에 남습니다.</p><div class="diff mt"><span class="old">${esc(c.v)}</span><span>→</span><span class="new">${esc(d.val)}</span></div><p class="pts mt num">+1,000 P · 오답 정정 · 예시</p>${nuriLine(NURI.done)}${badge}<p class="tiny mt">검증된 날짜와 출처를 AI 서비스에 전달할 수 있습니다. 실제 반영 시점은 서비스마다 다릅니다. 실제 포인트 지급·외부 전송은 없습니다.</p><div class="row mt"><a class="btn primary" href="#/e/${e.slug}?tab=history&f=${encodeURIComponent(f)}" data-close>역사 보기</a><a class="btn" href="#/quests" data-close>퀘스트로</a></div></div>`;
        renderSides();
      } else {
        /* security-ok: static demo template; dynamic values pass esc() */ box.innerHTML = `<div class="pop"><span class="tag ai">검수 대기</span><p class="mt"><b>제안을 보냈습니다.</b> 무작위 배정된 검수자가 근거를 평가합니다. 득표와 기여자 등급은 평가 전까지 숨깁니다.</p><div class="diff mt"><span class="old">${esc(c.v || '(빈 값)')}</span><span>→</span><span class="new">${esc(d.val)}</span></div><p class="small mt">승인되면 <b class="pts">+${c.empty ? '1,500' : '1,000'} P · 예시</b></p><div class="row mt"><a class="btn primary" href="#/review/r1" data-close>검수 카드 미리보기</a><button class="btn" data-close>닫기</button></div></div>`;
        const qq = D.QUESTS.find(x => x.e === e.slug && x.f === f && x.type === '채우기'); if (qq && !S.quests[qq.id]) { S.quests[qq.id] = true; save(); award(qq.reward, '퀘스트 · ' + qq.title, true); doneMission('quest'); checkLevelUnlock(); }
      }
    }, 1500);
  }
  sheet(`${c.empty ? '채우기' : '수정 제안'} · ${f}`, '', bind);
}
function sourceResultHtml(m){
  if (!m) return '<p class="tiny mt">붙여 넣으면 제목·발표 주체·날짜를 추출하고 등급을 추정합니다 (데모는 도메인별 가상 응답).</p>';
  return `<div class="card plain mt"><div class="row between"><b>${esc(m.title)}</b>${tagGr(m.gr)}</div><div class="small">${esc(m.by)}${m.date ? ' · ' + esc(m.date) : ''}</div><div class="tiny">${m.dup ? '같은 원본의 기존 제안 없음' : ''}${m.gr === null ? '커뮤니티·익명 글은 근거로 쓸 수 없습니다.' : ''}</div>${m.gr === 'A' ? nuriLine(NURI.gradeA) : ''}</div>`;
}
function extract(url){
  if (!url || !/^https?:\/\//.test(url)) return null;
  if (url === D.NOTICE.url) return { title:D.NOTICE.title, by:'페이퍼문 스튜디오 (주최사)', date:'2026-12-20', gr:'A', dup:true };
  if (window.NuriInput && window.NuriInput.extractSource) {
    const s = window.NuriInput.extractSource(url);
    if (s) return s;
  }
  const u = url.toLowerCase();
  if (/dcinside|fmkorea|cafe\.naver|theqoo|instiz|community|reddit|blog/.test(u)) return { title:'커뮤니티 게시글', by:'익명', date:'', gr:null, dup:false };
  if (/news|press|yna|hani|chosun|joongang|donga|khan/.test(u)) return { title:'독립 보도', by:'언론사', date:today(), gr:'B', dup:true };
  return { title:'공식 공지 (추출)', by:new URL(url).hostname, date:today(), gr:'A', dup:true };
}
function openJudge(e, f){
  const c = claimsOf(e).find(x => x.f === f);
  sheet('한 줄 검증 · ' + f, `<div class="card plain"><b>${esc(e.name)}</b> · ${esc(f)}<div class="mt">${esc(c.v || '(빈 값)')}</div><div class="small">${esc(c.src)}</div></div><p class="small mt">AI 초안이 출처와 맞나요?</p><div class="choice">${['맞음', '틀림', '근거 부족'].map(o => `<button data-j="${o}">${o}</button>`).join('')}</div><p class="tiny mt">판정에는 사유가 필요하고, 사후 재검수에서 뒤집히면 회수됩니다. 같은 속성 반복 판정은 0.</p>`, box => {
    $$('[data-j]', box).forEach(b => b.onclick = () => {
      const k = e.slug + '|' + f; if (S.judged[k]) { toast('이미 판정한 속성입니다 · 0 P'); return; }
      S.judged[k] = b.dataset.j; save(); doneMission('judge');
      const qq = D.QUESTS.find(x => x.e === e.slug && x.f === f && x.type === 'AI 초안 검토'); let extra = '';
      if (qq && !S.quests[qq.id]) { S.quests[qq.id] = true; save(); S.pending += qq.reward; extra = ` · 퀘스트 +${fmt(qq.reward)} P`; doneMission('quest'); }
      /* security-ok: static demo template; dynamic values pass esc() */ box.innerHTML = `<div class="pop"><span class="tag verified">판정 접수</span><p class="mt">"${esc(b.dataset.j)}" 판정을 남겼습니다. <b class="pts">+200 P${extra}</b> (7일 보류 · 예시)</p>${b.dataset.j === '근거 부족' && /커뮤니티|팬 위키/.test(c.src) ? '<p class="small mt">맞아요. 커뮤니티·팬 위키 요약은 근거가 아닙니다.</p>' : ''}<button class="btn primary wide mt" data-close>닫기</button></div>`;
      checkLevelUnlock(); renderSides();
    });
  });
}
function checkLevelUnlock(){ if (level() >= 2 && !S.badges.includes('네온 해제')) { S.badges.push('네온 해제'); save(); setTimeout(() => toast('Lv.2 달성 · 방 테마 "네온" 해제'), 900); } }

/* ---------- D4 talk ---------- */
function talkHtml(e, f){
  const keys = Object.keys({ ...D.TALK, ...S.talk }).filter(k => k.startsWith(e.slug + '|'));
  const html = keys.length ? keys.map(k => { const items = [...(D.TALK[k] || []), ...(S.talk[k] || [])]; return `<h3 class="mb">${esc(k.split('|')[1])}</h3>${items.map(m => `<div class="msg ${m.kind}"><span class="who">${esc(m.who)}</span><span class="when">${esc(m.when)}</span>${m.kind === 'decision' ? ' <span class="tag official">검수자 결정</span>' : m.kind === 'rebuttal' ? ' <span class="tag gB">반론</span>' : ''}<div class="mt">${esc(m.body)}</div></div>`).join('')}`; }).join('') : '<div class="empty"><span class="ico ico-talk"></span>아직 의견이 없어요. 사실과 출처만 남겨 주세요.</div>';
  return `<p class="tiny mb">속성 단위로 남깁니다. 인물 평가·루머는 금지, 사실과 출처만.</p>${html}<div class="emoji-bar" id="talk-emoji"></div><form class="talkin mt" id="talkf"><select class="in" name="kind" aria-label="글 유형" style="flex:0 0 auto;width:92px"><option value="opinion">의견</option><option value="rebuttal">반론</option></select><input class="in" name="body" placeholder="${f ? esc(f) + '에 대해…' : '어느 속성에 대한 의견인가요?'}" aria-label="의견" required><button class="btn primary">남기기</button></form>`;
}
function bindTalk(e, f){
  const form = $('#talkf'); if (!form) return;
  form.addEventListener('submit', ev => { ev.preventDefault(); const body = form.body.value.trim(); if (!body) return; const k = e.slug + '|' + (f || claimsOf(e)[0].f); const kind = form.kind.value; if (kind === 'rebuttal' && !/http/.test(body)) { toast('반론에는 근거 링크가 필요합니다'); return; } (S.talk[k] = S.talk[k] || []).push({ kind, who:nick(), when:today(), body }); save(); if (!S.badges.includes('첫 의견')) S.badges.push('첫 의견'); renderEntity(e, 'talk'); toast('의견을 남겼습니다 (데모 · 내 기기에만 저장)'); });
  const inp = form.body; inp.addEventListener('focus', () => document.body.classList.add('hidekb')); inp.addEventListener('blur', () => document.body.classList.remove('hidekb'));
  const emojiBar = $('#talk-emoji');
  if (emojiBar && window.NuriInput) window.NuriInput.mountEmojiBar(emojiBar, inp);
}

/* ---------- D5 me ---------- */
function renderMe(sub){
  const subs = [['room', '내 방'], ['crew', '크루'], ['badges', '배지'], ['shop', '포인트샵'], ['invite', '초대'], ['points', '포인트']];
  const unlocked = t => !t.locked || (t.id === 'neon' && (level() >= 2 || S.badges.includes('네온 해제')));
  let body = '';
  if (sub === 'room') body = `<h3>방 테마</h3><div class="swatches mt">${D.THEMES.map(t => `<button class="sw ${S.roomTheme === t.id ? 'on' : ''} ${unlocked(t) ? '' : 'locked'}" data-t="${t.id}" data-theme="${t.id}" ${unlocked(t) ? '' : 'aria-disabled="true"'}>${esc(t.name)}${unlocked(t) ? '' : `<span class="lk">${t.paid ? '🔒 ' : ''}${esc(t.how)}</span>`}</button>`).join('')}</div><p class="tiny mt">테마·틀·칭호는 포인트와 업적으로 해제합니다. 유료 예정 기능은 잠금으로만 표시하고 결제는 없습니다.</p>
    <h3 class="mt">대표 배지 3</h3><div class="row mt">${S.badges.slice(0, 3).map(b => `<span class="badge" title="${esc(b)}">${badgeIcon(b)}</span>`).join('') || '<span class="small">아직 없어요</span>'}</div>
    <h3 class="mt">공개 범위</h3><div class="filters">${[['all', '전체'], ['team', '팀'], ['me', '비공개']].map(([v, n]) => `<button data-pub="${v}" class="${S.pub === v ? 'on' : ''}">${n}</button>`).join('')}</div><p class="tiny">공개되는 것: 닉네임·칭호·배지·채택 수. 이메일·실명·잔액·주소는 공개되지 않습니다.</p>
    <h3 class="mt">자랑하기</h3><div class="row mt"><button class="btn sm" id="card">배지 카드 저장</button><button class="btn sm ghost" id="plink">프로필 링크 복사</button></div>`;
  else if (sub === 'badges') body = D.BADGES.map(g => `<h3 class="mb">${esc(g.grp)}</h3><div class="row mb" style="gap:12px">${g.items.map(([n, cond, r]) => { const has = S.badges.some(b => n.startsWith(b) || b.startsWith(n.split(' ')[0]) && n.includes(b)); return `<div class="center" style="width:92px"><span class="badge ${has ? '' : 'locked'}" title="${esc(cond)}">${badgeIcon(n)}</span><div class="tiny mt" style="line-height:1.3">${esc(n)}<br>${r ? `<span class="pts">+${fmt(r)}</span>` : '<span>표식</span>'}</div></div>`; }).join('')}</div>`).join('') + '<p class="tiny mt">배지는 채택·확정 기준으로 열립니다. 검수자·전문가 인증은 관리자만, 크리에이터 인증은 팔로워 규모와 본인 계정 확인으로 부여됩니다. 배지는 권한이 아닙니다.</p>';
  else if (sub === 'shop') body = `<p class="small">전환비 예시: 10,000 P = 1,000원 상당 · 1인 월 30,000원 상당 한도 · 환급 불가 · 휴대전화 본인 확인 뒤 교환</p><ul class="list">${D.SHOP.map(it => `<li class="row between"><div class="row"><span class="badge">${it.icon}</span><div><b>${esc(it.name)}</b><div class="small">${esc(it.worth)}</div></div></div><div class="row"><span class="pts num">${fmt(it.cost)} P</span><button class="btn sm" data-buy="${esc(it.name)}" ${S.pts >= it.cost ? '' : 'disabled'}>교환</button></div></li>`).join('')}</ul><p class="tiny mt">데모에서는 실제 교환이 없습니다. 실서비스는 법률 검토(선불전자지급수단·경품 과세) 통과 뒤 공개합니다.</p>`;
  else if (sub === 'invite') body = inviteHtml();
  else if (sub === 'crew') body = crewHtml();
  else body = `<div class="card plain"><div class="row between"><span>보유</span><b class="pts num">${fmt(S.pts)} P</b></div><div class="row between"><span>보류 (7일)</span><b class="num">${fmt(S.pending)} P</b></div><div class="row between"><span>유효기간</span><span>적립일로부터 12개월</span></div></div><h3 class="mt mb">내 제안</h3>${S.props.length ? `<ul class="list">${S.props.map(p => `<li><div class="row between"><b>${esc(ent(p.e).name)} · ${esc(p.f)}</b>${p.status === '승인' ? '<span class="tag verified">승인</span>' : '<span class="tag ai">검수 대기</span>'}</div><div class="small"><span class="strike">${esc(p.before || '(빈 값)')}</span> → ${esc(p.after)}</div></li>`).join('')}</ul>` : '<p class="small">아직 보낸 제안이 없어요.</p>'}<p class="tiny mt">숫자는 예시. 포인트는 현금·암호화폐·증권이 아니며 양도·환급되지 않습니다.</p>`;
  /* security-ok: static demo template; dynamic values pass esc() */ view.innerHTML = `<div class="room"><div class="wtitle"><i></i><i></i><i></i> ${esc(nick())}의 방 <a class="tiny" href="#/me/crew" style="margin-left:auto;color:#fff">${myTeam().flag} ${esc(myTeam().name)} ${myTeam().members}명</a></div>${userRoom(S.roomTheme, S.badges, nick(), myTeam().flag)}
    <div class="body"><div class="row between"><div><b style="font-size:17px">${esc(nick())}</b> <span class="small">· ${esc(S.badges.includes('첫 정정') ? '새내기' : '손님')}</span></div><span class="lvl">Lv.${level()}</span></div><div class="progress"><i style="width:${(S.pts % 2000) / 20}%"></i></div><div class="row between small"><span>다음 레벨까지 ${fmt(2000 - S.pts % 2000)} P</span><span class="pts num">${fmt(S.pts)} P</span></div><p class="tiny mt">레벨은 꾸미기·칭호에만 쓰입니다. 검수 권한은 정확도 기반 6등급으로 따로 표시합니다. 레벨은 권한이 아닙니다.</p>${S.nick ? '' : '<a class="btn primary wide mt" href="#/join?from=byul">초대장으로 가입하기 (데모)</a>'}</div></div>
    <nav class="mtabs">${subs.map(([k, n]) => `<a href="#/me/${k}" class="${sub === k ? 'on' : ''}">${n}</a>`).join('')}</nav><section class="card">${body}</section>`;
  $$('[data-theme]').forEach(b => b.onclick = () => { const t = D.THEMES.find(x => x.id === b.dataset.theme); if (!unlocked(t)) { toast(t.paid ? '유료 예정 · 지금은 잠금 표시만' : `잠금 · ${t.how}으로 해제`); return; } S.roomTheme = t.id; save(); renderMe('room'); });
  $$('[data-pub]').forEach(b => b.onclick = () => { S.pub = b.dataset.pub; save(); renderMe('room'); });
  $('#card') && ($('#card').onclick = saveBadgeCard);
  $('#plink') && ($('#plink').onclick = () => copy(`https://nuriwiki.ai/demo/#/u/${encodeURIComponent(nick())}`, '프로필 링크 복사됨'));
  $$('[data-buy]').forEach(b => b.onclick = () => sheet('교환 · ' + b.dataset.buy, `<p>실서비스에서는 <b>휴대전화 본인 확인 → 수신 번호 → 발송</b> 순서로 진행되고, 7일 보류가 끝난 확정 포인트만 쓸 수 있습니다.</p><p class="small mt">데모에서는 실제 교환이 없습니다.</p><button class="btn primary wide mt" data-close>알겠어요</button>`));
  bindInvite();
}
function badgeIcon(n){ return /정정|교정/.test(n) ? '✓' : /근거/.test(n) ? '▣' : /의견/.test(n) ? '✎' : /일/.test(n) ? '◷' : /인증/.test(n) ? '★' : /팀|우승|완주/.test(n) ? '⚑' : /네온/.test(n) ? '◆' : /언어|오역/.test(n) ? '文' : '●'; }
function saveBadgeCard(){
  const b = S.badges[0] || '첫 의견'; const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080"><rect width="1080" height="1080" fill="#0B1026"/><rect x="60" y="60" width="960" height="960" fill="#F6F2E8" stroke="#1B1A2E" stroke-width="12"/><rect x="60" y="60" width="960" height="70" fill="#0B1026"/><text x="100" y="110" font-family="Arial" font-size="34" font-weight="700" fill="#fff">${esc(nick())}의 관측 노트 · 누리위키</text><text x="540" y="470" text-anchor="middle" font-family="Arial" font-size="200" fill="#1F9C7A">${esc(badgeIcon(b))}</text><text x="540" y="640" text-anchor="middle" font-family="Arial" font-size="72" font-weight="800" fill="#1B1A2E">${esc(b)}</text><text x="540" y="720" text-anchor="middle" font-family="Arial" font-size="40" fill="#5C5A78">Lv.${level()} · 채택 ${S.props.filter(p => p.status === '승인').length}건</text><text x="540" y="960" text-anchor="middle" font-family="Arial" font-size="32" fill="#B8562A">데모 · 가상 데이터 · nuriwiki.ai</text></svg>`;
  const img = new Image(); img.onload = () => { const cv = document.createElement('canvas'); cv.width = cv.height = 1080; cv.getContext('2d').drawImage(img, 0, 0); const a = document.createElement('a'); a.download = 'nuriwiki-badge.png'; a.href = cv.toDataURL('image/png'); a.click(); toast('배지 카드를 저장했어요'); };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
function copy(text, msg){ (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast(msg), () => { prompt('복사해 주세요', text); }); }
function crewHtml(){
  const t = myTeam(); const c = crew();
  return `<div class="row between"><div><b style="font-size:17px">${t.flag} ${esc(t.name)}</b><div class="small">${t.members}명 · 크루 보드 ${crewRank()}위 · 합산 <span class="pts num">${fmt(t.score)} P</span></div></div><button class="btn sm primary" id="inv2">초대 링크 복사</button></div>
  <p class="small mt">내가 초대한 사람은 자동으로 내 크루가 됩니다. 크루 미션과 크루 퀘스트는 함께 세고, 보상은 똑같이 나눕니다.</p>
  <h3 class="mt mb">크루원</h3><ul class="list">${[{ h:nick(), state:'accepted', att:S.att.date === today(), pts:S.pts, me:true }, ...c].map(m => `<li class="row between"><div class="row"><span class="av ${m.state}">${esc(m.h.slice(0, 2))}</span><div><b>${esc(m.h)}</b>${m.me ? ' <span class="tiny">나 · 크루장</span>' : ''}<div class="tiny">${D.CREW_STATES[m.state][0]} · ${m.me ? '' : D.CREW_STATES[m.state][1]}</div></div></div><div class="right"><span class="num small">${fmt(m.pts)} P</span><div class="tiny">${m.att ? '오늘 출석' : '미출석'}</div></div></li>`).join('')}</ul>
  <h3 class="mt mb">크루 미션</h3><ul class="mlist">${[...D.MISSIONS_WEEKLY, ...D.MISSIONS_SEASON].filter(m => m.crew).map(m => missionRow(m, 'weekly')).join('')}</ul>
  <h3 class="mt mb">크루 퀘스트</h3>${D.CREW_QUESTS.map(q => `<div class="quest"><div class="t">${esc(q.title)}</div><div class="progress sm"><i style="width:${q.done / q.goal * 100}%"></i></div><div class="tiny">${q.done} / ${q.goal}</div><div class="r"><div class="pts num">+${fmt(q.reward)} P</div></div></div>`).join('')}
  <p class="tiny mt">크루는 1단계 초대까지만 묶입니다. 크루원이 초대한 사람은 그 사람의 크루가 되고, 2단계 보상은 법률 검토 뒤 결정합니다. 크루 합산은 확정 포인트만 세며 어뷰징 정지 시 회수됩니다.</p>`;
}
function inviteHtml(){
  const lb = (rows) => `<ol class="lb">${rows.map(([h, n], i) => `<li><span class="rank">${i + 1}</span><a href="#/u/${h}">${esc(h)}</a><span class="num small">유효 초대 ${n}</span></li>`).join('')}</ol>`;
  return `<div class="row between"><div><b>이번 주 남은 초대장</b> <span class="pts num">${S.invitesLeft}장</span><div class="tiny">일반 기여자 · 주 1장 (데모는 3장)</div></div><button class="btn sm primary" id="inv">초대 링크 복사</button></div>
  <p class="small mt">친구가 <b>본인 확인 + 첫 채택 기여</b>를 마치면 나 1,000 P · 친구 500 P. 가입만 한 친구는 0입니다.</p>
  <h3 class="mt mb">발급 등급 (주간)</h3><table class="tbl"><tr><th>등급</th><th>조건</th><th class="r">장</th></tr>${D.INVITE_TIERS.map(([n, c, k]) => `<tr><td>${esc(n)}</td><td>${esc(c)}</td><td class="r num">${k}</td></tr>`).join('')}</table><p class="tiny mt">크리에이터 인증은 본인 계정 확인 + 구글·애플 로그인으로 부여되는 신원·규모 표식입니다. 검수 권한과 무관합니다.</p>
  <div class="mtabs mt" id="lbtabs"><a href="#" data-lb="today" class="on">오늘의 최다 초대</a><a href="#" data-lb="week">주간 초대</a></div><div id="lb">${lb(D.INVITE_TODAY)}</div>
  <h3 class="mt mb">차등 리워드 (예시)</h3><table class="tbl"><tr><th>보드</th><th>1~10</th><th>11~50</th><th>51~100</th></tr><tr><td>오늘</td><td>5,000 P</td><td>2,000 P</td><td>1,000 P</td></tr><tr><td>주간</td><td>50,000 / 20,000 / 10,000</td><td>3,000 P</td><td>1,000 P</td></tr></table><p class="tiny mt">유효 초대만 집계합니다. 7일 보류 뒤 확정, 피초대자 계정이 어뷰징으로 정지되면 회수. 2단계 이상 추천 보상은 법률 검토 뒤 결정합니다.</p>`;
}
function bindInvite(){
  const inv = $('#inv') || $('#inv2'); inv && (inv.onclick = () => { if (S.invitesLeft <= 0) { toast('이번 주 초대장을 다 썼어요'); return; } S.invitesLeft--; save(); copy(`https://nuriwiki.ai/demo/#/join?from=${encodeURIComponent(nick())}`, '초대 링크 복사됨 · 친구 첫 채택 시 1,000 P'); renderMe($('#inv2') ? 'crew' : 'invite'); });
  bindBoard();
  /* security-ok: static demo template; dynamic values pass esc() */ $$('[data-lb]').forEach(a => a.onclick = ev => { ev.preventDefault(); $$('[data-lb]').forEach(x => x.classList.toggle('on', x === a)); const rows = a.dataset.lb === 'week' ? D.INVITE_WEEK : D.INVITE_TODAY; $('#lb').innerHTML = `<ol class="lb">${rows.map(([h, n], i) => `<li><span class="rank">${i + 1}</span><a href="#/u/${h}">${esc(h)}</a><span class="num small">유효 초대 ${n}</span></li>`).join('')}</ol>`; });
}

/* ---------- D6 quests ---------- */
function renderQuests(){
  const done = D.QUESTS.filter(q => S.quests[q.id]).length;
  /* security-ok: static demo template; dynamic values pass esc() */ view.innerHTML = `<section class="card"><div class="row between"><h1 class="px">퀘스트 · 시즌 1</h1><span class="tag ai">K-POP 신인 사전 · 2주</span></div><p class="small mt">빈 속성을 채우고 AI 초안을 검토하면 포인트와 배지. 다수결·클릭은 0점, 채택·확정만 셉니다.</p><div class="progress"><i style="width:${done / D.QUESTS.length * 100}%"></i></div><div class="small">${done} / ${D.QUESTS.length} 완료 · 3개 완료 시 Lv.2 · 테마 해제</div></section>
  <section class="card"><h2><span class="ico ico-flag"></span>크루 퀘스트 <span class="tiny">내가 초대한 사람들과 함께</span></h2>${D.CREW_QUESTS.map(q => `<div class="quest"><div class="t">${esc(q.title)}</div><div class="small">${esc(q.desc)}</div><div class="progress sm"><i style="width:${q.done / q.goal * 100}%"></i></div><div class="tiny">${q.done} / ${q.goal}</div><div class="r"><div class="pts num">+${fmt(q.reward)} P</div><div class="tiny">크루원 균등 배분</div></div></div>`).join('')}<p class="tiny mt">크루 보상은 확정된 기여만 세고, 크루원 전원에게 똑같이 나눕니다. 크루원이 어뷰징으로 정지되면 그 몫은 회수됩니다.</p></section>
  <section class="card"><h2><span class="ico ico-flag"></span>크루 리더보드 · 주간</h2><ol class="lb">${crewBoard().map((t, i) => `<li><span class="rank">${i + 1}</span><span>${t.flag} <b>${esc(t.name)}</b> <span class="tiny">${t.members}명 · 초대 ${t.invites}</span>${t.mine ? ' <span class="tag verified">내 크루</span>' : ''}</span><span class="num small">${fmt(t.score)} P</span></li>`).join('')}</ol><p class="tiny mt">크루 = 초대자 + 초대한 사람들. 확정 포인트 합산, 가상 데이터.</p></section>
  <section class="card"><h2><span class="ico ico-star"></span>퀘스트 목록</h2>${D.QUESTS.map(questCard).join('')}</section>`;
}

/* ---------- D7 join ---------- */
function renderJoin(q){
  const from = D.USERS.find(u => u.h === q.from) || D.USERS[0];
  /* security-ok: static demo template; dynamic values pass esc() */ view.innerHTML = `<section class="card"><h1 class="px">초대장</h1><p class="small mt">${esc(from.h)} 님이 초대했어요. 초대한 사람의 프로필이 먼저 보입니다.</p>
    <div class="prof mt"><div class="av" aria-hidden="true"></div><div><b>${esc(from.h)}</b> <span class="small">· ${esc(from.title)}</span>${from.verified ? ' <span class="tag official">★ 크리에이터 인증 Ⅰ</span>' : ''}<div class="row mt" style="gap:4px">${from.badges.map(b => `<span class="badge" style="width:30px;height:30px;font-size:13px">${badgeIcon(b)}</span>`).join('')}</div><div class="tiny mt">채택 ${from.accepted}건 · ${esc(from.grade)} · Lv.${from.level}</div></div></div>
    <div class="stack mt"><button class="btn primary wide" data-login="구글">구글로 계속하기</button><button class="btn wide" data-login="애플">애플로 계속하기</button></div>
    <p class="small mt">가입하면 <b>${esc(from.h)}의 크루</b>에 자동으로 들어가 크루 미션·퀘스트를 함께 뜁니다.</p><p class="tiny mt">이메일·비밀번호 가입은 없습니다. 만 14세 미만은 가입할 수 없고 1인 1계정입니다. 기여자 가입은 초대장이 필요하고, 본인 항목 등재 신청은 초대 없이 가능합니다.</p></section>
    <section class="card"><h2>초대장 발급 등급</h2><table class="tbl"><tr><th>등급</th><th>조건</th><th class="r">주간</th></tr>${D.INVITE_TIERS.map(([n, c, k]) => `<tr><td>${esc(n)}</td><td>${esc(c)}</td><td class="r num">${k}</td></tr>`).join('')}</table><p class="tiny mt">인스타그램 10만·틱톡 50만 팔로워 이상은 본인 계정 인증 + 구글·애플 로그인으로 크리에이터 인증 배지를 받고 더 많은 초대장을 받습니다.</p></section>`;
  $$('[data-login]').forEach(b => b.onclick = () => sheet('데모 안내', `<p>데모에서는 로그인하지 않습니다. 실서비스는 Supabase Auth로 ${esc(b.dataset.login)} 로그인을 처리합니다.</p><label class="lbl" for="nick">닉네임만 정해 볼까요?</label><input class="in" id="nick" value="${esc(S.nick)}" placeholder="예: 별빛" maxlength="12" style="width:100%" autofocus><button class="btn primary wide mt" id="nickok">내 방 만들기</button>`, box => { $('#nickok', box).onclick = () => { const v = $('#nick', box).value.trim(); if (!v) { toast('닉네임을 입력하세요'); return; } S.nick = v; save(); closeSheet(); toast(NURI.join(v) + ' · 출석 +100 P 예시'); go('/me'); }; }));
}

/* ---------- D8 claim ---------- */
function renderClaim(){
  /* security-ok: static demo template; dynamic values pass esc() */ view.innerHTML = `<section class="card"><h1 class="px">AI가 나를 잘못 말하고 있나요?</h1><p class="small mt">본인 확인과 공개 근거 1건이면 루키 리그에 등재됩니다. 초대장은 필요 없습니다.</p>
    <form id="cf" class="stack mt"><label class="lbl" for="cn">이름 · 상호</label><input class="in" id="cn" required placeholder="예: 세이렌즈"><label class="lbl" for="ch">공식 홈페이지 또는 공식 SNS</label><input class="in" id="ch" type="url" required placeholder="https://"><label class="lbl" for="cc">범주</label><select class="in" id="cc"><option>인물</option><option>기업·단체</option><option>장소</option><option>작품·공연</option><option>공직</option></select><div id="pol" class="tiny"></div><button class="btn primary wide mt">루키 등재 신청 (데모)</button></form></section>
    <section class="card"><h2>검토 시간 (패스트트랙)</h2><table class="tbl"><tr><th>서비스</th><th class="r">가격</th><th class="r">목표</th></tr><tr><td>일반 등록</td><td class="r">무료</td><td class="r">7영업일</td></tr><tr><td>빠른 등록 검토</td><td class="r">49,000원</td><td class="r">48시간</td></tr><tr><td>긴급 등록 검토</td><td class="r">99,000원</td><td class="r">24시간</td></tr></table><p class="small mt"><b>검토 시간만 팝니다.</b> 기한 안에 검토를 마치지 못하면 판정과 무관하게 전액 환불, 기한을 지켰다면 기각돼도 환불 없음. 결제는 공개 후.</p><p class="tiny">프리미엄은 사람이 보는 노출과 서비스 수준만 삽니다. 사실 판정·AI 공급 내용은 결제와 무관합니다.</p></section>`;
  const pol = $('#pol'); $('#cc').onchange = e => { pol.textContent = e.target.value === '공직' ? '공직 항목은 선거일 100일 전부터 선거일까지 유료 노출이 전면 정지되고 공식 기록 속성만 접수합니다.' : ''; };
  $('#cf').addEventListener('submit', e => { e.preventDefault(); sheet('접수 (데모)', `<span class="tag rookie">루키 등재 신청</span><p class="mt"><b>${esc($('#cn').value)}</b> 접수 번호 <b>R-${Date.now().toString().slice(-6)}</b></p><p class="small mt">실서비스: 본인 확인(이메일·휴대전화) → 공개 근거 확인 → 동명이인 병합 검사 → "루키 · 본인 제공" 표시로 게시. 본인 제공 속성은 AI Lab에 나가지 않습니다.</p><button class="btn primary wide mt" data-close>닫기</button>`); });
}

/* ---------- D9 report ---------- */
function renderReport(){
  const types = ['개인정보 정정·삭제', '사칭', '명예훼손 주장', '저작권', '사실 오류', '미성년자 정보'];
  /* security-ok: static demo template; dynamic values pass esc() */ view.innerHTML = `<section class="card"><h1 class="px">정정·신고 센터</h1><p class="small mt">무료이며 회원이 아니어도 됩니다. 요청 원문과 신원은 공개되지 않고 통계만 공개합니다.</p>
    <form id="rf" class="stack mt"><label class="lbl">유형</label><div class="choice" id="rt">${types.map(t => `<button type="button" data-t="${t}">${t}</button>`).join('')}</div><label class="lbl" for="re">항목</label><select class="in" id="re">${D.E.map(e => `<option value="${e.slug}">${esc(e.name)}</option>`).join('')}</select><label class="lbl" for="rfld">속성 (선택)</label><input class="in" id="rfld" placeholder="예: 출생연도"><label class="lbl" for="rr">사유</label><textarea class="in" id="rr" required placeholder="사실과 출처 중심으로"></textarea><label class="lbl" for="rc">연락처 (비공개)</label><input class="in" id="rc" placeholder="이메일 또는 전화"><button class="btn primary wide mt">접수 (데모)</button></form></section>
    <section class="card plain"><h3>처리 목표 (내부)</h3><table class="tbl mt"><tr><td>주민번호·전화·주소 패턴</td><td class="r">자동 즉시 차단</td></tr><tr><td>미성년자 · 성범죄 피해 정보</td><td class="r">즉시 우선</td></tr><tr><td>사칭</td><td class="r">2시간</td></tr><tr><td>명예훼손 · 개인정보 정정 · 저작권</td><td class="r">24시간</td></tr><tr><td>일반 사실 오류</td><td class="r">48시간</td></tr><tr><td>재심</td><td class="r">7영업일</td></tr></table><p class="tiny mt">법정 기한이 아닌 내부 목표입니다. 권리침해 신고와 정정은 결제 여부와 무관하게 무료입니다.</p></section>`;
  let t = ''; $$('#rt button').forEach(b => b.onclick = () => { t = b.dataset.t; $$('#rt button').forEach(x => x.classList.toggle('on', x === b)); });
  $('#rf').addEventListener('submit', e => { e.preventDefault(); if (!t) { toast('유형을 선택하세요'); return; } const urgent = /미성년|개인정보/.test(t); sheet('접수 완료 (데모)', `<span class="tag ${urgent ? 'gN' : 'ai'}">${esc(t)}</span><p class="mt">접수 번호 <b>N-${Date.now().toString().slice(-6)}</b></p>${urgent ? '<p class="small mt">해당 속성은 접수 즉시 비공개 처리됩니다(실서비스). CDN 캐시는 purge 후 최대 1시간 안에 사라집니다.</p>' : '<p class="small mt">검수자가 아닌 편집자 큐로 들어갑니다. 결과는 연락처로 통지합니다.</p>'}<p class="tiny mt">요청 원문·신원·증빙은 비공개 보관됩니다.</p><button class="btn primary wide mt" data-close>닫기</button>`); });
}

/* ---------- D10 feed ---------- */
function renderFeed(){
  const changes = allChanges();
  /* security-ok: static demo template; dynamic values pass esc() */ view.innerHTML = `<section class="card"><h1 class="px">탐색</h1><form class="row mt" id="sform"><input class="in" name="q" placeholder="사실·인물·출처 검색" aria-label="검색어"><button class="btn primary">찾기</button></form><div class="filters"><a class="btn sm ghost" href="#/dir">범주 디렉터리</a><a class="btn sm ghost" href="#/random"><span class="ico ico-random"></span>아무 방이나</a></div></section>
  <section class="card"><h2><span class="ico ico-explore"></span>지금 뜨는 주제</h2><div class="hot">${D.HOT.map(hotItem).join('')}</div></section>
  <section class="card"><h2><span class="ico ico-fact"></span>방금 고쳐진 사실</h2>${changes.map(changeItem).join('')}</section>
  <section class="card"><h2><span class="ico ico-talk"></span>의견 게시판</h2>${Object.entries(D.TALK).map(([k, items]) => { const [slug, f] = k.split('|'); const e = ent(slug); const last = items[items.length - 1]; return `<a class="chg" href="#/e/${slug}/talk?f=${encodeURIComponent(f)}" style="text-decoration:none;color:inherit"><b>${esc(e.name)} · ${esc(f)}</b><span class="small">${esc(last.who)}: ${esc(last.body)}</span></a>`; }).join('')}</section>`;
  $('#sform').addEventListener('submit', e => { e.preventDefault(); go('/search?q=' + encodeURIComponent(e.target.q.value)); });
}

/* ---------- D11 review ---------- */
function renderReview(){
  const r = D.REVIEW; const e = ent(r.e);
  /* security-ok: static demo template; dynamic values pass esc() */ view.innerHTML = `<section class="card"><div class="row between"><h1 class="px">검수 카드</h1><span class="tag ai">읽기 전용 · 데모</span></div><p class="small mt">검수자(Reviewer 이상)가 보는 화면입니다. 득표와 기여자 등급은 평가 전까지 숨깁니다. 본인·관계자 항목은 배정되지 않습니다.</p>
    <div class="card plain mt"><b>${esc(e.name)} · ${esc(r.f)}</b><div class="diff mt"><span class="old">${esc(r.before)}</span><span>→</span><span class="new">${esc(r.after)}</span></div><dl class="kv mt"><dt>발표 주체</dt><dd>${esc(r.by)}</dd><dt>발표일</dt><dd>${r.when}</dd><dt>유효일</dt><dd>${r.vu}</dd><dt>출처</dt><dd>${esc(r.src)}</dd><dt>중복</dt><dd>${esc(r.dup)}</dd><dt>원문 위치</dt><dd class="tiny">${esc(D.NOTICE.url)}</dd></dl></div>
    <h3 class="mt mb">근거 평가</h3><div class="choice">${r.options.map(o => `<button disabled>${o}</button>`).join('')}</div><p class="tiny mt">판정 사유 필수. 승인·기각 모두 +500 P(사후 재검수에서 뒤집히면 회수). 검수자에게 결제 정보는 보이지 않습니다.</p></section>`;
}

/* ---------- propose / user / missing ---------- */
function renderPropose(){
  const items = []; D.E.forEach(e => claimsOf(e).forEach(c => { if (c.st === 'ai') items.push({ e, c }); }));
  /* security-ok: static demo template; dynamic values pass esc() */ view.innerHTML = `<section class="card"><h1 class="px">무엇을 고칠까요?</h1><p class="small mt">AI 초안이거나 비어 있는 속성입니다. 하나 골라 출처와 함께 고쳐 주세요.</p><div class="sres mt">${items.map(({ e, c }) => `<a href="#/e/${e.slug}/edit/${encodeURIComponent(c.f)}"><div class="row between"><span><b>${esc(e.name)}</b> · ${esc(c.f)}</span>${tagSt(c)}</div><div class="small">${esc(c.v || '빈 속성')}</div></a>`).join('')}</div></section>`;
}
function renderUser(h){
  const u = D.USERS.find(x => x.h === h); const me = !u && (h === nick());
  const t = crewOf(u);
  /* security-ok: static demo template; dynamic values pass esc() */ view.innerHTML = `<div class="room"><div class="wtitle"><i></i><i></i><i></i> ${esc(h)}의 방</div>${userRoom(me ? S.roomTheme : 'day', u ? u.badges : S.badges, h, t.flag)}<div class="body"><div class="row between"><div><b style="font-size:17px">${esc(h)}</b> <span class="small">· ${esc(u ? u.title : '새내기')}</span>${u && u.verified ? ' <span class="tag official">★ 크리에이터 인증 Ⅰ</span>' : ''}</div><span class="lvl">Lv.${u ? u.level : level()}</span></div><div class="small mt">${esc(u ? u.grade : 'Contributor')} · ${t.flag} ${esc(t.name)} · 채택 ${u ? u.accepted : S.props.filter(p => p.status === '승인').length}건</div><div class="row mt"><button class="btn sm ghost" onclick="location.hash='#/report'">사칭 신고</button></div><p class="tiny mt">공개: 닉네임·칭호·배지·채택 수. 이메일·실명·잔액·주소는 공개되지 않습니다.</p></div></div>`;
}
/* security-ok: static demo template; dynamic values pass esc() */ function renderMissing(){ view.innerHTML = `<div class="card"><div class="empty"><span class="ico ico-search"></span>없는 페이지예요.<br><a class="btn sm mt" href="#/home">홈으로</a></div></div>`; }

/* ---------- sides / ticker / search / skin ---------- */
function renderSides(){
  renderStrip();
  const L = $('#sideL'), R = $('#sideR');
  if (L) {
    const done = missionState(); const t = myTeam();
    /* security-ok: static demo template; dynamic values pass esc() */ L.innerHTML = `<div class="card" style="padding:0;overflow:hidden"><h2 style="margin:0;border-radius:3px 3px 0 0">누리의 관측실</h2>${obsRoom(176, 4, '○○에 대해서 알려줄래?')}<div style="padding:12px"><div class="bubble up"><div class="who">누리 AI</div>${esc(S.nick ? NURI.back(nick()) : NURI.hello)}</div></div></div>
    <div class="card"><h2>내 레벨</h2><div class="row between"><b>${esc(nick())}</b><span class="lvl">Lv.${level()}</span></div><div class="progress"><i style="width:${(S.pts % 2000) / 20}%"></i></div><div class="row between small"><span class="pts num">${fmt(S.pts)} P</span><span class="tiny">연속 출석 ${S.att.streak}일</span></div><div class="row mt" style="gap:4px">${S.badges.slice(0, 3).map(b => `<span class="badge" style="width:30px;height:30px;font-size:13px" title="${esc(b)}">${badgeIcon(b)}</span>`).join('')}</div><a class="btn sm wide mt" href="#/me">내 방</a></div>
    <div class="card"><h2>오늘의 미션 ${done.length}/${D.MISSIONS.length}</h2><ul class="list">${D.MISSIONS.slice(0, 3).map(m => `<li class="row between small"><span>${m.name}</span>${done.includes(m.id) ? '<span class="tag verified">완료</span>' : `<span class="pts">+${fmt(m.reward)}</span>`}</li>`).join('')}</ul></div>
    <div class="card"><h2>내 크루</h2><div class="row between small"><span>${t.flag} <b>${esc(t.name)}</b></span><span class="tiny">${t.members}명 · ${crewRank()}위</span></div><div class="crewrow mt">${[{ h:nick(), state:'accepted' }, ...crew()].map(m => `<span class="av ${m.state}" style="width:28px;height:28px;font-size:10px" title="${esc(m.h)}">${esc(m.h.slice(0, 2))}</span>`).join('')}<a class="av add" style="width:28px;height:28px" href="#/me/crew" aria-label="크루에 초대">＋</a></div></div>
    <div class="card plain"><a class="small" href="#/report"><span class="ico ico-shield"></span> 정정·신고 센터</a><br><a class="small" href="#/claim"><span class="ico ico-mail"></span> 당사자 등재 신청</a></div>
    <a class="btn ghost wide" href="#/random"><span class="ico ico-random"></span>아무 방이나 놀러가기</a>`;
    const lb = crewBoard(); const mine = lb.findIndex(x => x.mine);
    const rows = lb.slice(0, 3).concat(mine >= 3 ? [lb[mine]] : []);
    /* security-ok: static demo template; dynamic values pass esc() */ R.innerHTML = `<section class="card top10" id="top10pc" data-exp="1" aria-label="지금 뜨는 주제 · 자주 검색 상위"></section>
    <div class="card"><h2>방금 고쳐진 사실</h2>${allChanges().slice(0, 3).map(c => `<div class="chg small"><b>${esc(ent(c.e).name)} · ${esc(c.f)}</b><span><span class="strike">${esc(c.from)}</span> → <b>${esc(c.to)}</b></span><span class="tiny">${esc(c.who)} · ${esc(c.t)}</span></div>`).join('')}<a class="btn sm ghost wide mt" href="#/feed">더 보기</a></div>
    <div class="card"><h2>크루 리더보드 · 주간</h2><ol class="lb">${rows.map(x => `<li><span class="rank">${lb.indexOf(x) + 1}</span><span>${x.flag} ${esc(x.name)}${x.mine ? ' <span class="tag verified">내 크루</span>' : ''}</span><span class="num small pts">${fmt(x.score)}</span></li>`).join('')}</ol></div>`;
  }
  renderTop10();
}
/* security-ok: static demo template; dynamic values pass esc() */ function renderStrip(){ const el = $('#strip'); if (el) el.innerHTML = `<b>${esc(nick())}</b>의 관측 노트 · 데모 · 보유 <b>${fmt(S.pts)} P</b> · 연속 출석 <b>${S.att.streak}</b>일 · Lv.${level()}`; }
/* ---------- TOP 10 (지금 뜨는 주제 · 자주 검색 상위) ---------- */
let tIdx = 0, tExp = false, tTab = 'hot', tTimer = 0;
function topItems(){ return tTab === 'hot' ? D.HOT.map((h, i) => ({ t:h.t, href:`#/e/${h.e}?f=${encodeURIComponent(h.f)}`, d:D.HOT_DELTA[i], s:h.s })) : D.TOPQ.map(([q, d]) => ({ t:q, href:'#/search?q=' + encodeURIComponent(q), d })); }
function top10Html(full){
  const items = topItems(); const cur = items[tIdx % items.length];
  return `<div class="ptabs"><button type="button" data-ttab="hot" class="${tTab === 'hot' ? 'on' : ''}">지금 뜨는 주제</button><button type="button" data-ttab="q" class="${tTab === 'q' ? 'on' : ''}">자주 검색 상위</button><span class="r">1~10 · 가상</span></div>
  <div class="roll"><b class="rk">${tIdx % items.length + 1}</b><a class="t" href="${cur.href}">${esc(cur.t)} <small class="c ${dcls(cur.d)}">${cur.d}</small></a><span class="ud"><button type="button" data-tstep="-1" aria-label="이전 순위">▲</button><button type="button" data-tstep="1" aria-label="다음 순위">▼</button></span>${full ? '' : `<button type="button" class="ex" data-texp aria-expanded="${tExp}">${tExp ? '접기 ▴' : '1~10 펼치기 ▾'}</button>`}</div>
  <ol class="rank ${full ? '' : 'scroll5'}">${items.map((it, i) => `<li><span class="n">${i + 1}</span><a class="t" href="${it.href}">${esc(it.t)}${full && it.s ? `<small>${esc(it.s.slice(0, 16))}…</small>` : ''}</a><span class="c ${dcls(it.d)}">${it.d}</span></li>`).join('')}</ol>${full ? '<div class="scrollhint">탭하면 해당 문서의 빈 칸으로 · 10분마다 갱신 (가상)</div>' : '<div class="scrollhint">↓ 스크롤해서 6~10 · 탭하면 해당 문서의 빈 칸으로</div>'}`;
}
function renderTop10(){
  /* security-ok: static demo template; dynamic values pass esc() */ const m = $('#top10m'); if (m) { m.dataset.exp = tExp ? '1' : '0'; m.innerHTML = top10Html(false); }
  /* security-ok: static demo template; dynamic values pass esc() */ const p = $('#top10pc'); if (p) p.innerHTML = top10Html(true);
  $$('[data-ttab]').forEach(b => b.onclick = () => { tTab = b.dataset.ttab; tIdx = 0; renderTop10(); });
  $$('[data-tstep]').forEach(b => b.onclick = () => { tIdx = (tIdx + Number(b.dataset.tstep) + 10) % 10; renderTop10(); });
  $$('[data-texp]').forEach(b => b.onclick = () => { tExp = !tExp; renderTop10(); });
}
function startRoll(){
  clearInterval(tTimer); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  tTimer = setInterval(() => { if (document.hidden || !$$('.roll').length) return; tIdx = (tIdx + 1) % 10; const cur = topItems()[tIdx];
    /* security-ok: static demo template; dynamic values pass esc() */ $$('.roll').forEach(r => { r.querySelector('.rk').textContent = tIdx + 1; const a = r.querySelector('a.t'); a.href = cur.href; a.innerHTML = `${esc(cur.t)} <small class="c ${dcls(cur.d)}">${cur.d}</small>`; }); }, 3000);
}
$('#searchbtn').onclick = () => sheet('검색', `<form id="qs" class="row"><input class="in" name="q" placeholder="○○에 대해서 알려줄래?" aria-label="검색어" autofocus autocomplete="off"><button class="btn primary">찾기</button></form><div id="qres" class="sres mt"><p class="tiny">예: 루메, 공연 날짜, 영업시간, 주최사 공지</p></div><div class="row mt"><a class="btn sm ghost" href="#/dir" data-close>범주 디렉터리</a><a class="btn sm ghost" href="#/random" data-close>아무 방이나</a></div>`, box => {
  const f = $('#qs', box), res = $('#qres', box);
  /* security-ok: static demo template; dynamic values pass esc() */ f.q.oninput = () => { const r = searchAll(f.q.value); res.innerHTML = r.ents.slice(0, 5).map(entRow).join('') + r.claims.slice(0, 4).map(({ e, c }) => `<a href="#/e/${e.slug}?f=${encodeURIComponent(c.f)}" data-close><div class="row between"><span><b>${esc(e.name)}</b> · ${esc(c.f)}</span>${tagSt(c)}</div><div class="small">${esc(c.v || '(빈 값)')}</div></a>`).join('') || (f.q.value ? `<div class="empty small">${esc(NURI.nores)} <a href="#/claim" data-close>등재 신청</a></div>` : ''); $$('a', res).forEach(a => a.setAttribute('data-close', '')); };
  f.onsubmit = e => { e.preventDefault(); closeSheet(); go('/search?q=' + encodeURIComponent(f.q.value)); };
});
/* security-ok: static demo template; dynamic values pass esc() */ function applySkin(){ const dark = S.skin ? S.skin === 'night' : matchMedia('(prefers-color-scheme: dark)').matches; document.documentElement.dataset.skin = dark ? 'night' : 'day'; const b = $('#skin'); b.innerHTML = `<span class="ico ${dark ? 'ico-sun' : 'ico-moon'}"></span>`; b.setAttribute('aria-label', dark ? '낮 스킨으로' : '밤 스킨으로'); }
$('#skin').onclick = () => { S.skin = document.documentElement.dataset.skin === 'night' ? 'day' : 'night'; save(); applySkin(); };
applySkin();
/* security-ok: static demo template; dynamic values pass esc() */ $('#brandmk').innerHTML = pix('nuriface', 2);
/* security-ok: static demo template; dynamic values pass esc() */ $('.rings').innerHTML = '<i></i>'.repeat(14);
try { $('#fav').href = 'data:image/svg+xml;utf8,' + encodeURIComponent(pix('nuriface', 1).replace(' class="px"', '').replace(' aria-hidden="true"', '').replace('<rect', '<rect width="9" height="7" fill="#4A86C5"/><rect')); } catch {}
startRoll();
/* keyboard: hide tabs while typing on mobile */
document.addEventListener('focusin', e => { if (e.target.matches('input,textarea') && innerWidth < 801) document.body.classList.add('hidekb'); });
document.addEventListener('focusout', () => document.body.classList.remove('hidekb'));
route();
})();
