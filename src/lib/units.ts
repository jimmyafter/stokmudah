import type { TFunction } from '@/i18n';
import type { Unit } from '@/types';

/** Units the user can pick when adding an item. Carton (whole) is a way of buying, not stored units. */
export const UNIT_CHOICES = ['pack', 'carton', 'bird', 'kg', 'piece', 'bottle', 'litre'] as const;
export type UnitChoice = (typeof UNIT_CHOICES)[number];

/** Things counted one by one (eggs, tins, a whole chicken) have no "half full" state, so no open-pack level. */
export function isCountedWhole(unit: Unit | undefined): boolean {
  return unit === 'piece' || unit === 'bird';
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
