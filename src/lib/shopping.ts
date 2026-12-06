import type { ExtraLine, Item, Language, Location, Place } from '@/types';
import { OTHER_PLACE, placeIds, placeLabel } from '@/lib/places';
import { statusOf } from '@/lib/stock';

export interface ListLine {
  id: string;
  name: string;
  qty: number;
  location: Location | 'other';
  reason: 'low' | 'finished' | 'expiring' | 'extra';
  /** Estimated cost in RM, when a last price is known. */
  estimate?: number;
}

/**
 * Salary-week suggestions (v1 rules): anything that is low, or about to expire
 * and will need replacing. Quantity is what you usually buy.
 */
export function suggestedLines(items: Item[], today: Date = new Date()): ListLine[] {
  const lines: ListLine[] = [];
  for (const item of items) {
    const status = statusOf(item, today);
    if (status === 'fine') continue;
    lines.push({
      id: item.id,
      name: item.name,
      qty: item.usualQty,
      location: item.location,
      reason: status === 'low' ? 'low' : status === 'finished' ? 'finished' : 'expiring',
      estimate: item.price !== undefined ? item.price * item.usualQty : undefined,
    });
  }
  return lines;
}

export function extraToLine(extra: ExtraLine): ListLine {
  return { id: extra.id, name: extra.name, qty: extra.qty, location: 'other', reason: 'extra' };
}

export function estimateTotal(lines: ListLine[]): number {
  return lines.reduce((sum, line) => sum + (line.estimate ?? 0), 0);
}

export function groupByLocation(lines: ListLine[], places: Place[]): { location: Location | 'other'; lines: ListLine[] }[] {
  const order = [...placeIds(places), OTHER_PLACE];
  const known = new Set(order);
  return order
    .map((location) => ({
      location,
      // A line whose place was removed lands in Other rather than disappearing.
      lines: lines.filter((line) => (known.has(line.location) ? line.location === location : location === OTHER_PLACE)),
    }))
    .filter((group) => group.lines.length > 0);
}

/** Plain-text checklist for WhatsApp, in the user's language. */
export function buildWhatsAppMessage(lines: ListLine[], language: Language, dateLabel: string, places: Place[]): string {
  const title = language === 'ms' ? 'Senarai beli-belah' : 'Shopping list';
  const estimateLabel = language === 'ms' ? 'Anggaran' : 'Estimate';
  const out: string[] = [`${title} (${dateLabel})`];
  for (const group of groupByLocation(lines, places)) {
    out.push('', placeLabel(language, places, group.location));
    for (const line of group.lines) out.push(`- ${line.name} x${line.qty}`);
  }
  const total = estimateTotal(lines);
  if (total > 0) out.push('', `${estimateLabel}: RM ${Math.round(total)}`);
  return out.join('\n');
}

export function sectionLabel(location: Location | 'other', language: Language, places: Place[]): string {
  return placeLabel(language, places, location);
}
