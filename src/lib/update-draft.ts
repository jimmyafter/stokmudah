import type { ExpiryChoice } from '@/components/add-item-form';

/** What was typed in the Update panel, kept so an accidental close does not lose it. */
export interface UpdateDraft {
  /** Packs the item had when the draft was made; if that changed, the draft is stale and ignored. */
  itemQuantity: number;
  qty: number;
  pickedLevel: number | null;
  expiry: ExpiryChoice | 'manual';
  dateText: string;
  price: string;
  /** When it was last edited (ms). */
  savedAt: number;
}

// In memory only, and for 10 minutes: long enough to undo an accidental drag-down.
const drafts = new Map<string, UpdateDraft>();

/** A draft is only kept for a short while, so an old, forgotten change does not come back later. */
const KEEP_MS = 10 * 60 * 1000;

export function getDraft(itemId: string): UpdateDraft | undefined {
  const draft = drafts.get(itemId);
  if (draft && Date.now() - draft.savedAt > KEEP_MS) {
    drafts.delete(itemId);
    return undefined;
  }
  return draft;
}
export const setDraft = (itemId: string, draft: Omit<UpdateDraft, 'savedAt'>) =>
  void drafts.set(itemId, { ...draft, savedAt: Date.now() });
export const clearDraft = (itemId: string) => void drafts.delete(itemId);
