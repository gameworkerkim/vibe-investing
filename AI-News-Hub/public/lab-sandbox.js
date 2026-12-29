/* API 모의 시험: 시험 키로 /api/v1을 호출해 응답을 보여 준다. 키는 sessionStorage에만 둔다. */
import { LANGS, pickLang, rememberLang } from './motion.js';

const T = {
  ko: {
    title: 'API 모의 시험 · AI News Hub LLM Lab', desc: '시험 키(anh_test_)로 AI News Hub LLM Lab API(/api/v1)를 브라우저에서 바로 호출해 보는 페이지입니다. 응답은 가상 데이터이며 과금되지 않습니다.',
    skip: '본문으로 이동', 'nav-docs': '연동 문서', 'tab-docs': '연동 문서', 'tab-sandbox': 'API 모의 시험', badge: '시험 환경 · 가상 데이터', 'title': 'API 모의 시험',
    lead: '시험 키로 /api/v1을 실제 서버에 호출해 봅니다. 응답은 가상의 그룹 NOVALINE 데이터이며, 정정·근거 충돌·철회·공급 중단이 모두 들어 있어 클라이언트의 모든 경로를 미리 확인할 수 있습니다. 시험 키 호출은 과금하지 않습니다.',
    'key-title': '1. 시험 키', 'key-note': '키는 이 탭의 세션 저장소에만 두고, 이 사이트의 /api/v1 호출에만 보냅니다. 탭을 닫으면 지워집니다. 시험 키는 LLM Lab 문의로 요청하면 발급해 드립니다.',
    'key-label': '시험 키', show: '보기', hide: '숨기기', save: '저장', forget: '지우기', 'key-saved': '키를 이 탭에 저장했습니다 ({p}…).', 'key-none': '저장된 키가 없습니다.', 'key-bad': '키 형식이 아닙니다. anh_test_로 시작하는 52자 키를 넣어 주세요.',
    'preset-title': '2. 요청 고르기', 'preset-note': '자주 쓰는 요청을 골라 보내거나, 아래에서 경로와 본문을 직접 고쳐 보내십시오.', method: '메서드', path: '경로', send: '보내기', 'body-label': '요청 본문 (POST일 때만 보냅니다)',
    'resp-title': '3. 응답', 'resp-empty': '아직 보낸 요청이 없습니다.', 'resp-line': '{status} {text} · {ms}ms · X-Request-Id {rid}', 'resp-nobody': '(본문 없음)', 'resp-fail': '요청을 보내지 못했습니다: {e}', 'need-key': '먼저 시험 키를 저장하세요.',
    'curl-title': '같은 요청을 터미널에서', 'next-title': '다음 단계',
    'next-1': '응답 형식은 연동 문서의 데이터 형식 페이지와 OpenAPI 파일에 있습니다. 모르는 필드는 무시하십시오.', 'next-2': '410 응답의 tombstone.required_action을 따르는 코드를 먼저 만드십시오. 공급 중단은 사본 삭제, 철회는 사용 중지입니다.', 'next-3': '실데이터 키, 변경 기록, 스냅샷, 웹훅, MCP는 단계별로 열립니다. 열리는 대로 연동 문서에 표시합니다.',
    'link-docs': '연동 문서 보기', 'link-contact': '시험 키 요청하기', footer: '운영 주체 베타랩스 (Betalabs Inc.)', terms: '데이터 이용약관', privacy: '개인정보 처리방침',
    p: { search: '검색: 공연 도시 수', entities: '엔터티 찾기: 노바라인 (동명이인 포함)', entity: '엔터티 하나', 'entity-claims': '엔터티의 문장 목록', corrected: '정정된 문장 (clm_501)', versions: '정정 이력', disputed: '근거 충돌 문장 포함 검색', article: '기사와 문장', withdrawn: '410 공급 중단 (사본 삭제)', retracted: '410 철회 (사용 중지)', etag: '304 바뀌지 않음 (If-None-Match)', account: '계정과 한도', usage: '이달 사용량', keys: '내 키 목록', notfound: '404 없는 문장', badparam: '400 잘못된 매개변수', badkey: '401 잘못된 키' },
  },
  en: {
    title: 'API sandbox · AI News Hub LLM Lab', desc: 'Call the AI News Hub LLM Lab API (/api/v1) from your browser with a test key (anh_test_). Responses are fictional data and are never billed.',
    skip: 'Skip to content', 'nav-docs': 'Integration docs', 'tab-docs': 'Integration docs', 'tab-sandbox': 'API sandbox', badge: 'Test environment · fictional data', 'title': 'API sandbox',
    lead: 'Send real requests to /api/v1 with a test key. The answers are the fictional group NOVALINE, and the set includes a correction, a dispute, a retraction and a withdrawal, so you can exercise every client path before real data exists. Test-key calls are never billed.',
    'key-title': '1. Test key', 'key-note': 'The key stays in this tab\'s session storage and is sent only to /api/v1 on this site. Closing the tab clears it. Ask for a test key through the LLM Lab inquiry form.',
    'key-label': 'Test key', show: 'Show', hide: 'Hide', save: 'Save', forget: 'Forget', 'key-saved': 'Key saved in this tab ({p}…).', 'key-none': 'No key saved.', 'key-bad': 'That is not a key. Paste the 52-character key that starts with anh_test_.',
    'preset-title': '2. Pick a request', 'preset-note': 'Pick a common request, or edit the path and body below and send your own.', method: 'Method', path: 'Path', send: 'Send', 'body-label': 'Request body (sent with POST only)',
    'resp-title': '3. Response', 'resp-empty': 'Nothing sent yet.', 'resp-line': '{status} {text} · {ms} ms · X-Request-Id {rid}', 'resp-nobody': '(no body)', 'resp-fail': 'The request could not be sent: {e}', 'need-key': 'Save a test key first.',
    'curl-title': 'The same request from a terminal', 'next-title': 'Next steps',
    'next-1': 'Response shapes are on the data types page of the docs and in the OpenAPI file. Ignore fields you do not know.', 'next-2': 'Build the code that follows tombstone.required_action in 410 answers first: delete copies for withdrawals, stop using for retractions.', 'next-3': 'Live keys, the change log, snapshots, webhooks and MCP open phase by phase. The docs mark each one as it opens.',
    'link-docs': 'Read the docs', 'link-contact': 'Request a test key', footer: 'Operator: Betalabs Inc.', terms: 'Data terms', privacy: 'Privacy Policy',
    p: { search: 'Search: concert city count', entities: 'Find entities: NOVALINE (with namesakes)', entity: 'One entity', 'entity-claims': 'Claims about an entity', corrected: 'A corrected claim (clm_501)', versions: 'Correction history', disputed: 'Search including disputed claims', article: 'An article with its claims', withdrawn: '410 withdrawn (delete copies)', retracted: '410 retracted (stop using)', etag: '304 not modified (If-None-Match)', account: 'Account and limits', usage: 'Usage this month', keys: 'My keys', notfound: '404 unknown claim', badparam: '400 invalid parameter', badkey: '401 wrong key' },
  },
  zh: {
    title: 'API 模拟测试 · AI News Hub LLM Lab', desc: '使用测试密钥（anh_test_）在浏览器中直接调用 AI News Hub LLM Lab API（/api/v1）。响应为虚构数据，不计费。',
    skip: '跳到正文', 'nav-docs': '接入文档', 'tab-docs': '接入文档', 'tab-sandbox': 'API 模拟测试', badge: '测试环境 · 虚构数据', 'title': 'API 模拟测试',
    lead: '用测试密钥向 /api/v1 发送真实请求。响应是虚构组合 NOVALINE 的数据，其中包含更正、证据冲突、撤回和停止供应，可在正式数据上线前验证客户端的全部路径。测试密钥的调用不计费。',
    'key-title': '1. 测试密钥', 'key-note': '密钥仅保存在本标签页的会话存储中，只会发送到本站的 /api/v1。关闭标签页即清除。可通过 LLM Lab 咨询表单申请测试密钥。',
    'key-label': '测试密钥', show: '显示', hide: '隐藏', save: '保存', forget: '清除', 'key-saved': '密钥已保存在本标签页（{p}…）。', 'key-none': '尚未保存密钥。', 'key-bad': '这不是密钥格式。请粘贴以 anh_test_ 开头的 52 位密钥。',
    'preset-title': '2. 选择请求', 'preset-note': '选择常用请求发送，或在下方修改路径与正文后自行发送。', method: '方法', path: '路径', send: '发送', 'body-label': '请求正文（仅 POST 时发送）',
    'resp-title': '3. 响应', 'resp-empty': '尚未发送请求。', 'resp-line': '{status} {text} · {ms} ms · X-Request-Id {rid}', 'resp-nobody': '（无正文）', 'resp-fail': '请求发送失败：{e}', 'need-key': '请先保存测试密钥。',
    'curl-title': '在终端中发送同样的请求', 'next-title': '下一步',
    'next-1': '响应格式见文档的数据类型页面和 OpenAPI 文件。请忽略未知字段。', 'next-2': '请先实现遵循 410 响应中 tombstone.required_action 的代码：停止供应须删除副本，撤回须停止使用。', 'next-3': '正式数据密钥、变更记录、快照、Webhook 与 MCP 将分阶段开放，开放后会在接入文档中标明。',
    'link-docs': '查看接入文档', 'link-contact': '申请测试密钥', footer: '运营主体 Betalabs Inc.', terms: '数据使用条款', privacy: '隐私政策',
    p: { search: '检索：演出城市数', entities: '查找实体：NOVALINE（含同名）', entity: '单个实体', 'entity-claims': '实体相关句子', corrected: '已更正的句子（clm_501）', versions: '更正历史', disputed: '含证据冲突句子的检索', article: '文章及其句子', withdrawn: '410 停止供应（删除副本）', retracted: '410 撤回（停止使用）', etag: '304 未修改（If-None-Match）', account: '账户与限额', usage: '本月用量', keys: '我的密钥', notfound: '404 不存在的句子', badparam: '400 参数无效', badkey: '401 错误密钥' },
  },
};
const month = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 7);
const PRESETS = [
  { id: 'search', method: 'POST', path: '/search', body: { query: '노바라인 공연 도시', languages: ['ko', 'en'], limit: 5 } },
  { id: 'entities', method: 'GET', path: '/entities?q=' + encodeURIComponent('노바라인') },
  { id: 'entity', method: 'GET', path: '/entities/ent_88' },
  { id: 'entity-claims', method: 'GET', path: '/entities/ent_88/claims' },
  { id: 'corrected', method: 'GET', path: '/claims/clm_501' },
  { id: 'versions', method: 'GET', path: '/claims/clm_501/versions' },
  { id: 'disputed', method: 'POST', path: '/search', body: { query: 'Starline 첫 주 판매량', include_disputed: true } },
  { id: 'article', method: 'GET', path: '/articles/art_120' },
  { id: 'withdrawn', method: 'GET', path: '/claims/clm_377', err: true },
  { id: 'retracted', method: 'GET', path: '/claims/clm_505', err: true },
  { id: 'etag', method: 'GET', path: '/claims/clm_501', headers: { 'if-none-match': '"clm_501.v2"' } },
  { id: 'account', method: 'GET', path: '/account' },
  { id: 'usage', method: 'GET', path: '/usage?month=' + month() },
  { id: 'keys', method: 'GET', path: '/keys' },
  { id: 'notfound', method: 'GET', path: '/claims/clm_999', err: true },
  { id: 'badparam', method: 'GET', path: '/entities?q=' + encodeURIComponent('노바라인') + '&limit=0', err: true },
  { id: 'badkey', method: 'GET', path: '/entities/ent_88', badKey: true, err: true },
];
const KEY_RE = /^anh_(test|live)_[A-Za-z0-9_-]{43}$/, STORE = 'ai-news-hub-lab-key';
const $ = s => document.querySelector(s);
const key = { get: () => { try { return sessionStorage.getItem(STORE) || ''; } catch { return ''; } }, set: v => { try { v ? sessionStorage.setItem(STORE, v) : sessionStorage.removeItem(STORE); } catch {} } };
let lang = /\/sandbox\/(en|zh)\/?$/.exec(location.pathname)?.[1] ?? pickLang(), current = null, shown = false;
const t = (k, vars = {}) => Object.entries(vars).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), T[lang][k] ?? T.ko[k] ?? k);

function apply() {
  rememberLang(lang);
  history.replaceState(null, '', lang === 'ko' ? '/LLMLab/sandbox' : `/LLMLab/sandbox/${lang}`);
  document.title = t('title'); document.querySelector('meta[name=description]').content = t('desc');
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-lab]').forEach(a => { const u = new URL(a.getAttribute('href'), location.origin); u.searchParams.set('lang', lang); a.href = u.pathname + u.search + u.hash; });
  $('#toggle').textContent = t(shown ? 'hide' : 'show');
  document.querySelectorAll('#presets button').forEach(b => { b.textContent = t('p')[b.dataset.id] ?? b.dataset.id; });
  keyState();
}
function keyState() {
  const k = key.get(), el = $('#keystate');
  el.textContent = k ? t('key-saved', { p: k.slice(0, 15) }) : t('key-none'); el.className = 'small state ' + (k ? 'ok' : '');
}
function presetButtons() {
  const box = $('#presets');
  for (const p of PRESETS) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.id = p.id; b.className = p.err ? 'err' : ''; b.setAttribute('role', 'listitem');
    b.addEventListener('click', () => { pick(p); send(p); });
    box.append(b);
  }
}
function pick(p) {
  current = p;
  $('#method').value = p.method; $('#path').value = p.path; $('#body').value = p.body ? JSON.stringify(p.body, null, 2) : '';
  document.querySelectorAll('#presets button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === p.id)));
}
function curl(method, path, body, headers) {
  const parts = [`curl -sS -X ${method} '${location.origin}/api/v1${path.replace(/'/g, '%27')}'`, `-H 'Authorization: Bearer $ANH_TEST_KEY'`];
  for (const [k, v] of Object.entries(headers ?? {})) parts.push(`-H '${k}: ${v.replace(/'/g, '')}'`);
  if (body) parts.push(`-H 'Content-Type: application/json'`, `-d '${body.replace(/'/g, `'"'"'`)}'`);
  return parts.join(' \\\n  ');
}
async function send(p) {
  const method = $('#method').value, path = $('#path').value.trim(), rawBody = method === 'POST' ? $('#body').value.trim() : '', headers = p?.headers ?? {};
  const k = p?.badKey ? 'anh_test_' + 'x'.repeat(43) : key.get();
  $('#curl').textContent = curl(method, path, rawBody, headers);
  if (!k) { show('', t('need-key'), 's4'); return; }
  if (!/^\/[^\s]*$/.test(path)) { show('', t('resp-fail', { e: 'path' }), 's4'); return; }
  const btn = $('#send'); btn.disabled = true;
  const started = performance.now();
  try {
    const r = await fetch('/api/v1' + path, { method, headers: { authorization: `Bearer ${k}`, ...(rawBody ? { 'content-type': 'application/json' } : {}), ...headers }, body: rawBody || undefined });
    const text = await r.text(); let pretty = text;
    try { pretty = JSON.stringify(JSON.parse(text), null, 2); } catch {}
    const ms = Math.round(performance.now() - started), rid = r.headers.get('x-request-id') ?? '-', etag = r.headers.get('etag');
    show(pretty || t('resp-nobody'), t('resp-line', { status: r.status, text: r.statusText || '', ms, rid }) + (etag ? ` · ETag ${etag}` : ''), 's' + String(r.status)[0]);
  } catch (e) { show('', t('resp-fail', { e: e.message }), 's5'); } finally { btn.disabled = false; }
}
function show(body, line, cls) { $('#out code').textContent = body; const s = $('#status'); s.textContent = line; s.className = 'status ' + cls; }

presetButtons();
$('#keyform').addEventListener('submit', e => { e.preventDefault(); const v = $('#key').value.trim(); if (!KEY_RE.test(v)) { const el = $('#keystate'); el.textContent = t('key-bad'); el.className = 'small state bad'; return; } key.set(v); $('#key').value = ''; keyState(); });
$('#forget').addEventListener('click', () => { key.set(''); $('#key').value = ''; keyState(); });
$('#toggle').addEventListener('click', () => { shown = !shown; $('#key').type = shown ? 'text' : 'password'; $('#toggle').textContent = t(shown ? 'hide' : 'show'); });
$('#req').addEventListener('submit', e => { e.preventDefault(); send(current && $('#path').value.trim() === current.path && $('#method').value === current.method ? current : null); });
document.querySelectorAll('#lang [data-lang]').forEach(b => b.addEventListener('click', () => { if (LANGS.includes(b.dataset.lang)) { lang = b.dataset.lang; apply(); } }));
pick(PRESETS[0]); apply();
