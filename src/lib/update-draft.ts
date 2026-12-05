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
}

// In memory only: it lives until the app closes, which is long enough to undo an accidental drag-down.
const drafts = new Map<string, UpdateDraft>();

export const getDraft = (itemId: string) => drafts.get(itemId);
export const setDraft = (itemId: string, draft: UpdateDraft) => void drafts.set(itemId, draft);
export const clearDraft = (itemId: string) => void drafts.delete(itemId);
