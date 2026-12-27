let csrf = "";
const $ = (id) => document.getElementById(id);
const PURPOSE = {
  SLACK_SIGNING_SECRET: "Slack 요청 서명 (Events API 경로)",
  SLACK_BOT_TOKEN: "Slack 답글 게시 (xoxb-)",
  SLACK_APP_TOKEN: "Slack Socket Mode (xapp-)",
  ANTHROPIC_API_KEY: "claude 봇",
  XAI_API_KEY: "grok 봇",
  OPENGATEWAY_API_KEY: "opengateway 봇",
  OPENROUTER_API_KEY: "openrouter 봇",
  OPENAI_API_KEY: "openai 봇 (보류)",
};
const NEEDS = { claude: "ANTHROPIC_API_KEY", grok: "XAI_API_KEY", opengateway: "OPENGATEWAY_API_KEY", openrouter: "OPENROUTER_API_KEY", openai: "OPENAI_API_KEY" };
async function ensureCsrf() {
  const res = await fetch("/api/csrf", { credentials: "same-origin" });
  csrf = (await res.json()).csrf;
}
function renderKeys(status) {
  const mine = NEEDS[status.provider];
  const rows = (status.keys || []).map((k) => {
    const saved = k.present ? '<span class="ok">저장됨</span>' : '<span class="muted">없음</span>';
    const fmt = !k.present ? '<span class="muted">-</span>' : k.formatOk ? '<span class="ok">정상</span>' : '<span class="bad">형식 오류</span>';
    const cls = k.id === mine || k.id.startsWith("SLACK_") ? "mine" : "";
    const fp = k.present ? `<code>${k.fingerprint}</code> <span class="muted">(${k.length}자)</span>` : '<span class="muted">-</span>';
    const del = k.present ? `<button type="button" data-del="${k.id}">삭제</button>` : "";
    return `<tr class="${cls}"><td>${k.id}</td><td>${PURPOSE[k.id] || ""}</td><td>${saved}</td><td>${fmt}</td><td>${fp}</td><td>${del}</td></tr>`;
  });
  $("keys").querySelector("tbody").innerHTML = rows.join(""); // security-ok: ids/fingerprints are server-enumerated constants, no user input
  // Remote (Access) session: the server never serves key routes here; hide the UI too.
  for (const el of document.querySelectorAll(".local-only")) el.hidden = status.remote === true;
  $("remoteBadge").hidden = status.remote !== true;
  for (const btn of $("keys").querySelectorAll("button[data-del]")) {
    btn.onclick = async () => {
      if (!confirm(`${btn.dataset.del} 를 삭제할까요? 되돌릴 수 없습니다.`)) return;
      const r = await post("/api/admin/keys/delete", { id: btn.dataset.del });
      $("msg").className = r.status === 200 ? "ok" : "bad";
      $("msg").textContent = r.status === 200 ? `${btn.dataset.del} 삭제됨` : `삭제 실패: ${r.data.reason || r.status}`;
    };
  }
  $("summary").textContent = `${status.botName} · 공급자 ${status.provider} · 모델 ${status.model || "(없음)"} · 봇 ${status.botEnabled ? "켜짐" : "꺼짐"} · 모의 ${status.providerMock ? "예" : "아니오"} · 실호출 허용 ${status.liveCallsAllowed ? "예" : "아니오"}`;
  $("provider").value = status.provider;
}
function cell(text, cls) {
  const td = document.createElement("td");
  td.textContent = text;
  if (cls) td.className = cls;
  return td;
}
function renderBackups(data) {
  const tbody = $("backups").querySelector("tbody");
  tbody.replaceChildren();
  const list = data.backups || [];
  if (list.length === 0) {
    const tr = document.createElement("tr");
    tr.appendChild(cell(`백업 없음 (폴더 ${data.dir || "?"}, 보관 ${data.keep ?? "?"}개)`, "muted")).colSpan = 5;
    tbody.appendChild(tr);
    return;
  }
  for (const b of list) {
    const tr = document.createElement("tr");
    const bytes = (b.files || []).reduce((sum, f) => sum + (Number(f.bytes) || 0), 0);
    tr.appendChild(cell(b.id));
    tr.appendChild(cell(String(b.createdAt).replace("T", " ").replace(/\.\d+Z$/, "Z")));
    tr.appendChild(cell((b.files || []).map((f) => f.name).join(", ")));
    tr.appendChild(cell(`${(bytes / 1024).toFixed(1)} KB`));
    tr.appendChild(cell((b.files || []).map((f) => String(f.sha256).slice(0, 12)).join(" / "), "muted"));
    tbody.appendChild(tr);
  }
}
async function refreshBackups(status) {
  if (status.remote === true) return;
  const res = await fetch("/api/admin/backups", { credentials: "same-origin" });
  if (res.ok) renderBackups(await res.json());
}
async function refresh() {
  const res = await fetch("/api/admin/status", { credentials: "same-origin" });
  const status = await res.json();
  renderKeys(status);
  await refreshBackups(status);
  $("status").textContent = JSON.stringify(status, null, 2);
  const usage = await (await fetch("/api/admin/usage", { credentials: "same-origin" })).json();
  const body = (usage.days || []).map((d) => `<tr><td>${d.date_kst}</td><td>${d.calls}</td><td>${d.tokens}</td><td>${Number(d.reserved_usd).toFixed(4)}</td><td>${Number(d.actual_usd).toFixed(4)}</td></tr>`);
  $("usage").querySelector("tbody").innerHTML = body.length ? body.join("") : '<tr><td colspan="5" class="muted">기록 없음</td></tr>'; // security-ok: numeric/date fields from the local ledger
}
async function post(path, body) {
  const res = await fetch(path, {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json", "x-csrf-token": csrf },
    body: JSON.stringify(body),
  });
  let data = {};
  try { data = await res.json(); } catch {}
  $("keyValue").value = "";
  await refresh();
  return { status: res.status, data };
}
$("enable").onclick = () => post("/api/admin/bot", { enabled: true });
$("stop").onclick = () => post("/api/admin/stop", {});
$("saveRole").onclick = () => post("/api/admin/role", { text: $("roleText").value });
$("save").onclick = async () => {
  const id = $("keyId").value;
  const r = await post("/api/admin/keys", { id, value: $("keyValue").value });
  $("msg").className = r.status === 200 ? "ok" : "bad";
  $("msg").textContent = r.status === 200 ? `${id} 저장됨` : `${id} 저장 실패: ${r.data.reason || r.data.error || r.status}`;
};
$("backup").onclick = async () => {
  $("backupMsg").className = "";
  $("backupMsg").textContent = "백업 중…";
  const r = await post("/api/admin/backup", {});
  $("backupMsg").className = r.status === 200 ? "ok" : "bad";
  $("backupMsg").textContent = r.status === 200
    ? `${r.data.backup.id} 생성 (${r.data.backup.files.length}개 파일, 키 제외)`
    : `백업 실패: ${r.data.error || r.status}`;
};
$("check").onclick = async () => {
  const provider = $("provider").value;
  $("checkResult").className = "";
  $("checkResult").textContent = "조회 중…";
  const r = await post("/api/admin/keys/check", { provider });
  if (r.status !== 200) {
    $("checkResult").className = "warn";
    $("checkResult").textContent = r.data.error === "live_check_disabled"
      ? "실연결 확인이 차단되어 있습니다 (ALLOW_LIVE_KEY_CHECK=false). 로컬 장부만 표시합니다."
      : `조회 실패: ${r.data.error || r.status}`;
    return;
  }
  const x = r.data.result;
  if (!x.ok) {
    $("checkResult").className = "bad";
    $("checkResult").textContent = `${provider}: 실패 (${x.errorClass}${x.httpStatus ? ", HTTP " + x.httpStatus : ""})`;
    return;
  }
  const lines = [`${provider}: 키 유효 (${r.data.secretId})`];
  if (x.kind === "balance") {
    lines.push(`잔액 USD: ${x.balanceUsd ?? "알 수 없음"}`, `사용 USD: ${x.usageUsd ?? "알 수 없음"}`, `한도 USD: ${x.limitUsd ?? "무제한/알 수 없음"}`);
  }
  if (x.note) lines.push(x.note);
  $("checkResult").className = "ok";
  $("checkResult").textContent = lines.join("\n");
};
ensureCsrf().then(refresh);
