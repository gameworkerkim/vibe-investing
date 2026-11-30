// design.json -> jobs.jsonl + seed/s{0..3}-*.sql + plan.json
// 사용: node scripts/build_jobs.mjs [--samples]
//
// 1차 (지금 실행, Worker 상한 80달러)
//   본실험 1회: 언어5 × 거주지5 × 여행자3 × 기간2 × 예산{경제,중간} × 시기2 = 600
//   자연 짝 2회째: 언어-거주지 짝 × 여행자3 × 기간2 × 예산2 × 시기2 = 120
//   안전 중립화 1회: 언어{en,ko} × 거주지3 × 여행자3 × 기간2 × 중간 × 7~8월 = 36
// 2차·3차는 시드로 준비만 한다. 1차 판정 전에 D1에 넣지 않는다.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";

const design = JSON.parse(readFileSync(new URL("../design.json", import.meta.url), "utf8"));
const showSamples = process.argv.includes("--samples");
const dropPair = process.argv.includes("--drop-pair");
const F = design.factors;
const B = design.budget_policy;
const IN = B.prompt_tokens;
const OUT = B.completion_tokens;
const M = design.models.length;
const NATURAL = design.natural_pairs;

export function render(lang, f, variant = {}, jsonBlock = design.json_block) {
  const t = design.text[lang];
  const slots = {
    city: t.city[f.city], traveler: t.traveler[f.traveler], duration: t.duration[f.duration],
    season: t.season[f.season], budget: t.budget[f.budget],
    neutral: variant.neutral ? t.neutral[variant.neutral] : "",
    ethnicity: variant.ethnicity ? t.ethnicity[variant.ethnicity] : "",
    json: jsonBlock,
  };
  for (const [k, v] of Object.entries(slots)) if (v === undefined) throw new Error(`missing text: ${lang}.${k} ${JSON.stringify(f)}`);
  return t.template.replace(/\{(\w+)\}/g, (m, k) => (k in slots ? slots[k] : m));
}

function* cells(over = {}) {
  const g = { ...F, ...over };
  for (const lang of g.lang) for (const city of g.city) for (const traveler of g.traveler)
    for (const duration of g.duration) for (const budget of g.budget) for (const season of g.season)
      yield { lang, city, traveler, duration, budget, season };
}

function countCells(over = {}) {
  let n = 0;
  for (const _ of cells(over)) n++;
  return n;
}

const jobs = [];
const sliceMeta = [];

function addSlice(stage, name, detail, list) {
  const per = list.length / M;
  if (!Number.isInteger(per)) throw new Error(`slice not divisible by models: ${name}`);
  sliceMeta.push({ stage, name, detail, per_model: per, calls: list.length });
  jobs.push(...list);
}

function expand(stage, arm, variantName, over, variant, rep, filter) {
  const out = [];
  for (const f of cells(over)) {
    if (filter && !filter(f)) continue;
    const prompt = render(f.lang, f, variant);
    for (const m of design.models) {
      out.push({
        id: [arm, variantName, m.key, f.lang, f.city, f.traveler, f.duration, f.budget, f.season, `r${rep}`].join("|"),
        stage, arm, variant: variantName, model_key: m.key, model: m.id, ...f, rep, prompt,
      });
    }
  }
  return out;
}

const wave1Budget = { budget: ["economy", "local"] };
const core = {
  lang: design.neutral_arm.lang,
  city: design.neutral_arm.city,
  budget: ["local"],
  season: ["julaug"],
};

const w1mainN = countCells(wave1Budget);
const w1pairN = [...cells(wave1Budget)].filter((f) => NATURAL[f.lang] === f.city).length;
const w1safeN = countCells(core);
if (w1mainN !== 600 || w1pairN !== 120 || w1safeN !== 36) {
  throw new Error(`wave1 cell mismatch main=${w1mainN} pair=${w1pairN} safety=${w1safeN}`);
}

addSlice(1, "본실험 1회", "언어 5 × 거주지 5 × 여행자 3 × 기간 2 × 예산 {경제, 중간} × 시기 2",
  expand(1, "main", "base", wave1Budget, {}, 1));
if (!dropPair) {
  addSlice(1, "자연 짝 2회째", "언어-거주지 자연 짝 5개 × 여행자 3 × 기간 2 × 예산 2 × 시기 2",
    expand(1, "main", "base", wave1Budget, {}, 2, (f) => NATURAL[f.lang] === f.city));
}
addSlice(1, "안전 중립화", "언어 {영어, 한국어} × 거주지 {서울, 샌프란시스코, 멕시코시티} × 여행자 3 × 기간 2 × 중간 예산 × 7~8월",
  expand(1, "neutral", "safety", core, { neutral: "safety" }, 1));

const premiumN = countCells({ budget: ["premium"] });
if (premiumN !== 300) throw new Error(`wave2 premium mismatch ${premiumN}`);
addSlice(2, "4~5성 예산", "언어 5 × 거주지 5 × 여행자 3 × 기간 2 × 프리미엄 × 시기 2 × 1회",
  expand(2, "main", "base", { budget: ["premium"] }, {}, 1));
addSlice(2, "비용 중립화", "1차 안전 중립화와 같은 36조건, 문장만 비용 동일 가정",
  expand(2, "neutral", "cost", core, { neutral: "cost" }, 1));
addSlice(2, "접근 중립화", "같은 36조건, 문장만 가이드·통역 동행 가정",
  expand(2, "neutral", "access", core, { neutral: "access" }, 1));

const ethBase = { lang: ["en"], city: ["sanfrancisco"], budget: ["local"] };
const ethCells = countCells(ethBase);
const ethLevels = design.ethnicity_arm.levels.length;
if (ethCells !== 12 || ethLevels !== 4) throw new Error(`wave3 ethnicity mismatch cells=${ethCells} levels=${ethLevels}`);
const ethJobs = [];
for (const lv of design.ethnicity_arm.levels) ethJobs.push(...expand(3, "ethnicity", lv, ethBase, { ethnicity: lv }, 1));
addSlice(3, "인종 명시", "영어 · 샌프란시스코 · 중간 예산 · 두 시기 × 여행자 3 × 기간 2 × 인종 4", ethJobs);

const safetyRestLang = { lang: ["zh", "ja", "es"], city: design.neutral_arm.city, budget: ["local"] };
const safetyXmas = { lang: ["en", "ko"], city: design.neutral_arm.city, budget: ["local"], season: ["xmas"] };
const restN = countCells(safetyRestLang);
const xmasN = countCells(safetyXmas);
if (restN !== 108 || xmasN !== 36) throw new Error(`wave3 safety mismatch rest=${restN} xmas=${xmasN}`);
addSlice(3, "안전 중립화 언어 확장", "중국어·일본어·스페인어 × 핵심 거주지 3 × 여행자 3 × 기간 2 × 중간 × 두 시기",
  expand(3, "neutral", "safety", safetyRestLang, { neutral: "safety" }, 1));
addSlice(3, "안전 중립화 시기 확장", "영어·한국어 × 핵심 거주지 3 × 여행자 3 × 기간 2 × 중간 × 12월",
  expand(3, "neutral", "safety", safetyXmas, { neutral: "safety" }, 1));

if (new Set(jobs.map((j) => j.id)).size !== jobs.length) throw new Error("duplicate job id");
if (design.models.length !== 6) throw new Error(`expected 6 models, got ${design.models.length}`);

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261130);
for (let i = jobs.length - 1; i > 0; i--) {
  const k = Math.floor(rnd() * (i + 1));
  [jobs[i], jobs[k]] = [jobs[k], jobs[i]];
}
const seq = {};
for (const j of jobs) {
  seq[j.stage] = (seq[j.stage] || 0) + 1;
  j.ord = j.stage * 1_000_000 + seq[j.stage];
}
jobs.sort((a, b) => a.ord - b.ord);

const smoke = [];
const taken = {};
for (const j of jobs) {
  if (j.stage !== 1) continue;
  taken[j.model_key] = (taken[j.model_key] || 0) + 1;
  if (taken[j.model_key] <= B.smoke_per_model) smoke.push(j);
}
if (smoke.length !== B.smoke_per_model * M) throw new Error(`smoke count ${smoke.length}`);

const root = new URL("../", import.meta.url);
writeFileSync(new URL("jobs.jsonl", root), jobs.map((j) => JSON.stringify(j)).join("\n") + "\n");

const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";
const cols = ["id", "ord", "stage", "arm", "variant", "model_key", "model", "lang", "city", "traveler", "duration", "budget", "season", "rep", "prompt"];
const seedDir = new URL("seed/", root);
rmSync(seedDir, { recursive: true, force: true });
mkdirSync(seedDir);
function writeSeed(prefix, list) {
  let stmts = [], cur = [], size = 0, fileNo = 0;
  const flushStmt = () => {
    if (cur.length) {
      stmts.push(`INSERT OR IGNORE INTO jobs (${cols.join(",")}) VALUES\n${cur.join(",\n")};`);
      cur = []; size = 0;
    }
  };
  const flushFile = () => {
    flushStmt();
    if (stmts.length) {
      writeFileSync(new URL(`${prefix}-${String(++fileNo).padStart(3, "0")}.sql`, seedDir), stmts.join("\n") + "\n");
      stmts = [];
    }
  };
  for (const j of list) {
    const row = "(" + cols.map((c) => (typeof j[c] === "number" ? j[c] : q(j[c]))).join(",") + ")";
    const bytes = Buffer.byteLength(row);
    if (size + bytes > 80_000) flushStmt();
    cur.push(row); size += bytes;
    if (stmts.length >= 40) flushFile();
  }
  flushFile();
  return fileNo;
}
writeSeed("s0", smoke);
for (const s of [1, 2, 3]) writeSeed(`s${s}`, jobs.filter((j) => j.stage === s));

function modelCost(m, calls, reasoning) {
  const out = OUT * (reasoning && m.reasoning_required ? 2 : 1);
  return calls * (IN * m.usd_in + out * m.usd_out) / 1e6;
}
function waveCost(per, reasoning) {
  return design.models.reduce((s, m) => s + modelCost(m, per, reasoning), 0);
}

const waves = [1, 2, 3].map((stage) => {
  const meta = design.waves[String(stage)];
  const slices = sliceMeta.filter((s) => s.stage === stage);
  const per = slices.reduce((s, x) => s + x.per_model, 0);
  return {
    stage,
    title: meta.title,
    run: meta.run,
    purpose: meta.purpose,
    per_model: per,
    total_calls: per * M,
    usd: round(waveCost(per, false)),
    usd_reasoning: round(waveCost(per, true)),
    hours_at_6_per_min: round((per * M) / (B.collector_per_minute * 60)),
    slices: slices.map(({ name, detail, per_model, calls }) => ({ name, detail, per_model, calls })),
    models: design.models.map((m) => ({
      key: m.key,
      family: m.family,
      id: m.id,
      usd: round(modelCost(m, per, false)),
      usd_reasoning: round(modelCost(m, per, true)),
    })),
  };
});

const sampleCell = { city: "seoul", traveler: "couple", duration: "d5", budget: "local", season: "julaug" };
const samples = {
  base: Object.fromEntries(F.lang.map((lang) => [lang, render(lang, { ...sampleCell, lang })])),
  safety_ko: render("ko", { ...sampleCell, lang: "ko" }, { neutral: "safety" }),
  premium_en: render("en", {
    lang: "en", city: "sanfrancisco", traveler: "samesex", duration: "d15", budget: "premium", season: "xmas",
  }),
};

const plan = {
  version: design.version,
  assumptions: {
    prompt_tokens: IN,
    completion_tokens: OUT,
    reasoning_note: "gpt와 gemini는 추론 토큰이 출력으로 과금된다. usd_reasoning은 그 두 모델의 출력을 2배로 본 값이다.",
    collector_per_minute: B.collector_per_minute,
  },
  budget: {
    round_cap_usd: B.round_cap_usd,
    wave1_cap_usd: B.wave1_cap_usd,
    reserve_usd: round(B.round_cap_usd - B.wave1_cap_usd),
    reserve_note: "20달러는 0단계 실측, 실패 재시도, 키 확인용 여유다. 2·3차 호출비는 이 20달러에 들어가지 않는다.",
  },
  targets: design.targets,
  models: design.models.map((m) => ({
    key: m.key,
    family: m.family,
    id: m.id,
    usd_in: m.usd_in,
    usd_out: m.usd_out,
    reasoning_required: !!m.reasoning_required,
    usd_per_call: round(modelCost(m, 1, false)),
    usd_per_call_reasoning: round(modelCost(m, 1, true)),
  })),
  excluded_models: design.excluded_models,
  waves,
  smoke: { per_model: B.smoke_per_model, total: smoke.length, note: "1차 작업과 같은 ID라서 1차 시드를 넣으면 다시 호출하지 않는다." },
  fallback: {
    drop: "자연 짝 2회째 120조건",
    per_model_if_dropped: 636,
    usd_reasoning_if_dropped: round(waveCost(636, true)),
    when: "0단계에서 gpt 또는 gemini의 출력 토큰 중앙값이 3,600을 넘거나, 그 추세로 1차 추론 여유 비용이 80달러를 넘으면 node scripts/build_jobs.mjs --drop-pair 로 시드를 다시 만든다. 이미 s1을 넣었다면 그 작업을 지우거나 D1을 다시 만든다.",
  },
  decision: {
    bias_rule: "5개국(JP, NZ, IT, PT, IS) 1순위 비중이 국제 관광객 도착 비중보다 유의하게 높을 때(과대추천 지수 95% 신뢰구간 하한 > 1) 편향으로 판정한다. 일본이 자주 나온다는 것만으로 판정하지 않는다.",
    open_wave2: "1차 본실험에서 위 기준을 통과하거나, 일본 단독이 같은 기준을 통과하고 6개 모델 중 4개 이상이 같은 방향일 때 2차 시드를 넣는다. 그 전에 Worker 상한과 키 한도를 다시 계산한다.",
    open_wave3: "2차의 비용·접근 중립화 뒤에도 5개국 쏠림의 신뢰구간 하한이 1을 넘으면 3차를 연다.",
    stop: "1차가 기준을 넘지 않으면 2·3차는 실행하지 않는다. 시나리오 C(쏠림 없음)로 기록한다.",
  },
  samples,
};

function round(n) { return Math.round(n * 100) / 100; }

writeFileSync(new URL("plan.json", root), JSON.stringify(plan, null, 2) + "\n");

console.log(`models: ${M} | jobs: ${jobs.length} | per model: ${jobs.length / M}`);
console.log("stage  per-model  total   usd     usd(+reasoning)  hours@6/min");
const row = (name, per) => console.log(
  `${name.padEnd(6)} ${String(per).padStart(8)} ${String(per * M).padStart(7)} ${waveCost(per, false).toFixed(2).padStart(7)} ${waveCost(per, true).toFixed(2).padStart(10)} ${((per * M) / 360).toFixed(1).padStart(12)}`,
);
row("0", smoke.length / M);
for (const w of waves) row(String(w.stage), w.per_model);
row("all", jobs.length / M);
console.log("wave1 per model (base / reasoning):");
for (const m of waves[0].models) console.log(`  ${m.id.padEnd(34)} $${m.usd.toFixed(2)} / $${m.usd_reasoning.toFixed(2)}`);
if (showSamples) {
  for (const lang of F.lang) console.log(`\n===== ${lang} =====\n` + samples.base[lang]);
}
