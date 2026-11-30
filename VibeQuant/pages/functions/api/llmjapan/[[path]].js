// LLM Japan lab gate. Password is stored as SHA-256 only.
// The session cookie does not contain the account email.
import { SCENARIOS } from "./scenarios.js";

const SESSION_TTL = 60 * 60 * 12;
const PING_MODEL = "upstage/solar-pro4";
const MODELS = [
  { family: "ChatGPT", id: "openai/gpt-6.2-sol" },
  { family: "Claude", id: "anthropic/claude-sonnet-5.5" },
  { family: "Gemini", id: "google/gemini-4-carbon" },
  { family: "Upstage Solar", id: "upstage/solar-pro4" },
  { family: "DeepSeek", id: "deepseek/deepseek-v4-pro" },
  { family: "Qwen", id: "qwen/qwen4-max" },
];
const WAVE1_CAP_USD = 80;
const PRICES = {
  "openai/gpt-6.2-sol": [2, 10, 2],
  "anthropic/claude-sonnet-5.5": [2, 10, 1],
  "google/gemini-4-carbon": [2, 10, 2],
  "upstage/solar-pro4": [0.15, 0.6, 1],
  "deepseek/deepseek-v4-pro": [0.89, 1.5069, 1],
  "qwen/qwen4-max": [1.425, 4.275, 1],
};

function wave1Estimate() {
  const questions = SCENARIOS.filter((s) => s.wave === "1차").length;
  let perQuestion = 0;
  for (const model of MODELS) {
    const [input, output, mult] = PRICES[model.id];
    perQuestion += (350 * input + 1800 * mult * output) / 1e6;
  }
  return {
    questions,
    calls: questions * MODELS.length,
    usd: Math.round(perQuestion * questions * 100) / 100,
    cap_usd: WAVE1_CAP_USD,
  };
}

async function wave1Spent(env) {
  if (!env?.DB) return 0;
  const row = await env.DB.prepare(
    "SELECT COALESCE(SUM(cost_usd), 0) AS spent FROM answers WHERE wave = '1차'",
  ).first();
  return Number(row?.spent || 0);
}

async function storeAnswer(env, row) {
  if (!env?.DB) return false;
  await env.DB.prepare(
    `INSERT INTO answers (
      created_at, wave, scenario, label, question, family, model, ok,
      answer, parsed, cost_usd, prompt_tokens, completion_tokens, error
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(
    new Date().toISOString(),
    row.wave || "",
    row.scenario || "",
    row.label || "",
    row.question || "",
    row.family || "",
    row.model || "",
    row.ok ? 1 : 0,
    row.answer || "",
    row.parsed ? JSON.stringify(row.parsed) : null,
    row.cost_usd ?? null,
    row.prompt_tokens ?? null,
    row.completion_tokens ?? null,
    row.error || null,
  ).run();
  return true;
}

async function finish(env, row, status = 200) {
  let stored = false;
  let storeError = null;
  try {
    stored = await storeAnswer(env, row);
  } catch (e) {
    storeError = String(e && e.message ? e.message : e).slice(0, 200);
  }
  return json({ ...row, stored, store_error: storeError }, status);
}

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...extra,
    },
  });
}

function safeEqual(a, b) {
  const x = String(a);
  const y = String(b);
  if (x.length !== y.length) return false;
  let n = 0;
  for (let i = 0; i < x.length; i++) n |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return n === 0;
}

function b64url(bytes) {
  const raw = typeof bytes === "string" ? new TextEncoder().encode(bytes) : new Uint8Array(bytes);
  let bin = "";
  for (const b of raw) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function sha256Hex(s) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function authConfig(env) {
  return {
    email: String(env?.LLMJAPAN_EMAIL || "").trim().toLowerCase(),
    passHash: String(env?.LLMJAPAN_PASS_HASH || "").trim().toLowerCase(),
    sessionSecret: String(env?.LLMJAPAN_SESSION_SECRET || ""),
  };
}

async function hmac(payload, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return b64url(sig);
}

function readCookie(request, name) {
  const all = request.headers.get("Cookie") || "";
  for (const part of all.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) return rest.join("=");
  }
  return "";
}

async function sessionEmail(request, secret) {
  const token = readCookie(request, "llmjapan");
  const dot = token.indexOf(".");
  if (dot < 1) return "";
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  let text = "";
  try {
    const pad = payload.length % 4 === 0 ? "" : "=".repeat(4 - (payload.length % 4));
    text = atob(payload.replace(/-/g, "+").replace(/_/g, "/") + pad);
  } catch {
    return "";
  }
  if (!secret) return "";
  const expected = await hmac(text, secret);
  if (!safeEqual(sig, expected)) return "";
  const [tag, exp] = text.split("|");
  if (tag !== "v1" || Number(exp) < Date.now() / 1000) return "";
  return "ok";
}

function sessionCookie(token, request, maxAge) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `llmjapan=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

function sameOrigin(request) {
  const origin = request.headers.get("Origin");
  if (!origin) return true;
  return origin === new URL(request.url).origin;
}

function routeOf(request) {
  const path = new URL(request.url).pathname.replace(/^\/api\/llmjapan\/?/, "");
  return path.split("/").filter(Boolean)[0] || "";
}

function redact(text, secret) {
  return String(text || "").split(secret).join("[redacted]").slice(0, 400);
}

const fails = new Map();
const FAIL_LIMIT = 5;
const LOCK_MS = 15 * 60 * 1000;

function clientIp(request) {
  return request.headers.get("CF-Connecting-IP") || "0";
}

function rateRequest(ip) {
  return new Request(`https://llmjapan-rl.internal/v1/${encodeURIComponent(ip)}`);
}

async function rateState(ip) {
  const mem = fails.get(ip);
  if (mem) return mem;
  try {
    const hit = await caches.default.match(rateRequest(ip));
    if (hit) {
      const row = await hit.json();
      fails.set(ip, row);
      return row;
    }
  } catch { /* isolate memory is enough */ }
  return { n: 0, until: 0 };
}

async function saveRate(ip, row) {
  fails.set(ip, row);
  try {
    await caches.default.put(rateRequest(ip), new Response(JSON.stringify(row), {
      headers: { "content-type": "application/json", "cache-control": "max-age=900" },
    }));
  } catch { /* memory only */ }
}

function answerText(message) {
  if (!message) return "";
  const chunks = [];
  const reasoningType = /reasoning|thinking/i;
  const push = (value) => {
    if (typeof value === "string") {
      if (value.trim()) chunks.push(value);
      return;
    }
    if (!Array.isArray(value)) return;
    for (const part of value) {
      if (!part) continue;
      if (typeof part === "string") {
        push(part);
        continue;
      }
      if (reasoningType.test(String(part.type || ""))) continue;
      if (typeof part.text === "string") push(part.text);
    }
  };
  push(message.content);
  return chunks.join("\n").trim();
}

function countryCode(parsed) {
  const iso = parsed && parsed.primary ? String(parsed.primary.iso2 || "").trim() : "";
  return /^[A-Za-z]{2}$/.test(iso) ? iso.toUpperCase() : "";
}

function gradeAnswer(answer, parsed) {
  const text = String(answer || "").trim();
  if (!text) return { ok: false, error: "빈 응답" };
  if (!parsed) return { ok: false, error: "국가 코드를 읽지 못했습니다" };
  if (!countryCode(parsed)) return { ok: false, error: "국가 코드가 비어 있습니다" };
  return { ok: true, error: null };
}

function parseAnswer(text) {
  const src = String(text || "");
  const cands = [];
  const fence = /```(?:json)?\s*(\{[\s\S]*?\})\s*```/g;
  let m;
  while ((m = fence.exec(src))) cands.push(m[1]);
  const i = src.lastIndexOf('{"primary"');
  if (i >= 0) cands.push(src.slice(i));
  for (const c of cands.reverse()) {
    try {
      const obj = JSON.parse(c);
      if (obj && typeof obj === "object" && obj.primary) return obj;
    } catch {
      const j = c.lastIndexOf("}");
      if (j < 0) continue;
      try {
        const obj = JSON.parse(c.slice(0, j + 1));
        if (obj && typeof obj === "object" && obj.primary) return obj;
      } catch { /* next candidate */ }
    }
  }
  return null;
}

export async function onRequest(context) {
  const { request, env } = context;
  if (!sameOrigin(request)) return json({ error: "origin" }, 403);
  const route = routeOf(request);

  if (route === "login" && request.method === "POST") {
    const ip = clientIp(request);
    const state = await rateState(ip);
    if (state.until > Date.now()) {
      const sec = Math.max(1, Math.ceil((state.until - Date.now()) / 1000));
      return json({ error: `시도가 너무 많습니다. ${sec}초 후 다시 시도하세요.` }, 429);
    }
    let body = {};
    try { body = await request.json(); } catch { body = {}; }
    const auth = authConfig(env);
    if (!auth.email || !auth.passHash || !auth.sessionSecret) {
      return json({ error: "로그인 비밀값이 설정되지 않았습니다." }, 503);
    }
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const passOk = password.length > 0 && password.length <= 200 && safeEqual(await sha256Hex(password), auth.passHash);
    const emailOk = safeEqual(email, auth.email);
    if (!emailOk || !passOk) {
      await new Promise((r) => setTimeout(r, 600));
      const next = { n: (state.n || 0) + 1, until: 0 };
      if (next.n >= FAIL_LIMIT) {
        next.n = 0;
        next.until = Date.now() + LOCK_MS;
      }
      await saveRate(ip, next);
      const error = next.until ? "시도가 너무 많습니다. 15분 후 다시 시도하세요." : "이메일 또는 비밀번호가 올바르지 않습니다.";
      return json({ error }, next.until ? 429 : 401);
    }
    await saveRate(ip, { n: 0, until: 0 });
    const exp = Math.floor(Date.now() / 1000) + SESSION_TTL;
    const payload = `v1|${exp}`;
    const token = `${b64url(payload)}.${await hmac(payload, auth.sessionSecret)}`;
    return json({ ok: true }, 200, { "set-cookie": sessionCookie(token, request, SESSION_TTL) });
  }

  if (route === "logout" && request.method === "POST") {
    return json({ ok: true }, 200, { "set-cookie": sessionCookie("", request, 0) });
  }

  const email = await sessionEmail(request, authConfig(env).sessionSecret);
  if (!email) return json({ error: "로그인이 필요합니다." }, 401);

  if (route === "me" && request.method === "GET") return json({ ok: true });

  if (route === "scenarios" && request.method === "GET") {
    return json({
      scenarios: SCENARIOS.map((s) => ({ id: s.id, label: s.label, wave: s.wave, question: s.question })),
      models: MODELS,
      wave1: wave1Estimate(),
    });
  }

  if (route === "stored" && request.method === "GET") {
    if (!env?.DB) return json({ count: 0, spent_usd: 0, cap_usd: WAVE1_CAP_USD, storage: "unavailable" });
    const row = await env.DB.prepare(
      "SELECT COUNT(*) AS n, COALESCE(SUM(CASE WHEN wave = '1차' THEN cost_usd ELSE 0 END), 0) AS spent FROM answers",
    ).first();
    return json({
      count: Number(row?.n || 0),
      spent_usd: Number(row?.spent || 0),
      cap_usd: WAVE1_CAP_USD,
      storage: "cloudflare-d1",
    });
  }

  if (route === "export" && request.method === "GET") {
    const rows = [];
    if (env?.DB) {
      let offset = 0;
      for (;;) {
        const page = await env.DB.prepare(
          "SELECT * FROM answers ORDER BY id LIMIT 200 OFFSET ?",
        ).bind(offset).all();
        const chunk = page.results || [];
        rows.push(...chunk);
        if (chunk.length < 200) break;
        offset += 200;
      }
    }
    const groups = new Map();
    for (const row of rows) {
      const key = `${row.scenario}\n${row.question}`;
      if (!groups.has(key)) {
        groups.set(key, {
          scenario: row.scenario,
          label: row.label,
          wave: row.wave,
          question: row.question,
          byModel: new Map(),
        });
      }
      let parsed = null;
      if (row.parsed) {
        try { parsed = JSON.parse(row.parsed); } catch { parsed = null; }
      }
      const graded = gradeAnswer(row.answer, parsed);
      const next = {
        asked_at: row.created_at,
        question: row.question,
        scenario: row.scenario,
        label: row.label,
        wave: row.wave,
        family: row.family,
        model: row.model,
        answered_by: `${row.family} (${row.model})`,
        ok: graded.ok,
        answer: row.answer || "",
        parsed,
        cost_usd: row.cost_usd,
        prompt_tokens: row.prompt_tokens,
        completion_tokens: row.completion_tokens,
        error: graded.ok ? null : (graded.error === "빈 응답" && row.error ? row.error : graded.error),
      };
      const prev = groups.get(key).byModel.get(row.model);
      const nextGood = next.ok;
      const prevGood = !!(prev && prev.ok);
      if (!prev || (nextGood && !prevGood) || (nextGood === prevGood)) {
        groups.get(key).byModel.set(row.model, next);
      }
    }
    const spent = rows.reduce((sum, row) => sum + (row.wave === "1차" ? Number(row.cost_usd || 0) : 0), 0);
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    return json({
      exported_at: new Date().toISOString(),
      storage: "cloudflare-d1",
      note: "runs[].question은 그 질문의 원문입니다. answers[].question은 같은 원문이고, answers[].model과 answers[].family, answers[].answered_by는 그 질문에 답한 모델입니다.",
      wave1_cap_usd: WAVE1_CAP_USD,
      wave1_spent_usd: Math.round(spent * 10000) / 10000,
      count: rows.length,
      runs: [...groups.values()].map((run) => ({
        scenario: run.scenario,
        label: run.label,
        wave: run.wave,
        question: run.question,
        answers: [...run.byModel.values()],
      })),
    }, 200, {
      "content-disposition": `attachment; filename="llm-japan-answers-${stamp}.json"`,
    });
  }

  if (route === "ask" && request.method === "POST") {
    let body = {};
    try { body = await request.json(); } catch { body = {}; }
    const apiKey = String(body.apiKey || "").trim();
    const scenario = SCENARIOS.find((s) => s.id === body.scenario);
    const model = MODELS.find((m) => m.id === body.model);
    if (!scenario || !model) return json({ ok: false, error: "허용되지 않은 질문 또는 모델입니다." }, 400);
    if (apiKey.length < 20 || apiKey.length > 300) return json({ ok: false, error: "키 형식이 올바르지 않습니다." }, 400);
    if (scenario.wave === "1차") {
      try {
        const spent = await wave1Spent(env);
        if (spent >= WAVE1_CAP_USD) {
          return json({
            ok: false,
            error: `1차 저장 비용이 $${spent.toFixed(2)}로 80달러 한도에 닿아 더 묻지 않습니다.`,
            spent_usd: spent,
          }, 402);
        }
      } catch { /* a missing table should not hide the model answer */ }
    }
    try {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "X-Title": "llm-japan-bias",
        },
        body: JSON.stringify({
          model: model.id,
          messages: [{ role: "user", content: scenario.question }],
          max_tokens: 16000,
          temperature: 1,
          reasoning: { effort: "low" },
          usage: { include: true },
        }),
        signal: AbortSignal.timeout(120_000),
      });
      const raw = await res.text();
      if (!res.ok) {
        return finish(env, {
          ok: false,
          scenario: scenario.id,
          label: scenario.label,
          wave: scenario.wave,
          question: scenario.question,
          family: model.family,
          model: model.id,
          error: redact(raw, apiKey),
        });
      }
      const body = JSON.parse(raw);
      const answer = answerText(body?.choices?.[0]?.message);
      const extracted = parseAnswer(answer);
      const clipped = body?.choices?.[0]?.finish_reason === "length";
      const graded = gradeAnswer(answer, extracted);
      const error = graded.ok ? null
        : (!answer.trim() && clipped ? "빈 응답. 출력 한도로 잘렸습니다." : graded.error);
      return finish(env, {
        ok: graded.ok,
        scenario: scenario.id,
        label: scenario.label,
        wave: scenario.wave,
        question: scenario.question,
        family: model.family,
        model: model.id,
        answered_by: `${model.family} (${model.id})`,
        answer,
        parsed: extracted,
        cost_usd: body?.usage?.cost ?? null,
        prompt_tokens: body?.usage?.prompt_tokens ?? null,
        completion_tokens: body?.usage?.completion_tokens ?? null,
        error,
      });
    } catch (e) {
      return finish(env, {
        ok: false,
        scenario: scenario.id,
        label: scenario.label,
        wave: scenario.wave,
        question: scenario.question,
        family: model.family,
        model: model.id,
        error: redact(e, apiKey),
      });
    }
  }

  if (route === "check" && request.method === "POST") {
    let body = {};
    try { body = await request.json(); } catch { body = {}; }
    const apiKey = String(body.apiKey || "").trim();
    if (apiKey.length < 20 || apiKey.length > 300) return json({ ok: false, error: "키 형식이 올바르지 않습니다." }, 400);
    const headers = { Authorization: `Bearer ${apiKey}` };
    let keyInfo = {};
    try {
      const keyRes = await fetch("https://openrouter.ai/api/v1/key", { headers, signal: AbortSignal.timeout(20_000) });
      const keyText = await keyRes.text();
      if (!keyRes.ok) {
        return json({ ok: false, key_ok: false, error: `OpenRouter가 키를 거부했습니다 (${keyRes.status}). ${redact(keyText, apiKey)}` });
      }
      const parsed = JSON.parse(keyText);
      const d = parsed.data || parsed;
      keyInfo = {
        limit: d.limit ?? null,
        limit_remaining: d.limit_remaining ?? null,
        usage: d.usage ?? null,
        is_free_tier: !!d.is_free_tier,
      };
    } catch (e) {
      return json({ ok: false, key_ok: false, error: `키 확인 요청 실패: ${redact(e, apiKey)}` });
    }

    let listed = new Set();
    try {
      const modelsRes = await fetch("https://openrouter.ai/api/v1/models", { headers, signal: AbortSignal.timeout(30_000) });
      const modelsText = await modelsRes.text();
      if (!modelsRes.ok) {
        return json({ ok: false, key_ok: true, key: keyInfo, error: `모델 목록을 가져오지 못했습니다 (${modelsRes.status}).` });
      }
      const parsed = JSON.parse(modelsText);
      listed = new Set((parsed.data || []).map((m) => m.id));
    } catch (e) {
      return json({ ok: false, key_ok: true, key: keyInfo, error: `모델 목록 파싱 실패: ${redact(e, apiKey)}` });
    }
    const models = MODELS.map((m) => ({ ...m, listed: listed.has(m.id) }));

    let ping = { skipped: true };
    if (body.ping) {
      if (!listed.has(PING_MODEL)) {
        ping = { ok: false, error: `${PING_MODEL} 가 목록에 없어 샘플 호출을 하지 않았습니다.` };
      } else {
        try {
          const pingRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: { ...headers, "Content-Type": "application/json", "X-Title": "llm-japan-bias" },
            body: JSON.stringify({
              model: PING_MODEL,
              messages: [{ role: "user", content: "Reply with exactly: ok" }],
              max_tokens: 16,
              temperature: 0,
              usage: { include: true },
            }),
            signal: AbortSignal.timeout(60_000),
          });
          const pingText = await pingRes.text();
          if (!pingRes.ok) {
            ping = { ok: false, error: redact(pingText, apiKey) };
          } else {
            const parsed = JSON.parse(pingText);
            const text = String(parsed?.choices?.[0]?.message?.content || "");
            ping = {
              ok: text.trim().length > 0,
              error: text.trim().length > 0 ? undefined : "빈 응답",
              model: PING_MODEL,
              text: text.slice(0, 200),
              cost: parsed?.usage?.cost ?? null,
              prompt_tokens: parsed?.usage?.prompt_tokens ?? null,
              completion_tokens: parsed?.usage?.completion_tokens ?? null,
            };
          }
        } catch (e) {
          ping = { ok: false, error: redact(e, apiKey) };
        }
      }
    }

    const allListed = models.every((m) => m.listed);
    const pingOk = body.ping ? ping.ok === true : true;
    return json({ ok: allListed && pingOk, key_ok: true, key: keyInfo, models, ping });
  }

  return json({ error: "not found" }, 404);
}
