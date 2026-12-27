// Unified daily limits and usage alerts.
//
// Each bot enforces its own budget; this module only decides what that budget is
// today. With a total limit, the unspent rest is split over the bots so that the
// limits in force never add up to more than the total: even if every bot spends
// its share before the next poll, or this process dies, the total holds.
import type { LocalDb } from "../../bot/src/db.ts";
import { logEvent } from "../../bot/src/log.ts";
import { getSetting, setSetting } from "../../bot/src/store.ts";
import { kstDate } from "../../bot/src/text.ts";
import type { BotClient, BotStatus } from "./bots.ts";
import type { OrchConfig } from "./config.ts";
import { alert, audit } from "./outbox.ts";
import { releaseBudgetWaits } from "./tasks.ts";

export type Policy = { version: number; bots: Record<string, number>; totalUsd: number | null };
const KEY = "limit_policy";
const IN_FORCE = "limits_in_force";
const EPS = 0.005;

export function getPolicy(db: LocalDb): Policy {
  const raw = getSetting(db, KEY);
  return raw ? (JSON.parse(raw) as Policy) : { version: 0, bots: {}, totalUsd: null };
}

export function setPolicy(db: LocalDb, config: OrchConfig, input: { bots?: unknown; totalUsd?: unknown }, actor: string, now: number): Policy {
  const valid = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 100_000;
  const bots: Record<string, number> = {};
  for (const [alias, usd] of Object.entries((input.bots ?? {}) as Record<string, unknown>)) {
    if (!config.bots.has(alias)) throw new Error("unknown_bot");
    if (usd === null) continue;
    if (!valid(usd)) throw new Error("invalid_limit");
    bots[alias] = usd;
  }
  const totalUsd = input.totalUsd ?? null;
  if (totalUsd !== null && !valid(totalUsd)) throw new Error("invalid_limit");
  const policy: Policy = { version: getPolicy(db).version + 1, bots, totalUsd: totalUsd as number | null };
  db.transaction(() => {
    setSetting(db, KEY, JSON.stringify(policy));
    audit(db, actor, "limits", "policy", policy, now);
    releaseBudgetWaits(db);
  });
  return policy;
}

/** Target limit per reachable bot. `held` is what unreachable bots may still spend. */
export function targets(policy: Policy, reachable: Map<string, BotStatus>, held: number): Map<string, number> {
  const own = (alias: string, s: BotStatus) => Math.min(policy.bots[alias] ?? Infinity, s.limits.ceilingUsd ?? 0);
  const out = new Map<string, number>();
  if (policy.totalUsd === null) {
    for (const [alias, s] of reachable) out.set(alias, own(alias, s));
    return out;
  }
  const spent = [...reachable.values()].reduce((sum, s) => sum + s.usage.spentUsd, 0);
  let rest = Math.max(0, policy.totalUsd - held - spent);
  // Even shares; what a bot cannot use (its own limit is lower) goes to the others.
  const room = [...reachable].map(([alias, s]) => ({ alias, base: s.usage.spentUsd, room: Math.max(0, own(alias, s) - s.usage.spentUsd) })).sort((a, b) => a.room - b.room);
  room.forEach((r, i) => {
    const share = Math.min(r.room, rest / (room.length - i));
    rest -= share;
    out.set(r.alias, r.base + share);
  });
  return out;
}

export class LimitMonitor {
  readonly last = new Map<string, BotStatus>();
  private readonly fails = new Map<string, { count: number; since: number; alerted: boolean }>();
  private readonly db: LocalDb;
  private readonly config: OrchConfig;
  private readonly client: BotClient;
  constructor(db: LocalDb, config: OrchConfig, client: BotClient) {
    this.db = db;
    this.config = config;
    this.client = client;
  }

  reachable(alias: string): boolean {
    return this.last.has(alias) && !this.fails.has(alias);
  }

  private failed(alias: string, now: number): void {
    const f = this.fails.get(alias) ?? { count: 0, since: now, alerted: false };
    f.count += 1;
    if (f.count >= 3 && !f.alerted) {
      f.alerted = true;
      alert(this.db, this.config.alertChannelId, `down:${alias}:${f.since}`, "error", `${alias} 봇에 연결할 수 없습니다. 이 봇의 배치는 기다립니다. 봇은 마지막으로 적용된 한도 안에서만 동작합니다.`, now);
    }
    this.fails.set(alias, f);
  }

  async poll(now: number): Promise<void> {
    const fresh = new Map<string, BotStatus>();
    await Promise.all([...this.config.bots.keys()].map(async (alias) => {
      try {
        fresh.set(alias, await this.client.status(alias));
        const f = this.fails.get(alias);
        this.fails.delete(alias);
        if (f?.alerted) alert(this.db, this.config.alertChannelId, `up:${alias}:${f.since}`, "info", `${alias} 봇 연결이 복구됐습니다.`, now);
      } catch {
        this.failed(alias, now);
      }
    }));
    for (const [alias, s] of fresh) this.last.set(alias, s);
    await this.apply(fresh, now);
    this.usageAlerts(fresh, now);
  }

  private async apply(fresh: Map<string, BotStatus>, now: number): Promise<void> {
    const policy = getPolicy(this.db);
    // Survives a restart, so a bot that is unreachable right after one is still counted.
    const known = JSON.parse(getSetting(this.db, IN_FORCE) ?? "{}") as Record<string, number>;
    let held = 0;
    for (const alias of this.config.bots.keys()) {
      // Never seen: assume nothing about it, but say so on the dashboard.
      if (!fresh.has(alias)) held += this.last.get(alias)?.limits.effectiveUsd ?? known[alias] ?? 0;
    }
    const goal = targets(policy, fresh, held);
    const inForce = (s: BotStatus) => Math.max(s.limits.effectiveUsd ?? 0, s.usage.spentUsd);
    const push = async (alias: string, usd: number) => {
      const s = await this.client.setLimit(alias, Math.floor(usd * 10_000) / 10_000);
      fresh.set(alias, s);
      this.last.set(alias, s);
    };
    // Lower first. Raise only from what is really free afterwards.
    for (const [alias, usd] of goal) {
      const s = fresh.get(alias)!;
      if ((s.limits.effectiveUsd ?? 0) - usd <= EPS) continue;
      try {
        await push(alias, usd);
      } catch {
        this.failed(alias, now);
        logEvent("limit_push_failed", { status: alias });
      }
    }
    // Written before any raise, with the raised value: a crash in between counts too much, never too little.
    const next = { ...known };
    for (const [alias, s] of fresh) next[alias] = Math.max(s.limits.effectiveUsd ?? 0, goal.get(alias) ?? 0);
    if (JSON.stringify(next) !== JSON.stringify(known)) setSetting(this.db, IN_FORCE, JSON.stringify(next));
    let free = policy.totalUsd === null ? Infinity : policy.totalUsd - held - [...fresh.values()].reduce((sum, s) => sum + inForce(s), 0);
    for (const [alias, usd] of goal) {
      const current = inForce(fresh.get(alias)!);
      const grant = Math.min(usd - current, free);
      if (grant <= EPS) continue;
      try {
        await push(alias, current + grant);
        free -= grant;
      } catch {
        // The bot may have applied it: count it as granted.
        free -= grant;
        this.failed(alias, now);
        logEvent("limit_push_failed", { status: alias });
      }
    }
  }

  private usageAlerts(fresh: Map<string, BotStatus>, now: number): void {
    const { db, config } = this;
    const today = kstDate(now);
    const policy = getPolicy(db);
    const usd = (v: number) => `$${v.toFixed(2)}`;
    let total = 0;
    for (const s of this.last.values()) if (s.dateKst === today) total += s.usage.spentUsd;
    for (const [alias, s] of fresh) {
      if (s.dateKst !== today) continue;
      const step = Math.floor(s.usage.spentUsd / config.alertStepUsd + 1e-9);
      if (step >= 1) {
        db.transaction(() => {
          const seen = db.get<{ step: number }>(`SELECT step FROM usage_steps WHERE bot = ? AND date_kst = ?`, [alias, today])?.step ?? 0;
          if (step <= seen) return;
          db.run(`INSERT INTO usage_steps (bot, date_kst, step) VALUES (?, ?, ?) ON CONFLICT(bot, date_kst) DO UPDATE SET step = excluded.step`, [alias, today, step]);
          alert(db, config.alertChannelId, `usage:${alias}:${today}:${step}`, "info", `${alias} 오늘 사용액이 ${usd(step * config.alertStepUsd)}를 넘었습니다. 현재 ${usd(s.usage.spentUsd)} / 한도 ${usd(s.limits.effectiveUsd ?? 0)}, ${s.usage.calls}회. 전체 합계 ${usd(total)}${policy.totalUsd === null ? "" : ` / ${usd(policy.totalUsd)}`}`, now);
        });
      }
      if (s.budgetRefusedAt !== null && kstDate(s.budgetRefusedAt) === today) {
        db.transaction(() => {
          alert(db, config.alertChannelId, `limit:${alias}:${today}:v${policy.version}`, "warn", `${alias} 봇이 오늘 한도에 걸려 호출을 멈췄습니다. 사용 ${usd(s.usage.spentUsd)} / ${usd(s.limits.effectiveUsd ?? 0)}, ${s.usage.calls} / ${s.limits.calls}회, 토큰 ${s.usage.tokens.toLocaleString("en-US")} / ${(s.limits.tokens ?? 0).toLocaleString("en-US")}. 내일 0시(KST)에 풀립니다.`, now);
        });
      }
    }
    if (policy.totalUsd !== null && policy.totalUsd > 0 && total >= policy.totalUsd * 0.8) {
      db.transaction(() => {
        alert(db, config.alertChannelId, `total80:${today}:v${policy.version}`, "warn", `전체 사용액이 통합 한도의 80%를 넘었습니다. ${usd(total)} / ${usd(policy.totalUsd!)}`, now);
      });
    }
  }
}
