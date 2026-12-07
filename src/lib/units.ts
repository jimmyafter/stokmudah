import type { TFunction } from '@/i18n';
import type { Unit } from '@/types';

/** Units the user can pick when adding an item. Carton (whole) is a way of buying, not stored units. */
export const UNIT_CHOICES = ['pack', 'carton', 'bird', 'kg', 'piece', 'bottle', 'litre'] as const;
export type UnitChoice = (typeof UNIT_CHOICES)[number];

/** Things counted one by one (eggs, tins, a whole chicken) have no "half full" state, so no open-pack level. */
export function isCountedWhole(unit: Unit | undefined): boolean {
  return unit === 'piece' || unit === 'bird';
}

/** Where "Low" starts for a new item: one pack (bottle, kg...) left, or 3 pieces. A whole bird is low at 1. */
export function defaultMinStock(unit: Unit | undefined): number {
  return unit === 'piece' ? 3 : 1;
}

/** The smallest "low" level, and the step the stepper moves in. Whole-counted things step by 1, the rest by half. */
export function lowStep(unit: Unit | undefined): { min: number; step: number } {
  return isCountedWhole(unit) ? { min: 1, step: 1 } : { min: 0.5, step: 0.5 };
}

export function unitSingular(t: TFunction, unit: UnitChoice | undefined): string {
  return t(`unit.${unit ?? 'pack'}` as const);
}

/** The label on the unit picker. "Bird" gets an example so it is clear it means a whole chicken, duck and so on. */
export function unitPickLabel(t: TFunction, unit: UnitChoice): string {
  return unit === 'bird' ? t('unit.birdPick') : unitSingular(t, unit);
}

export function unitPlural(t: TFunction, unit: Unit | undefined): string {
  return t(`units.${unit ?? 'pack'}` as const);
}
