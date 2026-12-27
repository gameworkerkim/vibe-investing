import assert from "node:assert/strict";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { parseCommand } from "../src/commands.ts";
import { processJob, type RuntimeState } from "../src/engine.ts";
import { PriceCache, isDeal, parseCatalog, parseFamilyArg, priceCommand, priceReport } from "../src/prices.ts";
import { getActiveRole, loadRoleFile } from "../src/role.ts";
import { loadSecrets } from "../src/secrets.ts";
import { getJob, recordReceivedJob } from "../src/store.ts";
import type { QueueJob } from "../src/types.ts";
import { openTestDb, tempDir, testConfig, writeFakeSecrets } from "./helpers.ts";

const OG = JSON.parse(readFileSync(new URL("./fixtures/opengateway-models.json", import.meta.url), "utf8")) as unknown;
const OR = JSON.parse(readFileSync(new URL("./fixtures/openrouter-models.json", import.meta.url), "utf8")) as unknown;

function catalogFetch(opts: { ogStatus?: number; orStatus?: number; fail?: boolean; count?: { n: number } } = {}): typeof fetch {
  return (async (input: string | URL | Request) => {
    if (opts.count) opts.count.n += 1;
    if (opts.fail) throw new Error("network");
    const url = String(input);
    if (url === "https://openrouter.ai/api/v1/models") return new Response(JSON.stringify(OR), { status: opts.orStatus ?? 200 });
    if (url === "https://apis.opengateway.ai/v1/models") return new Response(JSON.stringify(OG), { status: opts.ogStatus ?? 200 });
    throw new Error(`unexpected url ${url}`);
  }) as typeof fetch;
}

describe("price catalogs", () => {
  const config = testConfig(tempDir(), {});
  test("parses both catalogs, classifies families, drops non-text/free/retired", () => {
    const og = parseCatalog("opengateway", OG, 0).models;
    const or = parseCatalog("openrouter", OR, 0).models;
    const ids = (ms: typeof og) => ms.map((m) => m.id);
    assert.ok(!ids(og).includes("openai/gpt-image-2"), "image output dropped");
    assert.ok(!ids(og).includes("deepseek/deepseek-retired"), "retired dropped");
    assert.ok(!ids(og).includes("moonshotai/kimi-k3-ultrafast"), "deprecated dropped");
    assert.ok(!ids(or).includes("qwen/qwen3-free:free"), "free/:free dropped");
    const santa = og.find((m) => m.id === "deepseek/deepseek-v4.1-flash-santa")!;
    assert.equal(santa.family, "deepseek");
    assert.equal(santa.discountPercent, 99);
    assert.equal(santa.listInputPer1M, 0.3);
    assert.equal(santa.until, "2026-12-27T15:00:00Z");
    assert.ok(Math.abs(santa.inputPer1M - 0.003) < 1e-9);
    const haiku = og.find((m) => m.id === "anthropic/claude-haiku-5-5")!;
    assert.equal(haiku.family, "claude");
    assert.equal(haiku.discountPercent, null);
    assert.equal(or.find((m) => m.id === "openai/gpt-5-mini")!.family, "gpt");
    assert.equal(or.find((m) => m.id === "qwen/qwen3.8-flash")!.family, "qwen");
    assert.equal(or.find((m) => m.id === "moonshotai/kimi-k3.2-flash")!.family, "kimi");
    assert.ok(Math.abs(or.find((m) => m.id === "moonshotai/kimi-k3.2-flash")!.inputPer1M - 0.3) < 1e-9);
    // garbage payloads give empty catalogs, never throw
    assert.equal(parseCatalog("openrouter", null, 0).models.length, 0);
    assert.equal(parseCatalog("openrouter", { data: [{ id: 5 }, { id: "x".repeat(200) }, { id: "anthropic/claude-x", pricing: { prompt: "abc" } }] }, 0).models.length, 0);
    const extra = parseCatalog("openrouter", { data: [
      { id: "~anthropic/claude-haiku-latest", pricing: { prompt: "0.0000001", completion: "0.0000005" } },
      { id: "openai/gpt-oss-20b", pricing: { prompt: "0.00000003", completion: "0.00000013" } },
      { id: "openai/gpt-5-nano", pricing: { prompt: "0.00000005", completion: "0.0000004" } },
    ] }, 0).models;
    assert.deepEqual(extra.map((m) => m.id), ["openai/gpt-5-nano"], "rolling alias and gpt-oss dropped");
  });

  test("deal detection: discount vs list, or premium family under thresholds", () => {
    const og = parseCatalog("opengateway", OG, 0).models;
    const or = parseCatalog("openrouter", OR, 0).models;
    const by = (id: string) => [...og, ...or].find((m) => m.id === id)!;
    assert.equal(isDeal(by("deepseek/deepseek-v4.1-flash-santa"), config), true, "-99%");
    assert.equal(isDeal(by("anthropic/claude-haiku-5-5"), config), true, "claude at 0.10/0.50");
    assert.equal(isDeal(by("openai/gpt-5.4-mini"), config), false, "gpt at 0.75/4.50 is over the output threshold");
    assert.equal(isDeal(by("openai/gpt-5-mini"), config), true, "gpt at 0.25/2.00");
    assert.equal(isDeal(by("qwen/qwen3.8-flash"), config), false, "cheap but not premium and not discounted");
    const strict = testConfig(tempDir(), { PRICE_ALERT_MIN_DISCOUNT: "100", PRICE_ALERT_INPUT_USD_PER_1M: "0.01", PRICE_ALERT_OUTPUT_USD_PER_1M: "0.01" });
    assert.equal(isDeal(by("deepseek/deepseek-v4.1-flash-santa"), strict), false);
    assert.equal(isDeal(by("anthropic/claude-haiku-5-5"), strict), false);
  });

  test("cache: one fetch per source within TTL, stale copy kept on failure, null when never fetched", async () => {
    const count = { n: 0 };
    let now = 1_000_000;
    const cache = new PriceCache(catalogFetch({ count }), () => now);
    const a = await cache.get("opengateway", 60_000);
    const b = await cache.get("opengateway", 60_000);
    assert.equal(count.n, 1);
    assert.equal(a, b);
    now += 61_000;
    await cache.get("opengateway", 60_000);
    assert.equal(count.n, 2, "refetched after TTL");
    const failing = new PriceCache(catalogFetch({ ogStatus: 500 }), () => now);
    assert.equal(await failing.get("opengateway", 60_000), null);
    const down = new PriceCache(catalogFetch({ fail: true }), () => now);
    assert.equal(await down.get("openrouter", 60_000), null);
    // a stale catalog survives a later outage
    let broken = false;
    const flaky = new PriceCache(((input: string | URL | Request) => (broken ? Promise.reject(new Error("down")) : catalogFetch()(input))) as typeof fetch, () => now);
    const first = await flaky.get("openrouter", 60_000);
    broken = true;
    now += 61_000;
    assert.equal(await flaky.get("openrouter", 60_000), first);
  });

  test("report: alert block, one cheapest pick per family and source, own price, failures named", async () => {
    const cache = new PriceCache(catalogFetch());
    const text = await priceCommand(config, "all", cache, Date.UTC(2026, 11, 27, 3, 0));
    assert.match(text, /^모델 가격 \(USD \/ 1M 토큰/);
    assert.match(text, /🔔 할인·저가 알림 \(\d+\)/);
    assert.match(text, /• OG deepseek\/deepseek-v4\.1-flash-santa 0\.0030\/0\.012 · 정가 0\.300\/1\.20 · -99% · 12-28 00:00 KST까지/);
    assert.match(text, /^claude: OR anthropic\/claude-haiku-5\.5 0\.100\/0\.500 \| OG anthropic\/claude-haiku-5-5 0\.100\/0\.500$/m);
    assert.match(text, /^gpt: OR openai\/gpt-5-mini .* \| OG openai\/gpt-5-mini /m);
    assert.match(text, /^deepseek: OR deepseek\/deepseek-v4\.1-flash-1214 .* \| OG deepseek\/deepseek-v4\.1-flash-santa .* \(-99%\)$/m);
    assert.match(text, /^qwen: OR qwen\/qwen3\.8-flash .* \| OG qwen\/qwen3\.8-flash /m);
    assert.doesNotMatch(text, /^kimi:/m, "kimi only on request");
    assert.match(text, /이 봇\(claude mock-model\): 1\.00\/2\.00 \(설정값\)/);
    assert.match(text, /조회 12-27 12:00 KST/);
    assert.doesNotMatch(text, /조회 실패/);
    assert.ok(text.length < 3500);
    // family filter shows up to 4 per source
    const kimi = await priceCommand(config, "kimi", cache, Date.now());
    // OG kimi-k3-ultrafast is status "deprecated" in the fixture and must not be offered
    assert.match(kimi, /^kimi: OR moonshotai\/kimi-k3\.2-flash 0\.300\/1\.20$/m);
    assert.doesNotMatch(kimi, /^claude:/m);
    // one source down -> named, the other still reported
    const half = await priceCommand(config, "all", new PriceCache(catalogFetch({ ogStatus: 503 })), Date.now());
    assert.match(half, /조회 실패: opengateway/);
    assert.match(half, /^claude: OR anthropic\/claude-haiku-5\.5/m);
    // both down -> no throw, explicit
    const none = priceReport([null, null], config, "all", Date.now());
    assert.match(none, /조회 실패: openrouter, opengateway/);
    assert.match(none, /알림: 해당 없음/);
    // switch off
    const off = await priceCommand(testConfig(tempDir(), { PRICE_LOOKUP: "false" }), "all", new PriceCache(catalogFetch({ fail: true })), Date.now());
    assert.match(off, /PRICE_LOOKUP=false/);
  });

  test("command parsing: !price, !가격, family aliases, bad family", () => {
    assert.deepEqual(parseCommand("!price"), { name: "price", family: "all" });
    assert.deepEqual(parseCommand("!가격 deepseek"), { name: "price", family: "deepseek" });
    assert.deepEqual(parseCommand("!prices ChatGPT"), { name: "price", family: "gpt" });
    assert.deepEqual(parseCommand("!price anthropic"), { name: "price", family: "claude" });
    assert.deepEqual(parseCommand("!price 전체"), { name: "price", family: "all" });
    assert.deepEqual(parseCommand("!price llama"), { name: "unknown", word: "price llama" });
    assert.equal(parseFamilyArg("moonshot"), "kimi");
  });

  test("end to end: a mentioned !price goes through the engine with the injected cache, no model call", async () => {
    const dir = tempDir("alice-price-");
    writeFakeSecrets(dir);
    const rolePath = path.join(dir, "role.md");
    writeFileSync(rolePath, "# 역할\n");
    const cfg = testConfig(dir, { BOT_ENABLED: "true", ROLE_FILE: rolePath, PROVIDER: "openrouter", MODEL: "moonshotai/kimi-k3.2-flash", INPUT_USD_PER_1M: "0.30", OUTPUT_USD_PER_1M: "1.20" });
    const db = openTestDb(dir);
    const count = { n: 0 };
    const state: RuntimeState = { db, config: cfg, botEnabled: true, secrets: loadSecrets(dir), role: getActiveRole(db, loadRoleFile(cfg.roleFile)), priceCache: new PriceCache(catalogFetch({ count })) };
    try {
      const job: QueueJob = { teamId: "TLOCAL", eventId: "EvPrice1", channelId: "CLOCAL", userId: "ULOCAL", rootTs: "1700000000.000001", eventTs: "1700000000.000001", question: "!price claude" };
      assert.equal(recordReceivedJob(db, job, Date.now(), cfg.dedupTtlMs), true);
      assert.equal((await processJob(state, job)).outcome, "ack");
      const text = getJob(db, "TLOCAL", "EvPrice1")?.generated_text ?? "";
      assert.match(text, /^claude: OR anthropic\/claude-haiku-5\.5/m);
      assert.match(text, /이 봇\(openrouter moonshotai\/kimi-k3\.2-flash\): 0\.300\/1\.20/);
      assert.equal(count.n, 2, "one fetch per source");
      const job2: QueueJob = { ...job, eventId: "EvPrice2", eventTs: "1700000000.000002", rootTs: "1700000000.000002", question: "!가격" };
      assert.equal(recordReceivedJob(db, job2, Date.now(), cfg.dedupTtlMs), true);
      assert.equal((await processJob(state, job2)).outcome, "ack");
      assert.equal(count.n, 2, "second command served from cache");
      assert.match(getJob(db, "TLOCAL", "EvPrice2")?.generated_text ?? "", /🔔/);
    } finally {
      db.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("price catalog body bound", () => {
  test("an oversized catalog is dropped before it is buffered; a cached catalog survives", async () => {
    let big = false;
    const fetchImpl: typeof fetch = (async (input: string | URL | Request) => {
      const url = String(input);
      if (big) return new Response(new ReadableStream<Uint8Array>({ pull(c) { c.enqueue(new Uint8Array(65536)); } }), { status: 200 });
      return new Response(JSON.stringify(url.includes("openrouter") ? OR : OG), { status: 200, headers: { "content-type": "application/json" } });
    }) as typeof fetch;
    let t = 1_000_000;
    const cache = new PriceCache(fetchImpl, () => t);
    const first = await cache.get("opengateway", 1000);
    assert.ok(first && first.models.length > 0);
    big = true;
    t += 5000;
    const again = await cache.get("opengateway", 1000);
    assert.equal(again, first, "oversized response keeps the stale catalog");
    const fresh = new PriceCache(fetchImpl, () => t);
    assert.equal(await fresh.get("openrouter", 1000), null, "oversized with no cache -> null");
  });
});
