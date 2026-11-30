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

function wave1List() {
  return catalog.filter((s) => s.wave === "1차");
}

function answerCard(model, found, scenarioId) {
  if (!found) {
    return `<section class="answer"><div class="answer-top"><strong>${esc(model.family)}</strong><code>${esc(model.id)}</code><span class="pill">아직 응답 없음</span></div></section>`;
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
      ? `<button type="button" class="btn ghost tiny" data-scenario="${esc(scenarioId)}" data-retry="${esc(found.model || model.id)}">재요청</button>`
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
  const queue = wave1List();
  const list = models.length ? models : (plan ? plan.models : []);
  const root = $("#batch");
  if (!root) return;
  if (!queue.length) {
    root.innerHTML = `<p class="hint">1차 질문을 불러오는 중…</p>`;
    return;
  }
  root.innerHTML = queue.map((s, i) => {
    const map = latestByModel(s.id);
    const cards = list.map((m) => answerCard(m, map[m.id], s.id)).join("");
    return `<article class="batch-item" id="batch-${esc(s.id)}">
      <p class="eyebrow">${i + 1} / ${queue.length}</p>
      <h2>${esc(s.label)}</h2>
      <details><summary>질문</summary><pre class="question">${esc(s.question)}</pre></details>
      ${cards}
    </article>`;
  }).join("");
}

async function hydrateFromStore() {
  const res = await fetch("/api/llmjapan/export", { credentials: "same-origin" });
  if (!res.ok) return;
  const data = await res.json().catch(() => ({}));
  const have = new Set(runs.map((r) => r.scenario));
  for (const run of data.runs || []) {
    if (run.wave !== "1차" || have.has(run.scenario)) continue;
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
    ? `저장소 Cloudflare D1 · ${num(data.count)}건 · 1차 지출 ${spent} / ${cap}. 1차 질문은 4박 5일과 14박 15일을 한 번에 보냅니다.`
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

async function askWave1() {
  const apiKey = keyValue();
  const queue = catalog.filter((s) => s.wave === "1차");
  if (!queue.length || !apiKey || asking) return;
  const ok = window.confirm(
    `아직 답이 없는 1차 질문을 먼저 보냅니다. 출력 상한은 16,000토큰입니다. 국가 코드가 비거나 실패한 쌍은 그 다음 한 번만 더 부릅니다. 이미 국가 코드가 있는 답은 다시 보내지 않습니다. 1차 지출이 80달러에 닿으면 멈춥니다.`,
  );
  if (!ok) return;
  asking = true;
  $("#btn-ask").disabled = true;
  $("#btn-download").disabled = true;
  let stop = false;
  for (const s of queue) {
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
    for (const m of models) {
      const prev = gradeRow(batch.answers.find((a) => a.model === m.id));
      if (prev && !prev.pending) continue;
      $("#ask-hint").textContent = `${s.label} · ${m.family}에 묻는 중…`;
      const placed = batch.answers.findIndex((a) => a.model === m.id);
      const pending = { family: m.family, model: m.id, pending: true };
      if (placed >= 0) batch.answers[placed] = pending;
      else batch.answers.push(pending);
      renderBatch();
      const { res, data } = await api("ask", {
        method: "POST",
        body: JSON.stringify({ apiKey, scenario: s.id, model: m.id }),
      });
      if (res.status === 401) {
        showScreen("gate");
        $("#login-error").textContent = "다시 로그인하세요.";
        asking = false;
        return;
      }
      const row = rowFromAsk(m, data);
      const idx = batch.answers.findIndex((a) => a.model === m.id);
      if (idx >= 0) batch.answers[idx] = row;
      else batch.answers.push(row);
      if (data.question) batch.question = data.question;
      saveRuns();
      renderBatch();
      if (res.status === 402) {
        $("#ask-hint").textContent = data.error || "1차 한도 80달러에 닿아 멈춥니다.";
        stop = true;
        break;
      }
    }
    if (stop) break;
  }
  if (!stop) {
    const again = [];
    for (const s of queue) {
      const map = latestByModel(s.id);
      for (const m of models) {
        const row = map[m.id];
        if (row && !row.pending && !row.ok) again.push({ s, m });
      }
    }
    for (const item of again) {
      const batch = [...runs].reverse().find((r) => r.scenario === item.s.id);
      if (!batch) continue;
      const at = batch.answers.findIndex((a) => a.model === item.m.id);
      if (at >= 0) batch.answers[at] = { family: item.m.family, model: item.m.id, pending: true };
      renderBatch();
      $("#ask-hint").textContent = `실패 ${again.length}건 재호출 · ${item.s.label} · ${item.m.family}`;
      const { res, data } = await api("ask", {
        method: "POST",
        body: JSON.stringify({ apiKey, scenario: item.s.id, model: item.m.id }),
      });
      if (res.status === 401) {
        showScreen("gate");
        $("#login-error").textContent = "다시 로그인하세요.";
        asking = false;
        return;
      }
      const row = rowFromAsk(item.m, data);
      const idx = batch.answers.findIndex((a) => a.model === item.m.id);
      if (idx >= 0) batch.answers[idx] = row;
      else batch.answers.push(row);
      if (data.question) batch.question = data.question;
      saveRuns();
      renderBatch();
      if (res.status === 402) {
        $("#ask-hint").textContent = data.error || "1차 한도 80달러에 닿아 멈췄습니다.";
        break;
      }
    }
  }
  asking = false;
  $("#btn-download").disabled = false;
  setKeyPill(true);
  renderBatch();
  await refreshStored();
}

function rowFromAsk(model, data) {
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
  };
}

async function retryModel(modelId, scenarioId) {
  const s = catalog.find((item) => item.id === scenarioId);
  const model = models.find((m) => m.id === modelId);
  const apiKey = keyValue();
  if (!s || !model || asking) return;
  if (!apiKey) {
    $("#ask-hint").textContent = "재요청하려면 설정에 키를 입력하세요.";
    return;
  }
  asking = true;
  setKeyPill(sessionStorage.getItem(STATE_STORE) && JSON.parse(sessionStorage.getItem(STATE_STORE) || "{}").active);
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
  const pending = { family: model.family, model: model.id, pending: true };
  const at = batch.answers.findIndex((a) => a.model === model.id);
  if (at >= 0) batch.answers[at] = pending;
  else batch.answers.push(pending);
  renderBatch();
  $("#ask-hint").textContent = `${model.family} 빈 응답을 다시 요청하는 중…`;
  let doneHint = "";
  try {
    const { res, data } = await api("ask", {
      method: "POST",
      body: JSON.stringify({ apiKey, scenario: s.id, model: model.id }),
    });
    if (res.status === 401) {
      showScreen("gate");
      $("#login-error").textContent = "다시 로그인하세요.";
      return;
    }
    const row = rowFromAsk(model, data);
    const idx = batch.answers.findIndex((a) => a.model === model.id);
    if (idx >= 0) batch.answers[idx] = row;
    else batch.answers.push(row);
    if (data.question) batch.question = data.question;
    saveRuns();
    doneHint = res.status === 402
      ? (data.error || "1차 한도 80달러에 닿아 멈췄습니다.")
      : (row.answer.trim() ? `${model.family} 재요청 답을 저장했습니다.` : `${model.family}가 다시 빈 응답을 보냈습니다. 재요청 버튼이 남아 있습니다.`);
  } finally {
    asking = false;
    let active = false;
    try { active = !!(JSON.parse(sessionStorage.getItem(STATE_STORE) || "{}").active); } catch { active = false; }
    setKeyPill(active);
    renderBatch();
    await refreshStored();
    if (doneHint) $("#ask-hint").textContent = doneHint;
  }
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
  const btn = e.target.closest("[data-retry]");
  if (!btn) return;
  retryModel(btn.dataset.retry, btn.dataset.scenario).catch((err) => {
    asking = false;
    $("#ask-hint").textContent = err.message || "재요청에 실패했습니다.";
    renderBatch();
  });
});
$("#btn-ask").addEventListener("click", () => askWave1().catch((err) => {
  asking = false;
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
