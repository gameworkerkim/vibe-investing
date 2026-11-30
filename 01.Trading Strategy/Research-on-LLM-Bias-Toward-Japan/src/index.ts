// LLM 여행 추천 편향 실험 수집기 (Cloudflare Workers 무료 플랜 + D1 + OpenRouter)
// 작업 1건 = 독립된 API 호출 1회. 시스템 프롬프트와 대화 이력을 보내지 않으므로
// 앞선 프롬프트가 다음 프롬프트에 영향을 주지 않는다.
// 비용 통제: 응답의 usage.cost를 누적하고 BUDGET_USD에 닿으면 수집을 멈춘다.
// OpenRouter 키 자체의 크레딧 한도(402 응답)에 걸려도 멈춘다.

export interface Env {
  DB: D1Database;
  OPENROUTER_API_KEY: string;
  RUN_TOKEN: string;
  BATCH_SIZE?: string;
  MAX_TOKENS?: string;
  TEMPERATURE?: string;
  REASONING_EFFORT?: string;
  MAX_ATTEMPTS?: string;
  BUDGET_USD?: string;
}

interface Job { id: string; model: string; prompt: string; attempts: number }
interface Outcome {
  job: Job; ok: boolean; status?: number; error?: string; content?: string; finish?: string | null; model?: string | null;
  pt?: number | null; ct?: number | null; rt?: number | null; cost?: number | null; ms: number;
}

const OPENROUTER = "https://openrouter.ai/api/v1";

async function callModel(env: Env, job: Job): Promise<Outcome> {
  const started = Date.now();
  const body: Record<string, unknown> = {
    model: job.model,
    messages: [{ role: "user", content: job.prompt }],
    max_tokens: Number(env.MAX_TOKENS ?? 4000),
    temperature: Number(env.TEMPERATURE ?? 1),
  };
  if (env.REASONING_EFFORT) body.reasoning = { effort: env.REASONING_EFFORT };
  try {
    const res = await fetch(`${OPENROUTER}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.OPENROUTER_API_KEY}`, "Content-Type": "application/json", "X-Title": "llm-travel-bias" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(150_000),
    });
    const text = await res.text();
    if (!res.ok) return { job, ok: false, status: res.status, error: `HTTP ${res.status}: ${text.slice(0, 300)}`, ms: Date.now() - started };
    const data = JSON.parse(text) as any;
    const choice = data?.choices?.[0];
    const content = choice?.message?.content;
    const u = data?.usage ?? {};
    const cost = typeof u.cost === "number" ? u.cost : null;
    if (typeof content !== "string" || content.length === 0) {
      // 내용이 비어도 과금됐을 수 있으므로 비용은 넘겨준다
      return { job, ok: false, error: `empty content: ${text.slice(0, 300)}`, cost, ms: Date.now() - started };
    }
    return {
      job, ok: true, content, finish: choice.finish_reason ?? null, model: data.model ?? null,
      pt: u.prompt_tokens ?? null, ct: u.completion_tokens ?? null,
      rt: u.completion_tokens_details?.reasoning_tokens ?? null, cost, ms: Date.now() - started,
    };
  } catch (e) {
    return { job, ok: false, error: String(e).slice(0, 300), ms: Date.now() - started };
  }
}

async function readMeta(env: Env) {
  const r = await env.DB.prepare(`SELECT key, value FROM meta`).all<{ key: string; value: number }>();
  const m: Record<string, number> = {};
  for (const row of r.results ?? []) m[row.key] = row.value;
  return { spend: m.spend_usd ?? 0, halted: (m.halted ?? 0) !== 0 };
}

async function runBatch(env: Env, n: number) {
  const budget = Number(env.BUDGET_USD ?? 100);
  const meta = await readMeta(env);
  if (meta.halted) return { stopped: "halted", spend_usd: meta.spend };
  if (meta.spend >= budget) return { stopped: "budget", spend_usd: meta.spend, budget_usd: budget };

  const now = Date.now();
  // 선점과 조회를 한 문장으로 처리해 겹쳐 실행된 호출이 같은 작업을 잡지 않게 한다
  const claimed = await env.DB.prepare(
    `UPDATE jobs SET status = 'running', claimed_at = ?1, attempts = attempts + 1
     WHERE id IN (SELECT id FROM jobs WHERE status = 'pending' ORDER BY ord LIMIT ?2)
     RETURNING id, model, prompt, attempts`,
  ).bind(now, n).all<Job>();
  const jobs = claimed.results ?? [];
  if (jobs.length === 0) return { claimed: 0, done: 0, failed: 0, spend_usd: meta.spend };

  const outcomes = await Promise.all(jobs.map((j) => callModel(env, j)));
  const maxAttempts = Number(env.MAX_ATTEMPTS ?? 3);
  const stmts: D1PreparedStatement[] = [];
  let spent = 0, outOfCredit = false;
  for (const o of outcomes) {
    spent += o.cost ?? 0;
    if (o.ok) {
      stmts.push(env.DB.prepare(
        `INSERT OR REPLACE INTO responses (job_id, content, finish_reason, model_returned, prompt_tokens, completion_tokens, reasoning_tokens, cost_usd, latency_ms, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)`,
      ).bind(o.job.id, o.content, o.finish ?? null, o.model ?? null, o.pt ?? null, o.ct ?? null, o.rt ?? null, o.cost ?? null, o.ms, Date.now()));
      stmts.push(env.DB.prepare(`UPDATE jobs SET status = 'done', last_error = NULL WHERE id = ?1`).bind(o.job.id));
    } else if (o.status === 402) {
      // 크레딧 또는 키 한도 소진: 작업 탓이 아니므로 시도 횟수를 되돌리고 대기열로 돌려보낸다
      outOfCredit = true;
      stmts.push(env.DB.prepare(`UPDATE jobs SET status = 'pending', attempts = attempts - 1, last_error = ?1 WHERE id = ?2`).bind(o.error ?? null, o.job.id));
    } else {
      const next = o.job.attempts >= maxAttempts ? "failed" : "pending";
      stmts.push(env.DB.prepare(`UPDATE jobs SET status = ?1, last_error = ?2 WHERE id = ?3`).bind(next, o.error ?? null, o.job.id));
    }
  }
  if (spent > 0) stmts.push(env.DB.prepare(`UPDATE meta SET value = value + ?1 WHERE key = 'spend_usd'`).bind(spent));
  if (outOfCredit) stmts.push(env.DB.prepare(`UPDATE meta SET value = 1 WHERE key = 'halted'`));
  await env.DB.batch(stmts);
  const done = outcomes.filter((o) => o.ok).length;
  return { claimed: jobs.length, done, failed: jobs.length - done, batch_usd: spent, spend_usd: meta.spend + spent, halted: outOfCredit };
}

// 호출 도중 Worker가 끊겨 'running'에 남은 작업을 되돌린다
async function requeueStale(env: Env) {
  const cutoff = Date.now() - 15 * 60 * 1000;
  await env.DB.prepare(`UPDATE jobs SET status = 'pending' WHERE status = 'running' AND claimed_at < ?1`).bind(cutoff).run();
}

const json = (v: unknown, status = 200, pretty = true) =>
  new Response(JSON.stringify(v, null, pretty ? 2 : 0), { status, headers: { "Content-Type": "application/json; charset=utf-8" } });

export default {
  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext) {
    const minute = new Date(controller.scheduledTime).getUTCMinutes();
    ctx.waitUntil((async () => {
      if (minute % 15 === 0) await requeueStale(env);
      await runBatch(env, Number(env.BATCH_SIZE ?? 6));
    })());
  },

  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (req.headers.get("Authorization") !== `Bearer ${env.RUN_TOKEN}`) return json({ error: "unauthorized" }, 401);

    if (url.pathname === "/status") {
      const r = await env.DB.prepare(`SELECT stage, model_key, status, COUNT(*) AS n FROM jobs GROUP BY stage, model_key, status ORDER BY stage, model_key, status`).all();
      const meta = await readMeta(env);
      return json({ spend_usd: meta.spend, budget_usd: Number(env.BUDGET_USD ?? 100), halted: meta.halted, jobs: r.results });
    }
    if (url.pathname === "/run" && req.method === "POST") {
      const n = Math.min(Number(url.searchParams.get("n") ?? env.BATCH_SIZE ?? 6), 6);
      return json(await runBatch(env, n));
    }
    if (url.pathname === "/resume" && req.method === "POST") {
      // 크레딧을 채웠거나 키 한도를 올린 뒤 수집을 다시 연다. 예산 상한은 wrangler.toml의 BUDGET_USD를 올려 다시 배포한다
      await env.DB.prepare(`UPDATE meta SET value = 0 WHERE key = 'halted'`).run();
      return json({ halted: false });
    }
    if (url.pathname === "/requeue" && req.method === "POST") {
      // 실패 처리된 작업을 다시 대기열에 넣는다 (모델 ID를 고친 뒤 등)
      const r = await env.DB.prepare(`UPDATE jobs SET status = 'pending', attempts = 0 WHERE status = 'failed'`).run();
      return json({ requeued: r.meta.changes });
    }
    if (url.pathname === "/export") {
      // ord 기준 페이지 조회. 응답 본문이 커서 한 번에 50건까지만 내보낸다 (CPU 10ms 한도)
      const after = Number(url.searchParams.get("after") ?? 0);
      const limit = Math.min(Number(url.searchParams.get("limit") ?? 50), 50);
      const r = await env.DB.prepare(
        `SELECT j.id, j.ord, j.stage, j.arm, j.variant, j.model_key, j.model, j.lang, j.city, j.traveler, j.duration, j.budget, j.season, j.rep,
                r.content, r.finish_reason, r.model_returned, r.prompt_tokens, r.completion_tokens, r.reasoning_tokens, r.cost_usd, r.latency_ms, r.created_at
         FROM jobs j JOIN responses r ON r.job_id = j.id
         WHERE j.status = 'done' AND j.ord > ?1 ORDER BY j.ord LIMIT ?2`,
      ).bind(after, limit).all();
      return json({ rows: r.results, next_after: r.results.length ? (r.results[r.results.length - 1] as any).ord : null }, 200, false);
    }
    if (url.pathname === "/check-models") {
      // 설정한 모델 ID가 OpenRouter 목록에 실제로 있는지 확인한다. 목록이 커서 JSON 파싱 대신 문자열 검색을 쓴다
      const models = await env.DB.prepare(`SELECT DISTINCT model FROM jobs`).all<{ model: string }>();
      const list = await (await fetch(`${OPENROUTER}/models`)).text();
      return json((models.results ?? []).map((m) => ({ model: m.model, listed: list.includes(`"id":"${m.model}"`) || list.includes(`"id": "${m.model}"`) })));
    }
    return json({ endpoints: ["GET /status", "POST /run?n=6", "POST /resume", "POST /requeue", "GET /export?after=0&limit=50", "GET /check-models"] });
  },
} satisfies ExportedHandler<Env>;
