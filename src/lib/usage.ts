import { parseISODate, toISODate } from '@/lib/dates';
import { unitsLeft } from '@/lib/stock';
import type { Item, UsageEvent } from '@/types';

const DAY = 86400000;
/** Days of use needed before we dare to forecast. */
export const MIN_FORECAST_DAYS = 14;

export interface UsageSummary {
  /** Packs used in each of the last four 7-day blocks, oldest first. */
  weeks: number[];
  thrown: number;
  hasAny: boolean;
  /** Average packs used per week, or null until there is enough history. */
  perWeek: number | null;
  /** Days until stock runs out at that pace, or null when unknown. */
  daysLeft: number | null;
}

export function summarizeUsage(item: Item, usage: UsageEvent[], today: Date = new Date()): UsageSummary {
  const mine = usage.filter((e) => e.itemId === item.id);
  const weeks = [0, 0, 0, 0];
  let thrown = 0;
  let earliest: string | null = null;
  const t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  for (const e of mine) {
    const ago = Math.round((t0 - parseISODate(e.date).getTime()) / DAY);
    if (ago < 0 || ago > 27) continue;
    if (earliest === null || e.date < earliest) earliest = e.date;
    if (e.kind === 'thrown') {
      thrown += e.qty;
    } else {
      weeks[3 - Math.floor(ago / 7)] += e.qty;
    }
  }
  const hasAny = mine.some((e) => e.date >= toISODate(new Date(t0 - 27 * DAY)));
  let perWeek: number | null = null;
  let daysLeft: number | null = null;
  if (earliest !== null) {
    const age = Math.round((t0 - parseISODate(earliest).getTime()) / DAY) + 1;
    if (age >= MIN_FORECAST_DAYS) {
      const total = weeks.reduce((a, b) => a + b, 0);
      perWeek = total / (Math.min(28, age) / 7);
      if (perWeek > 0) daysLeft = Math.round(unitsLeft(item) / (perWeek / 7));
    }
  }
  return { weeks, thrown, hasAny, perWeek, daysLeft };
}
