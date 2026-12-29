/* 소개 페이지와 LLM Lab이 함께 쓰는 캔버스 도구 */
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
const WAS = [255, 155, 125], OK = [140, 240, 208];
export const color = (t, a) => `rgba(${WAS.map((v, i) => Math.round(mix(v, OK[i], t))).join(',')},${a})`;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const KEEP = 'ai-news-hub-motion';
/* 기기의 동작 줄이기 설정을 따르되, 방문자가 직접 고른 값이 있으면 그 값을 쓴다 */
const chosen = (() => { try { return localStorage.getItem(KEEP); } catch { return null; } })();
let paused = chosen ? chosen === 'off' : reduce.matches;
const redraws = [];

/* 화면에 보일 때만 그린다 */
export function scene(canvas, { setup, draw }) {
  const g = canvas.getContext('2d');
  if (!g) return { once() {}, reset() {}, limit() {} };
  let w = 0, h = 0, sharp = 2, visible = false, raf = 0, last = 0;
  const frame = now => {
    raf = 0;
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    draw(g, w, h, paused ? 0 : dt, now / 1000);
    if (visible && !paused) raf = requestAnimationFrame(frame);
  };
  const once = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const reset = () => {
    const r = canvas.getBoundingClientRect(), d = Math.min(sharp, devicePixelRatio || 1);
    w = r.width; h = r.height; canvas.width = w * d; canvas.height = h * d; g.setTransform(d, 0, 0, d, 0, 0);
    setup(g, w, h); once();
  };
  new ResizeObserver(reset).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) once(); }).observe(canvas);
  redraws.push(once);
  /* 느린 기기에서 해상도를 낮춘다 */
  return { once, reset, limit(v) { sharp = v; reset(); } };
}
export const isPaused = () => paused;

/* 움직임 멈추기 단추. 반환한 함수를 부르면 단추 글자를 다시 쓴다 */
export function motionButton(button, text) {
  const label = () => { button.textContent = text(paused); button.parentElement.classList.toggle('still', paused); };
  const set = v => { paused = v; label(); redraws.forEach(f => f()); };
  button.hidden = false; label();
  button.addEventListener('click', () => { set(!paused); try { localStorage.setItem(KEEP, paused ? 'off' : 'on'); } catch {} });
  reduce.addEventListener('change', e => set(e.matches));
  return label;
}

/* 정정이 퍼지는 망. place(w, h)는 중심과 반지름을 정한다 */
export function network(canvas, { place, auto = 0 }) {
  let nodes = [], hub = { x: 0, y: 0 }, wave = -1, reach = 1, sent = false, idle = auto ? auto - 1 : 0;
  const send = () => { nodes.forEach(n => { n.p = 0; n.hit = 0; }); wave = 0; sent = true; idle = 0; };
  const s = scene(canvas, {
    setup(_g, w, h) {
      const { x, y, r: R } = place(w, h), count = w < 821 ? 90 : 170, old = nodes; hub = { x, y }; reach = R * 1.15;
      nodes = Array.from({ length: count }, (_, i) => {
        const r = R * Math.sqrt((i + 3) / (count + 2)), a = i * 2.39996;
        return { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, r, p: old[i]?.p ?? 0, hit: 0, s: 2.2 + (i * 7 % 5) * .55, a };
      });
    },
    draw(g, w, h, dt, t) {
      g.clearRect(0, 0, w, h);
      if (auto && wave < 0 && (idle += dt) > auto) send();
      if (wave >= 0) { wave = dt ? wave + dt * reach * .62 : reach * 2; if (wave > reach * 1.6) wave = -1; }
      const front = wave < 0 ? (sent ? Infinity : -1) : wave;
      for (const n of nodes) {
        if (front > n.r && n.p < 1) { if (!n.p) n.hit = 1; n.p = dt ? Math.min(1, n.p + dt * 3) : 1; }
        n.hit = Math.max(0, n.hit - dt * 1.4);
        const x = n.x + Math.sin(t * .6 + n.a * 3) * 3, y = n.y + Math.cos(t * .5 + n.a * 2) * 3;
        g.strokeStyle = color(n.p, .07 + n.hit * .35); g.lineWidth = 1; g.beginPath(); g.moveTo(hub.x, hub.y); g.lineTo(x, y); g.stroke();
        if (n.hit) { g.fillStyle = color(1, n.hit * .28); g.beginPath(); g.arc(x, y, n.s + n.hit * 12, 0, 7); g.fill(); }
        g.fillStyle = color(n.p, .92); g.beginPath(); g.arc(x, y, n.s + n.hit * 2, 0, 7); g.fill();
      }
      if (wave >= 0 && wave < reach * 1.5) { g.strokeStyle = `rgba(255,255,255,${Math.max(0, .75 * (1 - wave / (reach * 1.5)))})`; g.lineWidth = 2; g.beginPath(); g.arc(hub.x, hub.y, wave, 0, 7); g.stroke(); }
      g.fillStyle = '#fff'; g.beginPath(); g.arc(hub.x, hub.y, 9, 0, 7); g.fill();
    },
  });
  return { send() { send(); s.once(); } };
}

/* 언어: 주소의 ?lang, 지난 선택, 브라우저 언어 순서로 정한다 */
export const LANGS = ['ko', 'en', 'zh'];
export const HTML_LANG = { ko: 'ko', en: 'en', zh: 'zh-CN' };
export function pickLang() {
  const q = new URLSearchParams(location.search).get('lang'); if (LANGS.includes(q)) return q;
  try { const s = localStorage.getItem('ai-news-hub-lang'); if (LANGS.includes(s)) return s; } catch {}
  const n = (navigator.language || 'ko').toLowerCase(); return n.startsWith('zh') ? 'zh' : n.startsWith('ko') ? 'ko' : 'en';
}
export function rememberLang(lang) {
  document.documentElement.lang = HTML_LANG[lang];
  try { localStorage.setItem('ai-news-hub-lang', lang); } catch {}
  try { const u = new URL(location.href); u.searchParams.set('lang', lang); history.replaceState(null, '', u); } catch {}
  document.querySelectorAll('#lang [data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  document.querySelectorAll('[data-docs]').forEach(a => { a.href = lang === 'ko' ? '/LLMLab/docs' : `/LLMLab/docs/${lang}`; });
  for (const k of ['terms', 'privacy']) document.querySelectorAll(`[data-${k}]`).forEach(a => { a.href = lang === 'ko' ? `/${k}` : `/${k}/${lang}`; });
  document.querySelectorAll('[data-sandbox]').forEach(a => { a.href = lang === 'ko' ? '/LLMLab/sandbox' : `/LLMLab/sandbox/${lang}`; });
}
