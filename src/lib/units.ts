import type { TFunction } from '@/i18n';
import type { Unit } from '@/types';

/** Units the user can pick when adding an item. Carton (of packs) and box (of pieces) are ways of buying, not stored units. */
export const UNIT_CHOICES = ['pack', 'carton', 'box', 'kg', 'piece', 'bottle', 'litre'] as const;
export type UnitChoice = (typeof UNIT_CHOICES)[number];

export function unitSingular(t: TFunction, unit: UnitChoice | undefined): string {
  return t(`unit.${unit ?? 'pack'}` as const);
}

export function unitPlural(t: TFunction, unit: Unit | undefined): string {
  return t(`units.${unit ?? 'pack'}` as const);
}
