import type { TFunction } from '@/i18n';
import type { Unit } from '@/types';

/** Units the user can pick when adding an item. Carton (whole) is a way of buying, not stored units. */
export const UNIT_CHOICES = ['pack', 'carton', 'kg', 'piece', 'bottle', 'litre'] as const;
export type UnitChoice = (typeof UNIT_CHOICES)[number];

/** Things counted one by one (eggs, tins) have no "half full" state, so no open-pack level. */
export function isCountedWhole(unit: Unit | undefined): boolean {
  return unit === 'piece';
}

export function unitSingular(t: TFunction, unit: UnitChoice | undefined): string {
  return t(`unit.${unit ?? 'pack'}` as const);
}

export function unitPlural(t: TFunction, unit: Unit | undefined): string {
  return t(`units.${unit ?? 'pack'}` as const);
}
