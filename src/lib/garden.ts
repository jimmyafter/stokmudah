import { GARDEN_DAYS, GARDEN_MAX_MISSED, type Garden } from '../types';

export const defaultGarden: Garden = {
  status: 'none',
  plantedOn: '',
  lastWatered: null,
  daysWatered: 0,
  streak: 0,
  bestStreak: 0,
  trees: 0,
  reminder: true,
};

/** Whole days between two YYYY-MM-DD dates (positive when `to` is later). */
export function diffDays(from: string, to: string): number {
  const [fy, fm, fd] = from.split('-').map(Number);
  const [ty, tm, td] = to.split('-').map(Number);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000);
}

/** Full days in a row without watering, not counting today (today can still be saved). */
export function missedDays(g: Garden, today: string): number {
  if (g.status !== 'growing') return 0;
  const since = g.lastWatered ?? g.plantedOn;
  const elapsed = diffDays(since, today);
  return Math.max(0, g.lastWatered ? elapsed - 1 : elapsed);
}

export function wateredToday(g: Garden, today: string): boolean {
  return g.lastWatered === today;
}

/** The plant dies once it has gone more than GARDEN_MAX_MISSED days without water. */
export function settle(g: Garden, today: string): Garden {
  if (g.status === 'growing' && missedDays(g, today) > GARDEN_MAX_MISSED) return { ...g, status: 'dead' };
  return g;
}

export function plant(g: Garden, today: string): Garden {
  return { ...g, status: 'growing', plantedOn: today, lastWatered: null, daysWatered: 0, streak: 0 };
}

/** Water once per day. Returns the same object when nothing changes. */
export function water(g: Garden, today: string): Garden {
  const settled = settle(g, today);
  if (settled.status !== 'growing' || settled.lastWatered === today) return settled;
  const consecutive = settled.lastWatered !== null && diffDays(settled.lastWatered, today) === 1;
  const streak = consecutive ? settled.streak + 1 : 1;
  const daysWatered = settled.daysWatered + 1;
  const done = daysWatered >= GARDEN_DAYS;
  return {
    ...settled,
    lastWatered: today,
    daysWatered,
    streak,
    bestStreak: Math.max(settled.bestStreak, streak),
    status: done ? 'done' : 'growing',
    trees: done ? settled.trees + 1 : settled.trees,
  };
}

/** Picture stage from days watered: 0 seed, 1 sprout, 2 plant, 3 sapling, 4 young tree, 5 full tree. */
export function stageFor(daysWatered: number): 0 | 1 | 2 | 3 | 4 | 5 {
  if (daysWatered >= GARDEN_DAYS) return 5;
  if (daysWatered >= 23) return 4;
  if (daysWatered >= 15) return 3;
  if (daysWatered >= 7) return 2;
  if (daysWatered >= 1) return 1;
  return 0;
}
