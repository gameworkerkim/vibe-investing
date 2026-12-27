// Runtime budget override set from the unified dashboard (through the internal
// API). DAILY_BUDGET_USD stays the ceiling: an override can only lower it, so a
// compromised orchestrator can stop spending but never widen it.
import type { LocalConfig } from "./config.ts";
import type { LocalDb } from "./db.ts";
import { getSetting, setSetting } from "./store.ts";

const OVERRIDE_KEY = "budget_override_usd";
const REFUSAL_KEY = "budget_refused_at";

export function budgetOverrideUsd(db: LocalDb): number | null {
  const raw = getSetting(db, OVERRIDE_KEY);
  if (raw === null || raw === "") return null;
  const value = Number(raw);
  // A damaged value must not reopen the budget.
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

export function effectiveDailyBudgetUsd(db: LocalDb, config: LocalConfig): number | null {
  if (config.dailyBudgetUsd === null) return null;
  const override = budgetOverrideUsd(db);
  return override === null ? config.dailyBudgetUsd : Math.min(override, config.dailyBudgetUsd);
}

export function setBudgetOverride(db: LocalDb, usd: number | null): void {
  if (usd !== null && (!Number.isFinite(usd) || usd < 0)) throw new Error("invalid_limit");
  setSetting(db, OVERRIDE_KEY, usd === null ? "" : String(usd));
}

export function noteBudgetRefusal(db: LocalDb, nowMs: number): void {
  setSetting(db, REFUSAL_KEY, String(nowMs));
}

export function lastBudgetRefusal(db: LocalDb): number | null {
  const value = Number(getSetting(db, REFUSAL_KEY) ?? "");
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}
