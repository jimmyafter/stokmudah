import type { TFunction } from '@/i18n';
import type { Language, Place } from '@/types';

/** Places every household starts with. They cannot be renamed or removed. */
export const BUILT_IN_PLACES = ['kitchen', 'bathroom', 'storeroom'] as const;

export const OTHER_PLACE = 'other';

const SECTION_LABELS: Record<Language, Record<string, string>> = {
  en: { kitchen: 'Kitchen', bathroom: 'Bathroom', storeroom: 'Store room', other: 'Other' },
  ms: { kitchen: 'Dapur', bathroom: 'Bilik air', storeroom: 'Stor', other: 'Lain-lain' },
};

export function isBuiltIn(id: string): boolean {
  return (BUILT_IN_PLACES as readonly string[]).includes(id);
}

/** All place ids in display order: built-in first, then the ones the user added. */
export function placeIds(places: Place[]): string[] {
  return [...BUILT_IN_PLACES, ...places.map((p) => p.id)];
}

/** Display name for a place id. Falls back to "Other" if a custom place was removed. */
export function placeName(t: TFunction, places: Place[], id: string): string {
  if (isBuiltIn(id)) return t(`loc.${id}` as 'loc.kitchen');
  return places.find((p) => p.id === id)?.name ?? t('loc.other');
}

/** Same as `placeName`, for code that only has the language (shopping list text). */
export function placeLabel(language: Language, places: Place[], id: string): string {
  return SECTION_LABELS[language][id] ?? places.find((p) => p.id === id)?.name ?? SECTION_LABELS[language].other;
}
