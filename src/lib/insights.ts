import { toISODate } from '@/lib/dates';
import type { Category, Item, PurchaseEvent, UsageEvent } from '@/types';

export interface SpendSummary {
  /** The last six months, oldest first. `key` is YYYY-MM. */
  months: { key: string; date: Date; total: number }[];
  /** Spend this month and last month, in RM. */
  current: number;
  previous: number;
  /** Spend this month by category, biggest first. Empty when nothing was priced. */
  byCategory: { category: Category; total: number }[];
  /** Purchases this month, and how many of them had no price. */
  purchasesThisMonth: number;
  unpricedThisMonth: number;
  /** Packs thrown away this month and what they were worth at the item's last price. */
  thrown: { packs: number; value: number };
  /** True once there is anything to show at all. */
  hasAny: boolean;
}

function monthKey(date: Date): string {
  return toISODate(date).slice(0, 7);
}

/** Turns the purchase and usage logs into the numbers on the Insights screen. Purchases with no price are left out of every total. */
export function summarizeSpend(purchases: PurchaseEvent[], usage: UsageEvent[], items: Item[], today: Date = new Date()): SpendSummary {
  const months = Array.from({ length: 6 }, (_, i) => {
    const date = new Date(today.getFullYear(), today.getMonth() - (5 - i), 1);
    return { key: monthKey(date), date, total: 0 };
  });
  const byKey = new Map(months.map((m) => [m.key, m]));
  const thisKey = months[5].key;
  const byCategory = new Map<Category, number>();
  let purchasesThisMonth = 0;
  let unpricedThisMonth = 0;

  for (const p of purchases) {
    const key = p.date.slice(0, 7);
    const bucket = byKey.get(key);
    if (key === thisKey) purchasesThisMonth += 1;
    if (p.price === undefined) {
      if (key === thisKey) unpricedThisMonth += 1;
      continue;
    }
    const cost = p.price * p.packs;
    if (bucket) bucket.total += cost;
    if (key === thisKey) byCategory.set(p.category, (byCategory.get(p.category) ?? 0) + cost);
  }

  const priceOf = new Map(items.map((i) => [i.id, i.price]));
  const thrown = { packs: 0, value: 0 };
  for (const e of usage) {
    if (e.kind !== 'thrown' || e.date.slice(0, 7) !== thisKey) continue;
    thrown.packs += e.qty;
    thrown.value += (priceOf.get(e.itemId) ?? 0) * e.qty;
  }

  return {
    months: months.map((m) => ({ ...m, total: Math.round(m.total) })),
    current: Math.round(months[5].total),
    previous: Math.round(months[4].total),
    byCategory: [...byCategory.entries()]
      .map(([category, total]) => ({ category, total: Math.round(total) }))
      .filter((c) => c.total > 0)
      .sort((a, b) => b.total - a.total),
    purchasesThisMonth,
    unpricedThisMonth,
    thrown: { packs: thrown.packs, value: Math.round(thrown.value) },
    hasAny: purchases.length > 0 || thrown.packs > 0,
  };
}
