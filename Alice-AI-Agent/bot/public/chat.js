const log = document.getElementById("log");
const status = document.getElementById("status");
let csrf = "";

async function ensureCsrf() {
  const res = await fetch("/api/csrf", { credentials: "same-origin" });
  const data = await res.json();
  csrf = data.csrf;
}

function render(turns) {
  log.innerHTML = ""; // security-ok: clears the node; turns are added with textContent
  for (const turn of turns) {
    const wrap = document.createElement("div");
    wrap.className = "turn";
    const user = document.createElement("div");
    user.className = "user";
    user.textContent = "나: " + turn.userText;
    const bot = document.createElement("div");
    bot.textContent = "봇: " + turn.assistantText;
    wrap.append(user, bot);
    log.append(wrap);
  }
}

async function refresh() {
  const res = await fetch("/api/chat/history", { credentials: "same-origin" });
  const data = await res.json();
  render(data.turns || []);
}

document.getElementById("form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const question = document.getElementById("question").value;
  const res = await fetch("/api/chat", {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json", "x-csrf-token": csrf },
    body: JSON.stringify({ question }),
  });
  const data = await res.json();
  status.textContent = data.disabled ? data.reply : (data.duplicate ? "중복 요청을 무시했습니다." : "처리했습니다.");
  document.getElementById("question").value = "";
  await refresh();
});

ensureCsrf().then(refresh);
