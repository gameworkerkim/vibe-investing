import { clamp, color, isPaused, mix, motionButton, network, pickLang, rememberLang, scene } from '/motion.js';
import { GAME, PAIRS, T } from '/teaser-i18n.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
document.documentElement.classList.add('js');
let lang = pickLang(), font = '';

/* 1. 떠도는 문장이 빛을 지나면 확인된 문장으로 정렬된다 */
let items = [], beam = .5, aim = .5, top = 0, size = 20, touched = false;
const hero = $('#hero');
const stream = scene($('#stream'), {
  setup(g, w, h) {
    font = getComputedStyle(document.body).fontFamily;
    const box = $('.hero-in').getBoundingClientRect(), pairs = PAIRS[lang];
    top = box.bottom - hero.getBoundingClientRect().top + 34; size = w < 600 ? 16 : 22;
    const space = Math.max(120, h - top - (w < 600 ? 112 : 76)), n = clamp(Math.floor(space / (size * 2.6)), 3, 8);
    items = []; g.font = `700 ${size}px ${font}`;
    for (let l = 0; l < n; l++) {
      const y = top + (l + .5) * space / n, speed = (w < 600 ? 22 : 34) + (l * 13) % 22, row = [];
      let x = -((l * 97) % 180), k = l * 5;
      while (x < w + 320 || row.length < 3) {
        const [raw, ok] = pairs[k++ % pairs.length], width = Math.max(g.measureText(raw).width, g.measureText(ok).width) + size * 1.2;
        row.push({ x, y, raw, ok, width, speed, p: x + width / 2 > w * beam ? 1 : 0, seed: (items.length + row.length) * 1.7 });
        x += width + size * 2.6;
      }
      row.forEach(i => { i.loop = x - row[0].x; }); items.push(...row);
    }
  },
  draw(g, w, h, dt, t) {
    if (!touched && dt) aim = .5 + Math.sin(t * .35) * .16;
    beam = dt ? mix(beam, aim, 1 - Math.exp(-dt * 7)) : aim;
    const bx = beam * w; g.clearRect(0, 0, w, h);
    const y0 = top - 20, glow = g.createLinearGradient(bx - 190, 0, bx + 190, 0);
    glow.addColorStop(0, 'rgba(255,155,125,0)'); glow.addColorStop(.42, 'rgba(255,155,125,.13)'); glow.addColorStop(.5, 'rgba(255,255,255,.42)');
    glow.addColorStop(.58, 'rgba(140,240,208,.15)'); glow.addColorStop(1, 'rgba(140,240,208,0)');
    g.save(); g.fillStyle = glow; g.fillRect(bx - 190, y0, 380, h - y0);
    g.globalCompositeOperation = 'destination-in';
    const fade = g.createLinearGradient(0, y0, 0, h); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(.25, '#000'); fade.addColorStop(.8, '#000'); fade.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = fade; g.fillRect(0, y0, w, h - y0); g.restore();
    g.textBaseline = 'middle';
    for (const i of items) {
      i.x += i.speed * dt; if (i.x > w + 30) i.x -= i.loop;
      const cx = i.x + i.width / 2, goal = cx > bx ? 1 : 0;
      i.p = dt ? mix(i.p, goal, 1 - Math.exp(-dt * 6)) : goal;
      const off = 1 - i.p, wob = Math.sin(t * .8 + i.seed) * size * .75 * off, rot = Math.sin(t * .5 + i.seed * 2) * .13 * off;
      if (cx < -i.width || cx > w + i.width) continue;
      const flash = Math.max(0, 1 - Math.abs(cx - bx) / 70);
      g.save(); g.translate(cx, i.y + wob); g.rotate(rot); g.scale(1 + flash * .1, 1 + flash * .1);
      g.font = `700 ${size}px ${font}`; g.textAlign = 'center';
      const clean = i.p > .5, a = clean ? mix(.2, .95, (i.p - .5) * 2) : mix(.2, .62, (.5 - i.p) * 2);
      g.fillStyle = flash > .5 ? `rgba(255,255,255,${Math.max(a, .85)})` : color(i.p, a);
      g.fillText(clean ? i.ok : i.raw, 0, 0);
      if (clean) { const half = g.measureText(i.ok).width / 2 * (i.p - .5) * 2; g.fillStyle = color(1, .45); g.fillRect(-half, size * .78, half * 2, 1.5); }
      g.restore();
    }
  },
});
for (const type of ['pointermove', 'pointerdown']) hero.addEventListener(type, e => { touched = true; aim = clamp(e.clientX / innerWidth, .06, .94); if (isPaused()) stream.once(); });
hero.addEventListener('pointerleave', () => { touched = false; });

/* 2. 틀린 문장 찾기 */
const lines = $('#lines'), feedback = $('#feedback'), answer = $('#answer');
let found = new Set();
const node = (tag, text) => { const x = document.createElement(tag); x.textContent = text; return x; };
/* '{city}' 자리에 make(key)가 만든 요소를 넣는다 */
const fill = (el, text, make) => el.replaceChildren(...text.split(/(\{\w+\})/).map(p => /^\{/.test(p) ? make(p.slice(1, -1)) : p).flat());
const say = (text, good) => { feedback.textContent = text; feedback.classList.toggle('good', !!good); };
function drawAnswer() {
  const g = GAME[lang], n = found.size;
  fill($('#a'), g.answer, k => { const b = node('b', g[k][found.has(k) ? 1 : 0]); b.className = found.has(k) ? 'fixed' : ''; return b; });
  $('#cite').textContent = g.cite[n]; answer.classList.toggle('half', n === 1); answer.classList.toggle('done', n === 2); $('#again').hidden = n < 2;
}
function newGame() {
  const g = GAME[lang]; found = new Set(); $$('.hit').forEach(x => x.classList.remove('hit'));
  lines.replaceChildren(...g.lines.map(([text, ok]) => {
    const li = node('li', ''), b = node('button', ''), s = node('span', ''); b.type = 'button';
    fill(s, text, k => { b.dataset.key = k; return node('b', g[k][0]); }); if (ok) b.dataset.ok = ok;
    b.append(s); li.append(b); return li;
  }));
  say(g.start); drawAnswer();
}
lines.addEventListener('click', e => {
  const b = e.target.closest('button'), g = GAME[lang]; if (!b) return;
  if (b.dataset.ok) { b.classList.add('same'); say(b.dataset.ok, true); return; }
  const k = b.dataset.key; if (found.has(k)) return;
  $('b', b).replaceWith(node('del', g[k][0]), node('ins', g[k][1])); b.setAttribute('aria-disabled', 'true');
  $(`[data-src="${k}"]`).classList.add('hit'); found.add(k); drawAnswer();
  say(found.size === 2 ? g.two : g.one(...g[k]), true);
});
$('#again').addEventListener('click', () => { newGame(); $('button', lines).focus(); });

/* 3. 정정이 퍼지는 망 */
const net = network($('#net'), { place: (w, h) => w < 821 ? { x: w * .5, y: h * .77, r: Math.min(w * .46, h * .21) } : { x: w * .71, y: h * .5, r: Math.min(w * .27, h * .46) } });
$('#send').addEventListener('click', () => { net.send(); $('#count').textContent = GAME[lang].sent; });

/* 언어 */
const relabel = motionButton($('#motion'), p => T[lang][p ? 'play' : 'pause']);
function applyLang(next) {
  lang = next; rememberLang(lang); document.title = T[lang].title; $('meta[name=description]').content = T[lang].lead;
  $$('[data-t]').forEach(e => { e.textContent = T[lang][e.dataset.t]; });
  $('#lang').setAttribute('aria-label', T[lang].lang);
  relabel(); newGame(); stream.reset();
}
$('#lang').addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b) applyLang(b.dataset.lang); });
applyLang(lang);

const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { threshold: .12 });
$$('.try h2,.desk,.answer,.ripple-in,.fair h2,.fair dl>div,.price-in').forEach(x => { x.classList.add('rise'); seen.observe(x); });
