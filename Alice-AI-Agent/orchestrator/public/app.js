"use strict";
// Everything from the server is inserted with textContent.
const $ = (id) => document.getElementById(id);
const usd = (v) => (v === null || v === undefined ? "미설정" : `$${v.toFixed(2)}`);
const kst = (ms) => (ms ? `${new Date(ms + 9 * 3600e3).toISOString().slice(0, 16).replace("T", " ")}` : "없음");
const STATE = { declaring: "선언 중", running: "실행 중", paused: "일시정지", waiting: "대기", done: "완료", partial: "일부 실패", failed: "실패", canceled: "취소", undeclared: "선언 실패", active: "사용 중", queued: "대기", dispatched: "처리 중" };
let csrf = "";
let editing = false;
let shown = null;

function say(text, bad = false) { $("msg").textContent = text; $("msg").className = bad ? "bad" : ""; }
function cell(row, text, cls) { const td = row.insertCell(); td.textContent = text; if (cls) td.className = cls; return td; }
function button(parent, label, run) { const b = document.createElement("button"); b.type = "button"; b.textContent = label; b.onclick = () => act(run); parent.append(b); }
function fill(id, rows, empty, cols, draw) {
  const body = $(id);
  body.replaceChildren();
  if (!rows.length) { const td = body.insertRow().insertCell(); td.colSpan = cols; td.textContent = empty; td.className = "note"; }
  for (const r of rows) draw(body.insertRow(), r);
}
async function get(path) { const r = await fetch(path); const j = await r.json(); if (!j.ok) throw new Error(j.error); return j; }
async function post(path, body = {}) {
  const r = await fetch(path, { method: "POST", headers: { "content-type": "application/json", "x-csrf-token": csrf }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!j.ok) throw new Error(j.error === "csrf" ? "페이지를 새로 고친 뒤 다시 해 주세요." : j.error);
  if (j.applied === false) throw new Error("지금 상태에서는 할 수 없습니다.");
  return j;
}
async function act(run) { try { await run(); say("반영했습니다."); await load(); } catch (e) { say(e.message, true); } }

function draw(s) {
  $("mode").textContent = s.mock ? "모의 모드: Slack 게시와 봇 호출이 실제로 일어나지 않습니다." : "실연결 모드";
  $("mode").textContent += ` 관리자 모델: ${s.supervisor ?? "아직 쓰지 않음"} (순서 ${s.supervisors.join(" → ")})`;
  $("pause").textContent = s.paused ? "전체 재개" : "전체 정지";
  $("pause").onclick = () => act(() => post("/api/pause", { paused: !s.paused }));
  if (!editing) {
    fill("bots", s.bots, "설정된 봇이 없습니다.", 8, (row, b) => {
      const t = b.status;
      cell(row, b.alias); cell(row, t ? t.model : "미확인"); cell(row, t ? usd(t.usage.spentUsd) : "-"); cell(row, t ? usd(t.limits.effectiveUsd) : "-");
      cell(row, t ? `${t.usage.calls} / ${t.limits.calls}` : "-"); cell(row, t ? t.usage.tokens.toLocaleString() : "-");
      cell(row, !t ? "연결 안 됨" : !b.reachable ? "연결 끊김(마지막 값)" : !t.enabled ? "봇 중지" : t.mock ? "모의" : "정상", b.reachable ? "" : "bad");
      const input = document.createElement("input");
      Object.assign(input, { type: "number", min: "0", step: "0.01", placeholder: t ? `상한 ${t.limits.ceilingUsd ?? "미설정"}` : "", value: s.policy.bots[b.alias] ?? "" });
      input.dataset.bot = b.alias; input.setAttribute("aria-label", `${b.alias} 한도(달러)`);
      row.insertCell().append(input);
    });
    $("total").value = s.policy.totalUsd ?? "";
  }
  $("sum").textContent = usd(s.bots.reduce((n, b) => n + (b.status && b.status.dateKst === s.today ? b.status.usage.spentUsd : 0), 0));
  $("steps").textContent = `봇별로 ${usd(s.stepUsd)}를 쓸 때마다 알람`;
  fill("tasks", s.tasks, "배치가 없습니다.", 6, (row, t) => {
    cell(row, t.id); cell(row, t.title, "text"); cell(row, t.bot); cell(row, `${STATE[t.state] ?? t.state}${t.note ? `: ${t.note}` : ""}`, ["failed", "partial", "undeclared"].includes(t.state) ? "bad" : "");
    cell(row, `${t.done + t.failed} / ${t.total}${t.failed ? `, 실패 ${t.failed}` : ""}`);
    const td = row.insertCell();
    const go = (a) => () => post(`/api/tasks/${t.id}/${a}`);
    const view = document.createElement("button"); view.type = "button"; view.textContent = "결과"; view.onclick = () => { shown = t.id; detail().catch((e) => say(e.message, true)); }; td.append(view);
    if (["declaring", "running", "waiting"].includes(t.state)) button(td, "일시정지", go("pause"));
    if (["paused", "waiting"].includes(t.state)) button(td, "재개", go("resume"));
    if (["failed", "partial", "undeclared"].includes(t.state)) button(td, "다시 실행", go("retry"));
    if (["declaring", "running", "paused", "waiting"].includes(t.state)) button(td, "취소", go("cancel"));
  });
  fill("schedules", s.schedules, "예약이 없습니다.", 7, (row, r) => {
    const a = JSON.parse(r.action_json);
    cell(row, r.id); cell(row, r.name, "text"); cell(row, r.spec); cell(row, a.type === "ask" ? `${a.bot}에게 질문` : a.type === "notify" ? "알림" : "사용량 보고"); cell(row, kst(r.next_run_at)); cell(row, STATE[r.state] ?? r.state);
    const td = row.insertCell(); const go = (x) => () => post(`/api/schedules/${r.id}/${x}`);
    button(td, "지금 실행", go("run")); button(td, r.state === "paused" ? "재개" : "일시정지", go(r.state === "paused" ? "resume" : "pause")); button(td, "취소", go("cancel"));
  });
  $("alerts").replaceChildren(...(s.alerts.length ? s.alerts : [{ text: "알람이 없습니다.", severity: "" }]).map((a) => { const li = document.createElement("li"); li.textContent = a.created_at ? `${kst(a.created_at)} ${a.text}` : a.text; li.className = a.severity === "error" ? "bad" : a.severity === "warn" ? "warn" : ""; return li; }));
  $("slack").textContent = `소켓: ${s.socket.connected ? "연결됨" : s.socket.reason} / 게시: ${s.mock ? "모의" : s.slackPost ? "허용" : "닫힘"} / 알람 채널: ${s.alertChannel || "미설정"} / ${s.keys.map((k) => `${k.id}: ${k.present ? "저장됨" : "없음"}`).join(", ")}`;
  for (const sel of document.querySelectorAll("select[name=bot]")) if (sel.options.length !== s.bots.length) sel.replaceChildren(...s.bots.map((b) => new Option(b.alias, b.alias)));
}
async function detail() {
  if (!shown) return;
  const d = await get(`/api/tasks/${shown}`);
  $("detail").hidden = false; $("detailTitle").textContent = `${d.task.id} ${d.task.title}`;
  fill("items", d.items, "", 4, (row, i) => { cell(row, i.seq); cell(row, i.input, "text"); cell(row, `${STATE[i.state] ?? i.state}${i.error_class ? ` (${i.error_class})` : ""}`); cell(row, i.result ?? "", "text"); });
}
async function load() { draw(await get("/api/state")); await detail(); }

const number = (v) => (v.trim() === "" ? null : Number(v));
$("limits").oninput = () => { editing = true; };
$("limits").onsubmit = (e) => { e.preventDefault(); act(async () => {
  const bots = {};
  for (const i of document.querySelectorAll("[data-bot]")) bots[i.dataset.bot] = number(i.value);
  await post("/api/limits", { bots, totalUsd: number($("total").value) });
  editing = false;
}); };
$("addTask").onsubmit = (e) => { e.preventDefault(); const f = new FormData(e.target); act(async () => { await post("/api/tasks", { title: f.get("title"), bot: f.get("bot"), instruction: f.get("instruction"), items: f.get("items").split("\n") }); e.target.reset(); }); };
$("addSchedule").onsubmit = (e) => { e.preventDefault(); const f = new FormData(e.target); const type = f.get("type"); const text = f.get("text");
  act(async () => { await post("/api/schedules", { name: f.get("name"), spec: f.get("spec"), misfire: f.get("misfire"), action: type === "ask" ? { type, bot: f.get("bot"), prompt: text } : type === "notify" ? { type, text } : { type } }); e.target.reset(); }); };
$("keys").onsubmit = (e) => { e.preventDefault(); const f = new FormData(e.target); act(async () => { await post("/api/keys", { id: f.get("id"), value: f.get("value") }); e.target.reset(); }); };

(async () => { try { csrf = (await get("/api/csrf")).csrf; await load(); } catch (e) { say(e.message, true); } setInterval(() => load().catch((e) => say(`새로 고침 실패: ${e.message}`, true)), 5000); })();
