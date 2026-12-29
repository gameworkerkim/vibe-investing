import { clamp, color, isPaused, mix, motionButton, network, pickLang, rememberLang, scene } from '/motion.js';
import { GAME, PAIRS, T } from '/teaser-i18n.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
document.documentElement.classList.add('js');
let lang = pickLang(), font = '';

/* 1. 떠도는 문장이 빛에 부딪히면 글자가 부서졌다가 확인된 문장으로 다시 조립된다 */
const TAU = Math.PI * 2, ORANGE = '255,155,125', GREEN = '140,240,208', WHITE = '255,255,255';
const rnd = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
const outBack = q => 1 + 2.7 * (q - 1) ** 3 + 1.7 * (q - 1) ** 2, outCubic = q => 1 - (1 - q) ** 3;
/* 빛 번짐은 한 번 그려 두고 찍는다. shadowBlur는 느리다 */
const glowDot = rgb => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); if (!g) return c;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(.25, `rgba(${rgb},.5)`); r.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c;
};
const DOT = { [ORANGE]: glowDot(ORANGE), [GREEN]: glowDot(GREEN), [WHITE]: glowDot(WHITE) };
const dot = (g, rgb, x, y, r, a) => { g.globalAlpha = clamp(a, 0, 1); g.drawImage(DOT[rgb], x - r, y - r, r * 2, r * 2); };
const BUILD = 1.15;
let items = [], sparks = [], rings = [], pulses = [], beam = .5, aim = .5, top = 0, floor = 0, energy = 0, touched = false, small = false, lite = false, slow = 0;
const hero = $('#hero');
const glyphs = (g, text) => { const w = g.measureText(text).width; let s = ''; return Array.from(text, ch => { const x0 = g.measureText(s).width; s += ch; return { ch, x: (x0 + g.measureText(s).width) / 2 - w / 2 }; }); };
const spark = (x, y, vx, vy, life, rgb, size = 1.6, drag = 1.6) => { if (sparks.length < (lite ? 50 : small ? 170 : 460)) sparks.push({ x, y, vx, vy, life, max: life, rgb, size, drag }); };
function burst(x, y, width) {
  const n = lite ? 5 : small ? 12 : 26; energy = Math.min(1, energy + .22); rings.push({ x, y, t: 0, w: width });
  for (let k = 0; k < n; k++) { const a = Math.random() * TAU, v = 90 + Math.random() * 330; spark(x + (Math.random() - .5) * width * .7, y, Math.cos(a) * v + 60, Math.sin(a) * v * .75, .45 + Math.random() * .7, k % 3 ? (k % 2 ? GREEN : ORANGE) : WHITE, 1 + Math.random() * 1.6, 2.6); }
}
const stream = scene($('#stream'), {
  setup(g, w, h) {
    small = w < 600; font = getComputedStyle(document.body).fontFamily; sparks = []; rings = []; pulses = [];
    const box = $('.hero-in').getBoundingClientRect(), pairs = PAIRS[lang], base = small ? 20 : 25;
    top = box.bottom - hero.getBoundingClientRect().top + 34;
    floor = h - (small ? 118 : 0);
    const space = Math.max(120, h - top - (small ? 158 : 76)), n = clamp(Math.floor(space / (base * (small ? 2.9 : 2.45))), 3, small ? 6 : 8);
    items = [];
    for (let l = 0; l < n; l++) {
      const size = base * [1, .8, 1.16][l % 3], y = top + (l + .5) * space / n, speed = (small ? 34 : 62) + (l * 23) % 41, row = [];
      g.font = `700 ${size}px ${font}`;
      let x = -((l * 97) % 180), k = l * 5;
      while (x < w + 320 || row.length < 3) {
        const [raw, ok] = pairs[k++ % pairs.length], rawW = g.measureText(raw).width, okW = g.measureText(ok).width, width = Math.max(rawW, okW) + size * 1.2;
        row.push({ x, y, size, raw, ok, okW, rawG: glyphs(g, raw), okG: glyphs(g, ok), width, speed, on: x + width / 2 > w * beam, c: 9, force: 0, seed: (items.length + row.length) * 1.7 });
        x += width + size * 2.8;
      }
      row.forEach(i => { i.loop = x - row[0].x; }); items.push(...row);
    }
  },
  draw(g, w, h, dt, t) {
    /* 1초 넘게 버벅이면 입자와 해상도를 줄인다 */
    if (dt && !lite) { slow = clamp(slow + (dt > .03 ? dt : -dt), 0, 2); if (slow > 1) { lite = true; setTimeout(() => stream.limit(1)); } }
    if (!touched && dt) aim = .5 + Math.sin(t * .55) * (small ? .12 : .2) + Math.sin(t * 1.3) * .05;
    beam = dt ? mix(beam, aim, 1 - Math.exp(-dt * 7)) : aim;
    const bx = beam * w, y0 = top - 34, live = dt > 0; energy = Math.max(0, energy - dt * 1.1);
    const wave = (y, k) => Math.sin(y * .021 * k + t * 3.1 * k) * 7 + Math.sin(y * .047 + t * 5.3 + k * 2) * (3 + energy * 9);
    g.globalAlpha = 1; g.clearRect(0, 0, w, h);
    /* 휴대폰에서는 아래 안내 글자를 가리지 않게 그 위에서 끝낸다 */
    const end = floor || h; g.save(); g.beginPath(); g.rect(0, 0, w, end); g.clip();

    /* 빛 기둥 */
    const R = (small ? 120 : 230) * (1 + energy * .35), glow = g.createLinearGradient(bx - R, 0, bx + R, 0);
    glow.addColorStop(0, `rgba(${ORANGE},0)`); glow.addColorStop(.4, `rgba(${ORANGE},${.17 + energy * .16})`); glow.addColorStop(.5, `rgba(${WHITE},${.4 + energy * .25})`);
    glow.addColorStop(.6, `rgba(${GREEN},${.19 + energy * .18})`); glow.addColorStop(1, `rgba(${GREEN},0)`);
    g.save(); g.fillStyle = glow; g.fillRect(bx - R, y0, R * 2, end - y0);
    g.globalCompositeOperation = 'lighter';
    for (const [k, rgb, width, a] of [[1, ORANGE, 5, .5], [1.35, GREEN, 5, .5], [.8, WHITE, 2, .95]]) {
      g.strokeStyle = `rgba(${rgb},${a})`; g.lineWidth = width; g.beginPath();
      for (let y = y0; y <= end; y += 12) g.lineTo(bx + wave(y, k), y);
      g.stroke();
    }
    if (live) for (let k = 0; k < 5; k++) { const y = y0 + ((t * (190 + k * 47) + k * 313) % (end - y0)); dot(g, WHITE, bx + wave(y, .8), y, 20 + energy * 14, .8); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in';
    const fade = g.createLinearGradient(0, y0, 0, end); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(.2, '#000'); fade.addColorStop(.84, '#000'); fade.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = fade; g.fillRect(0, y0, w, end - y0); g.restore();

    /* 누른 곳에서 퍼지는 파동. 지나간 문장을 모두 고친다 */
    pulses = pulses.filter(p => (p.r += dt * (small ? 520 : 900)) < Math.hypot(w, h));
    for (const p of pulses) for (const i of items) if (!i.on && Math.hypot(i.x + i.width / 2 - p.x, i.y - p.y) < p.r) i.force = 2.6;

    /* 흐르는 입자: 왼쪽은 어지럽고, 빛을 지나면 곧게 나아간다 */
    if (live && Math.random() < dt * (lite ? 8 : small ? 26 : 70)) spark(-10, y0 + 30 + Math.random() * (end - y0 - 50), 150 + Math.random() * 190, (Math.random() - .5) * 90, 6, ORANGE, 1.1, 0);

    g.textBaseline = 'middle'; g.textAlign = 'center';
    for (const i of items) {
      i.x += i.speed * dt; if (i.x > w + 30) { i.x -= i.loop; i.on = false; i.c = 9; i.force = 0; }
      const cx = i.x + i.width / 2; i.force = Math.max(0, i.force - dt); i.c += dt;
      const goal = cx > bx || i.force > 0;
      if (goal !== i.on) { i.on = goal; i.c = live ? 0 : 9; if (goal && live && cx > -20 && cx < w + 20) burst(cx, i.y, i.okW); }
      if (cx < -i.width || cx > w + i.width) continue;
      const s = i.size; g.save(); g.font = `700 ${s}px ${font}`;
      if (!i.on) {
        const near = clamp(1 - (bx - cx) / 260, 0, 1), sh = live ? near * 3 : 0;
        g.translate(cx + Math.sin(t * 31 + i.seed) * sh, i.y + Math.sin(t * 1.5 + i.seed) * s * .8 + Math.cos(t * 37 + i.seed) * sh); g.rotate(Math.sin(t * .9 + i.seed * 2) * .19);
        g.globalAlpha = Math.min(1, i.c * 3 + .15);
        if (live && !lite && Math.sin(t * 2.3 + i.seed * 9) > .55 - near * .5) {
          const d = 2 + near * 5; g.fillStyle = 'rgba(255,70,110,.55)'; g.fillText(i.raw, -d, 1); g.fillStyle = 'rgba(90,190,255,.45)'; g.fillText(i.raw, d, -1);
        }
        g.fillStyle = `rgba(${ORANGE},${mix(.66, 1, near)})`; g.fillText(i.raw, 0, 0);
      } else if (i.c < BUILD) {
        g.translate(cx, i.y); const e = clamp(i.c / .5, 0, 1);
        if (e < 1) i.rawG.forEach((q, j) => {
          const a = rnd(i.seed + j) * TAU, d = outCubic(e) * (40 + rnd(i.seed * 3 + j) * 90);
          g.save(); g.globalAlpha = 1 - e; g.translate(q.x + Math.cos(a) * d, Math.sin(a) * d * .8); g.rotate((rnd(j + i.seed * 7) - .5) * 7 * e); g.scale(1 - e * .5, 1 - e * .5);
          g.fillStyle = `rgb(${ORANGE})`; g.fillText(q.ch, 0, 0); g.restore();
        });
        i.okG.forEach((q, j) => {
          const p = clamp((i.c - .14 - j * .035) / .55, 0, 1); if (!p) return;
          const back = outBack(p), a = rnd(i.seed * 5 + j) * TAU, d = (1 - back) * (70 + rnd(i.seed + j * 3) * 80), z = 1 + (1 - outCubic(p)) * 1.3;
          g.save(); g.globalAlpha = Math.min(1, p * 2); g.translate(q.x + Math.cos(a) * d, Math.sin(a) * d); g.rotate((1 - back) * (rnd(j) - .5) * 4); g.scale(z, z);
          g.fillStyle = `rgb(${[255, 255, 255].map((v, n) => Math.round(mix(v, [140, 240, 208][n], p ** 3))).join(',')})`; g.fillText(q.ch, 0, 0); g.restore();
        });
      } else {
        const pop = Math.max(0, 1 - (i.c - BUILD) * 3); g.translate(cx, i.y); g.scale(1 + pop * .08, 1 + pop * .08); g.fillStyle = `rgba(${GREEN},.97)`; g.fillText(i.ok, 0, 0);
      }
      if (i.on) {
        const u = clamp((i.c - .55) / .5, 0, 1), half = i.okW / 2, line = outCubic(u), q = clamp((i.c - .85) / .35, 0, 1);
        g.globalAlpha = 1; g.fillStyle = `rgba(${GREEN},.6)`; g.fillRect(-half, s * .76, half * 2 * line, 2);
        if (live && u > 0) { const run = u < 1 ? line : (t * .55 + i.seed) % 1.8; if (run <= 1) { g.globalCompositeOperation = 'lighter'; dot(g, WHITE, -half + half * 2 * run, s * .76 + 1, s * .55, .75); g.globalCompositeOperation = 'source-over'; } }
        if (q) {
          const z = Math.max(.01, outBack(q)) * s * .4; g.globalAlpha = 1; g.translate(half + s * .72, 0); g.fillStyle = `rgb(${GREEN})`; g.beginPath(); g.arc(0, 0, z, 0, TAU); g.fill();
          g.strokeStyle = '#0b1030'; g.lineWidth = z * .28; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-z * .42, z * .02); g.lineTo(-z * .1, z * .34); g.lineTo(z * .46, -z * .32); g.stroke();
        }
      }
      g.restore();
    }

    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    rings = rings.filter(r => (r.t += dt * 1.7) < 1);
    for (const r of rings) { const q = outCubic(r.t), a = (1 - r.t) ** 2; dot(g, WHITE, r.x, r.y, 26 + r.w * .5 * (1 - r.t), a * .7); g.globalAlpha = a; g.strokeStyle = `rgb(${GREEN})`; g.lineWidth = 2.5 * (1 - r.t) + .5; g.beginPath(); g.ellipse(r.x, r.y, r.w * .35 + q * 110, 14 + q * 52, 0, 0, TAU); g.stroke(); }
    for (const p of pulses) { const a = Math.max(0, 1 - p.r / (Math.hypot(w, h) * .8)); for (const [d, rgb, lw] of [[0, WHITE, 3], [-14, GREEN, 9], [-34, ORANGE, 4]]) if (p.r + d > 0) { g.globalAlpha = a * (d ? .4 : .9); g.strokeStyle = `rgb(${rgb})`; g.lineWidth = lw; g.beginPath(); g.arc(p.x, p.y, p.r + d, 0, TAU); g.stroke(); } }
    sparks = sparks.filter(k => (k.life -= dt) > 0 && k.x < w + 40);
    for (const k of sparks) {
      const slow = Math.exp(-k.drag * dt); k.vx *= slow; k.vy *= slow; k.x += k.vx * dt; k.y += k.vy * dt;
      if (!k.drag) { if (k.x > bx && k.rgb === ORANGE) { k.rgb = GREEN; k.vy = 0; k.vx *= 1.7; k.size = 1.5; } else if (k.rgb === ORANGE) k.vy += Math.sin(t * 5 + k.vx) * 260 * dt; } else k.vy += 120 * dt;
      const a = Math.min(1, k.life / k.max * 1.6); g.globalAlpha = a * .85; g.strokeStyle = `rgb(${k.rgb})`; g.lineWidth = k.size; g.beginPath(); g.moveTo(k.x, k.y); g.lineTo(k.x - k.vx * .045, k.y - k.vy * .045); g.stroke();
      if (k.drag && !lite) dot(g, k.rgb, k.x, k.y, k.size * 4, a * .6);
    }
    g.restore(); g.restore();
    if (floor) { const soft = g.createLinearGradient(0, floor - 64, 0, floor); soft.addColorStop(0, 'rgba(0,0,0,0)'); soft.addColorStop(1, '#000'); g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = soft; g.fillRect(0, floor - 64, w, 66); g.restore(); }
  },
});
for (const type of ['pointermove', 'pointerdown']) hero.addEventListener(type, e => { touched = true; aim = clamp(e.clientX / innerWidth, .06, .94); if (isPaused()) stream.once(); });
hero.addEventListener('pointerleave', () => { touched = false; });
hero.addEventListener('click', e => { if (isPaused() || e.target.closest('a,button')) return; const r = hero.getBoundingClientRect(); energy = 1; pulses = [...pulses.slice(-2), { x: e.clientX - r.left, y: e.clientY - r.top, r: 0 }]; });

/* 2. 틀린 문장 찾기 */
const lines = $('#lines'), feedback = $('#feedback'), answer = $('#answer');
let found = new Set(), round = 0;
const node = (tag, text) => { const x = document.createElement(tag); x.textContent = text; return x; };
/* '{city}' 자리에 make(key)가 만든 요소를 넣는다 */
const fill = (el, text, make) => el.replaceChildren(...text.split(/(\{\w+\})/).map(p => /^\{/.test(p) ? make(p.slice(1, -1)) : p).flat());
/* 고친 값은 한 글자씩 내려앉는다. 글 자체는 처음부터 온전해서 화면 낭독기는 한 번만 읽는다 */
const letters = text => { const w = node('span', ''); w.className = 'letters'; w.append(...Array.from(text, (ch, i) => { const c = node('span', ch === ' ' ? '\u00a0' : ch); c.style.animationDelay = `${i * 55}ms`; return c; })); return w; };
/* 화면 위에 잠깐 켜지는 효과 캔버스. 할 일이 없으면 멈춘다 */
const fx = (() => {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.className = 'fx'; c.setAttribute('aria-hidden', 'true'); document.body.append(c);
  let bits = [], comets = [], raf = 0, last = 0;
  const mid = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2, w: r.width, h: r.height }; };
  const frame = now => {
    const dt = Math.min(.05, (now - last) / 1000), d = Math.min(2, devicePixelRatio || 1); last = now; raf = 0;
    if (c.width !== Math.round(innerWidth * d) || c.height !== Math.round(innerHeight * d)) { c.width = Math.round(innerWidth * d); c.height = Math.round(innerHeight * d); }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight); g.translate(0, -scrollY); g.lineCap = 'round';
    for (const m of comets) {
      m.t += dt / m.time; const q = clamp(m.t, 0, 1), e = q * q * (3 - 2 * q), at = v => ({ x: (1 - v) ** 2 * m.a.x + 2 * v * (1 - v) * m.k.x + v * v * m.b.x, y: (1 - v) ** 2 * m.a.y + 2 * v * (1 - v) * m.k.y + v * v * m.b.y });
      for (let n = 0; n < 22; n++) { const v = Math.max(0, e - n * .016), p = at(v), p2 = at(Math.max(0, v - .016)), a = 1 - n / 22; g.globalAlpha = a; g.strokeStyle = n < 4 ? '#5b4be0' : '#12a47d'; g.lineWidth = 9 * a + 1; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p2.x, p2.y); g.stroke(); }
      const p = at(e); g.globalAlpha = 1; g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x, p.y, 5, 0, TAU); g.fill();
      if (m.t >= 1) m.done();
    }
    comets = comets.filter(m => m.t < 1); bits = bits.filter(b => (b.life -= dt) > 0);
    for (const b of bits) {
      b.vx *= Math.exp(-1.5 * dt); b.vy = b.vy * Math.exp(-1.1 * dt) + 620 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.spin * dt;
      g.save(); g.globalAlpha = Math.min(1, b.life * 2.2); g.translate(b.x, b.y); g.rotate(b.r); g.scale(1, Math.cos(b.r * 1.7)); g.fillStyle = b.color; if (b.round) { g.beginPath(); g.arc(0, 0, b.s * .55, 0, TAU); g.fill(); } else g.fillRect(-b.s, -b.s * .4, b.s * 2, b.s * .8); g.restore();
    }
    g.globalAlpha = 1; if (bits.length || comets.length) raf = requestAnimationFrame(frame); else g.clearRect(0, scrollY, innerWidth, innerHeight);
  };
  const go = () => { if (g && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  return {
    pop(el, n, power = 1) {
      if (isPaused() || !g) return; const m = mid(el), colors = ['#12a47d', '#8cf0d0', '#5b4be0', '#a99fff', '#ff9b7d', '#ffd166'];
      for (let k = 0; k < n; k++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.9, v = (190 + Math.random() * 430) * power; bits.push({ x: m.x + (Math.random() - .5) * m.w * .8, y: m.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .8 + Math.random() * .9, r: Math.random() * TAU, spin: (Math.random() - .5) * 14, s: 3 + Math.random() * 5, round: k % 4 === 0, color: colors[k % colors.length] }); }
      go();
    },
    /* a에서 b로 빛을 날리고, 닿으면 done을 부른다 */
    fly(a, b, done) {
      if (isPaused() || !g) return done(); const p = mid(a), q = mid(b), up = Math.min(p.y, q.y) - 90;
      comets.push({ a: p, b: q, k: { x: (p.x + q.x) / 2, y: Math.abs(p.y - q.y) > 260 ? (p.y + q.y) / 2 : up }, t: 0, time: .62, done }); go();
    },
  };
})();
/* 짧은 CSS 효과를 다시 시작한다 */
const flash = (el, name) => { el.classList.remove(name); void el.offsetWidth; el.classList.add(name); };
const say = (text, good) => { feedback.textContent = text; feedback.classList.toggle('good', !!good); };
function drawAnswer(fresh) {
  const g = GAME[lang], n = found.size;
  fill($('#a'), g.answer, k => { const b = node('b', k === fresh ? '' : g[k][found.has(k) ? 1 : 0]); if (k === fresh) b.append(letters(g[k][1])); b.className = found.has(k) ? 'fixed' : ''; return b; });
  $('#cite').textContent = g.cite[n]; answer.classList.toggle('half', n === 1); answer.classList.toggle('done', n === 2); $('#again').hidden = n < 2;
}
function newGame() {
  const g = GAME[lang]; found = new Set(); round++; $$('.hit').forEach(x => x.classList.remove('hit', 'beat')); answer.classList.remove('zap');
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
  const ins = node('ins', ''), src = $(`[data-src="${k}"]`), all = found.size === 1, run = round; ins.append(letters(g[k][1]));
  $('b', b).replaceWith(node('del', g[k][0]), ins); b.setAttribute('aria-disabled', 'true');
  src.classList.add('hit'); found.add(k); say(all ? g.two : g.one(...g[k]), true);
  flash(b, 'scan'); flash(src, 'beat'); fx.pop(ins, small ? 16 : 30, .7);
  /* 공식 일정표의 값이 문장으로, 고친 문장이 AI의 답으로 날아간다 */
  if (small && !isPaused()) answer.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); /* 좁은 화면에서도 답이 바뀌는 순간을 보게 한다 */
  fx.fly(src, ins, () => { if (run !== round) return; fx.pop(ins, small ? 18 : 36); fx.fly(ins, answer, () => { if (run !== round) return; drawAnswer(k); flash(answer, 'zap'); fx.pop(answer, found.size === 2 ? (small ? 90 : 190) : (small ? 24 : 50), found.size === 2 ? 1.5 : 1); }); });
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
