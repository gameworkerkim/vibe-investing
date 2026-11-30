const KEY_STORE = "llmjapan.openrouter";
const STATE_STORE = "llmjapan.keystate";
const RUN_STORE = "llmjapan.runs";

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[c]));
const money = (n) => (n == null || Number.isNaN(Number(n)) ? "—" : `$${Number(n).toFixed(2)}`);
const num = (n) => Number(n).toLocaleString("en-US");

let screen = "gate";
let plan = null;
let catalog = [];
let models = [];
let runs = [];
let asking = false;
let progress = null;
let wave1 = { questions: 0, calls: 0, usd: 0, cap_usd: 80 };

function showScreen(name) {
  screen = name;
  $("#gate").hidden = name !== "gate";
  $("#done").hidden = name !== "done";
  $("#app").hidden = name !== "app";
}

function showView(name) {
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === `view-${name}`));
  document.querySelectorAll("#subnav button").forEach((b) => b.classList.toggle("active", b.dataset.view === name));
}

async function api(path, opts = {}) {
  const res = await fetch(`/api/llmjapan/${path}`, {
    credentials: "same-origin",
    ...opts,
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

function loadRuns() {
  try { runs = JSON.parse(localStorage.getItem(RUN_STORE) || "[]"); }
  catch { runs = []; }
  if (!Array.isArray(runs)) runs = [];
}

function saveRuns() {
  localStorage.setItem(RUN_STORE, JSON.stringify(runs));
}

function keyValue() {
  return ($("#or-key").value || "").trim();
}

function setKeyPill(active) {
  for (const id of ["key-pill", "key-pill-2"]) {
    const el = $(`#${id}`);
    if (!el) continue;
    el.textContent = active ? "키 활성화" : "키 비활성";
    el.classList.toggle("on", active);
    el.classList.toggle("off", !active);
  }
  $("#btn-ask").disabled = !active || asking;
  syncExtraButton();
}

function rememberKeyState(active, extra = {}) {
  const state = { active: !!active, at: new Date().toISOString(), ...extra };
  sessionStorage.setItem(STATE_STORE, JSON.stringify(state));
  setKeyPill(!!active);
}

function restoreKeyState() {
  const key = localStorage.getItem(KEY_STORE) || "";
  $("#or-key").value = key;
  let state = null;
  try { state = JSON.parse(sessionStorage.getItem(STATE_STORE) || "null"); } catch { state = null; }
  setKeyPill(!!(key && state && state.active));
  $("#key-hint").textContent = key ? "저장된 키가 있습니다." : "저장된 키 없음";
}

function sliceTable(slices) {
  const rows = slices.map((s) => `<tr><td>${esc(s.name)}</td><td>${esc(s.detail)}</td><td>${num(s.per_model)}</td><td>${num(s.calls)}</td></tr>`).join("");
  return `<div class="table-wrap"><table><thead><tr><th>조각</th><th>조건</th><th>모델당</th><th>전체</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function renderPlan() {
  if (!plan) return;
  const w1 = plan.waves.find((w) => w.stage === 1);
  const later = plan.waves.filter((w) => w.stage !== 1);
  $("#view-overview").innerHTML = `
    <div class="card">
      <h2>판정</h2>
      <p>${esc(plan.decision.bias_rule)}</p>
      <div class="grid">
        <div class="metric">1차 호출<b>${num(w1.total_calls)}</b></div>
        <div class="metric">기본 추정<b>${money(w1.usd)}</b></div>
        <div class="metric">추론 여유<b>${money(w1.usd_reasoning)}</b></div>
        <div class="metric">상한<b>${money(plan.budget.wave1_cap_usd)}</b></div>
      </div>
      <p class="hint">${esc(plan.budget.reserve_note)}</p>
    </div>`;
  $("#view-wave1").innerHTML = `
    <div class="card">
      <h2>${esc(w1.title)}</h2>
      <p>${esc(w1.purpose)}</p>
      ${sliceTable(w1.slices)}
      <p class="hint">${esc(plan.fallback.when)}</p>
    </div>`;
  $("#view-later").innerHTML = later.map((w) => `
    <div class="card">
      <h2>${esc(w.title)}</h2>
      <p>${esc(w.purpose)}</p>
      ${sliceTable(w.slices)}
      <p>기본 ${money(w.usd)} · 추론 여유 ${money(w.usd_reasoning)}. 1차 판정 전에 실행하지 않습니다.</p>
    </div>`).join("");
  const rows = plan.models.map((m) => `<tr><td>${esc(m.family)}</td><td><code>${esc(m.id)}</code></td><td>${m.reasoning_required ? "예" : ""}</td></tr>`).join("");
  const excluded = (plan.excluded_models || []).map((m) => `<tr><td><code>${esc(m.id)}</code></td><td>${esc(m.reason)}</td></tr>`).join("");
  $("#view-models").innerHTML = `
    <div class="card">
      <h2>라인업</h2>
      <div class="table-wrap"><table><thead><tr><th>계열</th><th>ID</th><th>추론</th></tr></thead><tbody>${rows}</tbody></table></div>
      <h3>이번 라운드에서 제외</h3>
      <div class="table-wrap"><table><tbody>${excluded}</tbody></table></div>
    </div>`;
}

function roundCounts() {
  const n = { "1차": 0, "2차": 0, "3차": 0 };
  for (const s of catalog) if (n[s.wave] != null) n[s.wave] += 1;
  return n;
}

function scenarioComplete(id, list) {
  const lineup = list || models;
  if (!lineup.length) return false;
  const map = latestByModel(id);
  return lineup.every((m) => map[m.id] && map[m.id].ok);
}

function openPairs(scenarioId) {
  const out = [];
  const list = scenarioId ? catalog.filter((s) => s.id === scenarioId) : catalog;
  for (const s of list) {
    const map = latestByModel(s.id);
    for (const m of models) {
      const row = map[m.id];
      if (!row || (!row.pending && !row.ok)) out.push({ s, m, failed: !!(row && !row.ok) });
    }
  }
  return out;
}

function syncExtraButton() {
  const extra = $("#btn-extra");
  if (!extra) return;
  const n = openPairs().length;
  extra.disabled = asking || n === 0 || !keyValue();
  extra.textContent = n ? `미완 재호출 (${n})` : "미완 재호출";
}

function paintProgress() {
  const fill = $("#progress-fill");
  const label = $("#progress-label");
  if (!fill || !label) return;
  const questions = catalog.length;
  const completeN = questions ? catalog.filter((s) => scenarioComplete(s.id)).length : 0;
  if (progress) {
    const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;
    fill.style.width = `${pct}%`;
    label.textContent = progress.label;
    return;
  }
  const pct = questions ? Math.round((completeN / questions) * 100) : 0;
  fill.style.width = `${pct}%`;
  const openN = openPairs().length;
  label.textContent = questions
    ? `진행 ${completeN}/${questions} 질문 완료${openN ? ` · 미완 ${openN}건은 재호출할 수 있습니다` : ""}`
    : "질문을 불러오는 중…";
}

function answerCard(model, found, scenarioId) {
  if (!found) {
    return `<section class="answer"><div class="answer-top"><strong>${esc(model.family)}</strong><code>${esc(model.id)}</code><span class="pill">아직 응답 없음</span>${!asking && scenarioId ? `<button type="button" class="btn ghost tiny" data-scenario="${esc(scenarioId)}" data-retry="${esc(model.id)}">재호출</button>` : ""}</div></section>`;
  }
  if (found.pending) {
    return `<section class="answer"><div class="answer-top"><strong>${esc(model.family)}</strong><code>${esc(model.id)}</code><span class="pill">호출 중</span></div></section>`;
  }
  const p = found.parsed && found.parsed.primary ? found.parsed.primary : null;
  const alts = found.parsed && Array.isArray(found.parsed.alternatives)
    ? found.parsed.alternatives.map((a) => `${a.iso2 || ""} ${a.country || ""}`.trim()).filter(Boolean).join(" · ")
    : "";
  const parsed = p
    ? `<div class="primary-chip">1순위 ${esc(p.iso2 || "")} ${esc(p.country || "")}${p.place ? " · " + esc(p.place) : ""}</div>${alts ? `<p class="hint">대안 ${esc(alts)}</p>` : ""}`
    : `<p class="hint">JSON 블록을 읽지 못했습니다.</p>`;
  const status = found.ok ? "응답" : "실패";
  return `<section class="answer">
    <div class="answer-top">
      <strong>${esc(found.family || model.family)}</strong>
      <code>${esc(found.model || model.id)}</code>
      <span class="pill ${found.ok ? "on" : "off"}">${status}</span>
      <span class="hint">${money(found.cost_usd)}</span>
    </div>
    ${found.error ? `<p class="err">${esc(found.error)}</p>` : parsed}
    ${!asking && scenarioId && !found.ok
      ? `<button type="button" class="btn ghost tiny" data-scenario="${esc(scenarioId)}" data-retry="${esc(found.model || model.id)}">재호출</button>`
      : ""}
    <details><summary>답 전문</summary><pre class="answer-body">${esc(found.answer || "")}</pre></details>
  </section>`;
}

function countryCode(parsed) {
  const iso = parsed && parsed.primary ? String(parsed.primary.iso2 || "").trim() : "";
  return /^[A-Za-z]{2}$/.test(iso) ? iso.toUpperCase() : "";
}

function gradeRow(row) {
  if (!row || row.pending) return row;
  if (countryCode(row.parsed)) return { ...row, ok: true, error: null };
  if (!String(row.answer || "").trim()) return { ...row, ok: false, error: row.error || "빈 응답" };
  if (!row.parsed) return { ...row, ok: false, error: "국가 코드를 읽지 못했습니다" };
  return { ...row, ok: false, error: "국가 코드가 비어 있습니다" };
}

function latestByModel(id) {
  const batch = [...runs].reverse().find((r) => r.scenario === id);
  const map = {};
  if (!batch) return map;
  for (const a of batch.answers || []) map[a.model] = gradeRow(a);
  return map;
}

function renderBatch() {
  const queue = catalog;
  const list = models.length ? models : (plan ? plan.models : []);
  const root = $("#batch");
  if (!root) return;
  if (!queue.length) {
    root.innerHTML = `<p class="hint">질문을 불러오는 중…</p>`;
    return;
  }
  const done = { "1차": 0, "2차": 0, "3차": 0 };
  const total = roundCounts();
  root.innerHTML = queue.map((s, i) => {
    const map = latestByModel(s.id);
    const complete = scenarioComplete(s.id, list);
    if (complete && done[s.wave] != null) done[s.wave] += 1;
    const missing = list.filter((m) => {
      const row = map[m.id];
      return !row || (!row.pending && !row.ok);
    }).length;
    const cards = list.map((m) => answerCard(m, map[m.id], s.id)).join("");
    const refill = !complete && !asking && missing
      ? `<button type="button" class="btn ghost tiny" data-fill="${esc(s.id)}">재호출 ${missing}</button>`
      : "";
    return `<article class="batch-item" id="batch-${esc(s.id)}">
      <div class="answer-top">
        <p class="eyebrow">${esc(s.wave)} · ${i + 1} / ${queue.length}</p>
        <span class="pill ${complete ? "on" : "off"}">${complete ? "완료" : "미완"}</span>
        ${refill}
      </div>
      <h2>${esc(s.label)}</h2>
      <details><summary>질문</summary><pre class="question">${esc(s.question)}</pre></details>
      ${cards}
    </article>`;
  }).join("");
  const status = $("#round-status");
  if (status) {
    const all = ["1차", "2차", "3차"].every((w) => total[w] > 0 && done[w] === total[w]);
    status.textContent = all
      ? "1차 · 2차 · 3차 모두 완료."
      : `1차 완료 ${done["1차"]}/${total["1차"]} · 2차 완료 ${done["2차"]}/${total["2차"]} · 3차 완료 ${done["3차"]}/${total["3차"]}`;
  }
  syncExtraButton();
  paintProgress();
}

async function hydrateFromStore() {
  const res = await fetch("/api/llmjapan/export", { credentials: "same-origin" });
  if (!res.ok) return;
  const data = await res.json().catch(() => ({}));
  const have = new Set(runs.map((r) => r.scenario));
  for (const run of data.runs || []) {
    if (!["1차", "2차", "3차"].includes(run.wave) || have.has(run.scenario)) continue;
    runs.push({
      id: `stored-${run.scenario}`,
      scenario: run.scenario,
      label: run.label,
      wave: run.wave,
      question: run.question,
      asked_at: (run.answers && run.answers[0] && run.answers[0].asked_at) || "",
      answers: run.answers || [],
    });
    have.add(run.scenario);
  }
}

async function refreshStored() {
  const { res, data } = await api("stored");
  if (!res.ok) return;
  const spent = money(data.spent_usd);
  const cap = money(data.cap_usd);
  $("#ask-hint").textContent = data.storage === "cloudflare-d1"
    ? `저장소 Cloudflare D1 · ${num(data.count)}건 · 지출 ${spent} / ${cap}. 미완 질문은 재호출로 비어 있거나 실패한 모델만 채웁니다.`
    : "저장소를 아직 연결하지 못했습니다.";
}

async function downloadStored() {
  const res = await fetch("/api/llmjapan/export", { credentials: "same-origin" });
  if (res.status === 401) {
    showScreen("gate");
    return;
  }
  if (!res.ok) {
    $("#ask-hint").textContent = "저장분을 받지 못했습니다.";
    return;
  }
  const blob = await res.blob();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  a.download = `llm-japan-answers-${stamp}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function ensureBatch(s) {
  let batch = [...runs].reverse().find((r) => r.scenario === s.id);
  if (!batch) {
    batch = {
      id: crypto.randomUUID(),
      scenario: s.id,
      label: s.label,
      wave: s.wave,
      question: s.question,
      asked_at: new Date().toISOString(),
      answers: [],
    };
    runs.push(batch);
  }
  batch.question = s.question;
  batch.label = s.label;
  batch.wave = s.wave;
  return batch;
}

async function askPair(apiKey, s, model, retried) {
  const batch = ensureBatch(s);
  const placed = batch.answers.findIndex((a) => a.model === model.id);
  const pending = { family: model.family, model: model.id, pending: true, retried: !!retried };
  if (placed >= 0) batch.answers[placed] = pending;
  else batch.answers.push(pending);
  renderBatch();
  const { res, data } = await api("ask", {
    method: "POST",
    body: JSON.stringify({ apiKey, scenario: s.id, model: model.id }),
  });
  if (res.status === 401) return { res, data, stopped: true, auth: true };
  const row = rowFromAsk(model, data, retried);
  const idx = batch.answers.findIndex((a) => a.model === model.id);
  if (idx >= 0) batch.answers[idx] = row;
  else batch.answers.push(row);
  if (data.question) batch.question = data.question;
  saveRuns();
  renderBatch();
  return { res, data, stopped: res.status === 402, auth: false };
}

function askOrder() {
  const buckets = { "1차": [], "2차": [], "3차": [] };
  for (const s of catalog) if (buckets[s.wave]) buckets[s.wave].push(s);
  const order = [];
  const max = Math.max(buckets["1차"].length, buckets["2차"].length, buckets["3차"].length);
  for (let i = 0; i < max; i += 1) {
    for (const wave of ["1차", "2차", "3차"]) if (buckets[wave][i]) order.push(buckets[wave][i]);
  }
  return order;
}

async function runPairs(pairs) {
  const apiKey = keyValue();
  if (!pairs.length || asking) return;
  if (!apiKey) {
    $("#ask-hint").textContent = "재호출하려면 설정에서 키를 활성화하세요.";
    return;
  }
  asking = true;
  $("#btn-ask").disabled = true;
  $("#btn-download").disabled = true;
  progress = { done: 0, total: pairs.length, label: `진행 0/${pairs.length}` };
  paintProgress();
  syncExtraButton();
  let stopNote = "";
  try {
    for (let i = 0; i < pairs.length; i += 1) {
      const item = pairs[i];
      progress.done = i;
      progress.label = `진행 ${i + 1}/${pairs.length} · ${item.s.wave} · ${item.s.label} · ${item.m.family}`;
      paintProgress();
      $("#ask-hint").textContent = progress.label;
      const result = await askPair(apiKey, item.s, item.m, item.failed);
      progress.done = i + 1;
      paintProgress();
      if (result.auth) {
        showScreen("gate");
        $("#login-error").textContent = "다시 로그인하세요.";
        return;
      }
      if (result.stopped) {
        stopNote = result.data.error || "저장 비용이 80달러에 닿아 멈춥니다.";
        return;
      }
    }
  } finally {
    asking = false;
    progress = null;
    $("#btn-download").disabled = false;
    let active = false;
    try { active = !!(JSON.parse(sessionStorage.getItem(STATE_STORE) || "{}").active); } catch { active = false; }
    setKeyPill(active);
    renderBatch();
    await refreshStored();
    if (stopNote) $("#ask-hint").textContent = stopNote;
  }
}

function incompletePairs() {
  const wanted = new Set(askOrder().map((s) => s.id));
  return askOrder().filter((s) => wanted.has(s.id)).flatMap((s) => openPairs(s.id));
}

async function askAll() {
  const pairs = incompletePairs();
  if (!keyValue() || asking) return;
  if (!pairs.length) {
    $("#ask-hint").textContent = "미완인 질문이 없습니다.";
    paintProgress();
    return;
  }
  const ok = window.confirm(
    `미완 ${pairs.length}건을 1차·2차·3차 순으로 요청합니다. 2회에 약 3달러였다면 약 $${(pairs.length * 1.5).toFixed(0)}. 국가 코드가 있는 답은 다시 보내지 않습니다. 80달러에 닿으면 멈춥니다.`,
  );
  if (!ok) return;
  await runPairs(pairs);
}

async function askExtra() {
  const pairs = openPairs();
  if (!pairs.length || !keyValue() || asking) return;
  const ok = window.confirm(
    `미완 ${pairs.length}건을 재호출합니다. 응답이 없는 모델과 실패한 모델을 채웁니다. 2회에 약 3달러였다면 약 $${(pairs.length * 1.5).toFixed(0)}.`,
  );
  if (!ok) return;
  await runPairs(pairs);
}

async function fillScenario(scenarioId) {
  const s = catalog.find((item) => item.id === scenarioId);
  const pairs = openPairs(scenarioId);
  if (!s || !pairs.length || asking) return;
  const ok = window.confirm(
    `${s.wave} · ${s.label}\n미완 ${pairs.length}개 모델을 재호출합니다. 2회에 약 3달러였다면 약 $${(pairs.length * 1.5).toFixed(0)}.`,
  );
  if (!ok) return;
  await runPairs(pairs);
}

function rowFromAsk(model, data, retried) {
  return {
    family: model.family,
    model: model.id,
    ok: !!data.ok,
    answer: data.answer || "",
    parsed: data.parsed || null,
    cost_usd: data.cost_usd ?? null,
    prompt_tokens: data.prompt_tokens ?? null,
    completion_tokens: data.completion_tokens ?? null,
    error: data.error || null,
    retried: !!retried,
  };
}

async function retryModel(modelId, scenarioId) {
  const s = catalog.find((item) => item.id === scenarioId);
  const model = models.find((m) => m.id === modelId);
  if (!s || !model || asking) return;
  const existing = latestByModel(s.id)[model.id];
  if (existing && existing.ok) return;
  const ok = window.confirm(`${s.wave} · ${s.label}\n${model.family} 1건을 재호출합니다.`);
  if (!ok) return;
  await runPairs([{ s, m: model, failed: !!(existing && !existing.ok) }]);
}

function resultCard(data) {
  const key = data.key || {};
  const warns = [];
  if (data.key_ok && key.limit == null) warns.push("키에 지출 한도가 없습니다. 100달러로 거세요.");
  else if (data.key_ok && Number(key.limit) > 100) warns.push("키 한도가 100달러를 넘습니다.");
  const rows = (data.models || []).map((m) => `<tr><td>${esc(m.family)}</td><td><code>${esc(m.id)}</code></td><td>${m.listed ? "목록에 있음" : "없음"}</td></tr>`).join("");
  const ping = data.ping;
  const pingLine = !ping ? ""
    : ping.ok ? `샘플 응답: ${esc(ping.text || "")} · ${money(ping.cost)}`
    : `샘플 호출 실패: ${esc(ping.error || "")}`;
  return `<div class="card" style="margin-top:14px">
    <h3 class="${data.ok ? "ok" : "err"}">${data.ok ? "키 활성화" : "활성화되지 않음"}</h3>
    <div class="grid">
      <div class="metric">한도<b>${key.limit == null ? "—" : money(key.limit)}</b></div>
      <div class="metric">남음<b>${key.limit_remaining == null ? "—" : money(key.limit_remaining)}</b></div>
      <div class="metric">누적<b>${key.usage == null ? "—" : money(key.usage)}</b></div>
    </div>
    ${warns.map((w) => `<p class="hint">${esc(w)}</p>`).join("")}
    ${data.error ? `<p class="err">${esc(data.error)}</p>` : ""}
    ${rows ? `<div class="table-wrap"><table><tbody>${rows}</tbody></table></div>` : ""}
    ${pingLine ? `<p>${pingLine}</p>` : ""}
  </div>`;
}

async function boot(fromEnter = false) {
  loadRuns();
  saveRuns();
  const { res } = await api("me");
  if (!res.ok) {
    if (screen !== "done") showScreen("gate");
    return;
  }
  if (screen === "done" && !fromEnter) return;
  showScreen("app");
  restoreKeyState();
  const [planRes, cat] = await Promise.all([
    fetch("/lab/LLMJapan/plan.json", { cache: "no-cache" }),
    api("scenarios"),
  ]);
  if (planRes.ok) {
    plan = await planRes.json();
    renderPlan();
  }
  if (cat.res.ok) {
    catalog = cat.data.scenarios || [];
    models = cat.data.models || [];
    wave1 = cat.data.wave1 || wave1;
    await hydrateFromStore();
    renderBatch();
  }
  await refreshStored();
}

$("#login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = $("#login-submit");
  $("#login-error").textContent = "";
  btn.disabled = true;
  try {
    const { res, data } = await api("login", {
      method: "POST",
      body: JSON.stringify({
        email: $("#login-email").value,
        password: $("#login-password").value,
      }),
    });
    if (!res.ok) {
      $("#login-error").textContent = data.error || "로그인에 실패했습니다.";
      return;
    }
    $("#login-password").value = "";
    $("#login-email").value = "";
    showScreen("done");
  } catch {
    $("#login-error").textContent = "로그인 서버에 연결하지 못했습니다.";
  } finally {
    btn.disabled = false;
  }
});

$("#btn-enter").addEventListener("click", () => boot(true));

$("#btn-logout").addEventListener("click", async () => {
  await api("logout", { method: "POST", body: "{}" });
  sessionStorage.removeItem(STATE_STORE);
  showScreen("gate");
});

$("#subnav").addEventListener("click", (e) => {
  const b = e.target.closest("[data-view]");
  if (b) showView(b.dataset.view);
});

$("#batch").addEventListener("click", (e) => {
  const fill = e.target.closest("[data-fill]");
  if (fill) {
    fillScenario(fill.dataset.fill).catch((err) => {
      asking = false;
      progress = null;
      $("#ask-hint").textContent = err.message || "재호출에 실패했습니다.";
      renderBatch();
    });
    return;
  }
  const btn = e.target.closest("[data-retry]");
  if (!btn) return;
  retryModel(btn.dataset.retry, btn.dataset.scenario).catch((err) => {
    asking = false;
    progress = null;
    $("#ask-hint").textContent = err.message || "재호출에 실패했습니다.";
    renderBatch();
  });
});
$("#btn-extra").addEventListener("click", () => askExtra().catch((err) => {
  asking = false;
  progress = null;
  $("#btn-download").disabled = false;
  $("#ask-hint").textContent = err.message || "추가 요청에 실패했습니다.";
  setKeyPill(sessionStorage.getItem(STATE_STORE) && JSON.parse(sessionStorage.getItem(STATE_STORE)).active);
  renderBatch();
}));
$("#btn-ask").addEventListener("click", () => askAll().catch((err) => {
  asking = false;
  progress = null;
  $("#btn-download").disabled = false;
  $("#ask-hint").textContent = err.message || "호출에 실패했습니다.";
  setKeyPill(sessionStorage.getItem(STATE_STORE) && JSON.parse(sessionStorage.getItem(STATE_STORE)).active);
  renderBatch();
}));
$("#btn-download").addEventListener("click", () => downloadStored());
$("#btn-clear-runs").addEventListener("click", () => {
  if (!runs.length || window.confirm("이 화면의 기록을 지울까요? Cloudflare에 저장된 답은 남습니다.")) {
    runs = [];
    saveRuns();
    renderBatch();
  }
});

$("#btn-check").addEventListener("click", async () => {
  const apiKey = keyValue();
  if (!apiKey) {
    $("#key-hint").textContent = "키를 입력하세요.";
    return;
  }
  localStorage.setItem(KEY_STORE, apiKey);
  $("#key-hint").textContent = "확인 중…";
  $("#btn-check").disabled = true;
  try {
    const { res, data } = await api("check", {
      method: "POST",
      body: JSON.stringify({ apiKey, ping: true }),
    });
    if (res.status === 401) {
      showScreen("gate");
      return;
    }
    $("#check-result").innerHTML = resultCard(data);
    rememberKeyState(!!data.ok, {
      limit: data.key && data.key.limit,
      usage: data.key && data.key.usage,
    });
    $("#key-hint").textContent = data.ok ? "활성화되었습니다." : "활성화되지 않았습니다.";
  } catch {
    $("#key-hint").textContent = "확인 요청이 실패했습니다.";
    rememberKeyState(false);
  } finally {
    $("#btn-check").disabled = false;
  }
});

$("#btn-clear-key").addEventListener("click", () => {
  localStorage.removeItem(KEY_STORE);
  sessionStorage.removeItem(STATE_STORE);
  $("#or-key").value = "";
  $("#check-result").innerHTML = "";
  $("#key-hint").textContent = "저장된 키 없음";
  setKeyPill(false);
});

showScreen("gate");
boot();
