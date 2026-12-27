// Korean time only: UTC+9, no daylight saving, so fixed arithmetic is exact.
const KST = 9 * 3600_000;
const MINUTE = 60_000;
const DAY = 86_400_000;

export function formatKst(ms: number): string {
  return `${new Date(ms + KST).toISOString().slice(0, 16).replace("T", " ")} KST`;
}

export function nextKstMidnight(ms: number): number {
  return (Math.floor((ms + KST) / DAY) + 1) * DAY - KST;
}

export function parseKstDateTime(text: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})$/.exec(text.trim());
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number) as [number, number, number, number, number];
  const utc = Date.UTC(y, mo - 1, d, h, mi);
  const back = new Date(utc);
  // Reject 02-30, 25:00 and the like instead of rolling over.
  if (back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d || back.getUTCHours() !== h || back.getUTCMinutes() !== mi) return null;
  return utc - KST;
}

export type Cron = { minute: Set<number>; hour: Set<number>; dom: Set<number>; month: Set<number>; dow: Set<number>; domAny: boolean; dowAny: boolean };

function field(text: string, min: number, max: number): Set<number> {
  const out = new Set<number>();
  for (const part of text.split(",")) {
    const m = /^(\*|\d{1,2}(?:-\d{1,2})?)(?:\/(\d{1,2}))?$/.exec(part);
    if (!m) throw new Error("invalid_cron");
    const step = m[2] === undefined ? 1 : Number(m[2]);
    let lo = min;
    let hi = max;
    if (m[1] !== "*") {
      const [a, b] = m[1]!.split("-").map(Number) as [number, number | undefined];
      lo = a;
      hi = b ?? (m[2] === undefined ? a : max);
    }
    if (step < 1 || lo < min || hi > max || lo > hi) throw new Error("invalid_cron");
    for (let v = lo; v <= hi; v += step) out.add(v);
  }
  return out;
}

export function parseCron(spec: string): Cron {
  const parts = spec.trim().split(/\s+/);
  if (parts.length !== 5) throw new Error("invalid_cron");
  const [mi, h, dom, mo, dow] = parts as [string, string, string, string, string];
  const days = field(dow, 0, 7);
  if (days.delete(7)) days.add(0);
  return { minute: field(mi, 0, 59), hour: field(h, 0, 23), dom: field(dom, 1, 31), month: field(mo, 1, 12), dow: days, domAny: dom.startsWith("*"), dowAny: dow.startsWith("*") };
}

/** First matching minute strictly after `after`, or null when none exists within five years (e.g. Feb 30). */
export function nextCron(cron: Cron, after: number): number | null {
  const start = Math.floor(after / MINUTE) * MINUTE + MINUTE + KST;
  let day = Math.floor(start / DAY) * DAY;
  for (let i = 0; i < 366 * 5; i += 1, day += DAY) {
    const d = new Date(day);
    if (!cron.month.has(d.getUTCMonth() + 1)) continue;
    const domOk = cron.dom.has(d.getUTCDate());
    const dowOk = cron.dow.has(d.getUTCDay());
    // Standard cron: when both day fields are restricted, either may match.
    if (!(cron.domAny || cron.dowAny ? domOk && dowOk : domOk || dowOk)) continue;
    for (let h = 0; h < 24; h += 1) {
      if (!cron.hour.has(h)) continue;
      for (let m = 0; m < 60; m += 1) {
        const at = day + h * 3600_000 + m * MINUTE;
        if (cron.minute.has(m) && at >= start) return at - KST;
      }
    }
  }
  return null;
}
