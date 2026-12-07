export type Language = 'en' | 'ms';

export type Category = 'fresh' | 'pantry' | 'household' | 'toiletries';
/** A built-in place ('kitchen', 'bathroom', 'storeroom') or the id of a place the user added. */
export type Location = string;

/** A place the user added, such as "Mom's house". */
export interface Place {
  id: string;
  name: string;
}

/** One purchase of an item. Each batch has its own expiry date. */
export interface Batch {
  id: string;
  /** Number of packs in this batch. */
  quantity: number;
  /** ISO date (YYYY-MM-DD). Undefined for items that do not expire. */
  expiry?: string;
  price?: number;
  store?: string;
  /** ISO date (YYYY-MM-DD) this batch was added or last changed. Older batches have none. */
  updatedAt?: string;
}

/** What an item is counted in. */
export type Unit = 'pack' | 'piece' | 'kg' | 'litre' | 'bottle' | 'bird';

export interface Item {
  id: string;
  name: string;
  brand?: string;
  barcode?: string;
  category: Category;
  location: Location;
  /** What one "pack" is counted in. Defaults to pack. */
  unit?: Unit;
  /** Units inside one carton or box when the item is bought that way. */
  perCarton?: number;
  /** Total sealed and open packs on hand. */
  quantity: number;
  /** How full the open pack is: 0.1, 0.25, 0.5, 0.75 or 1. */
  level: number;
  /** Alert when the units left drop to this value. */
  minStock: number;
  /** Packs usually bought in one shop. */
  usualQty: number;
  /** Days before expiry to start warning. */
  warnDays: number;
  batches: Batch[];
  /** Last price paid per pack, in RM. */
  price?: number;
  store?: string;
  /** Small JPEG data URI taken when the item was scanned. */
  photo?: string;
  /** File uri of a larger copy, shown when the picture is enlarged. */
  photoFull?: string;
}

export interface Recipient {
  id: string;
  name: string;
  /** WhatsApp number as typed by the user. */
  phone: string;
}

export interface Reminders {
  expiry: boolean;
  low: boolean;
  weekly: boolean;
}

export interface Settings {
  language: Language;
  /** What to call the user on Home. Empty until they tell us. */
  name: string;
  /** Day of the month salary arrives (1 to 31). */
  paydayDay: number;
  /** At most one: the default person the Shopping list is sent to. */
  recipients: Recipient[];
  /** How many extra saved numbers were dropped when we moved to one default person. Shown once in Settings. */
  trimmedRecipients?: number;
  /** Extra places the user added. */
  places: Place[];
  reminders: Reminders;
}

export interface ExtraLine {
  id: string;
  name: string;
  qty: number;
}

export type Status = 'expired' | 'expiring' | 'low' | 'finished' | 'fine';

export type UsageKind = 'used' | 'thrown';

/** One or more packs taken out of stock on a given day. */
export interface UsageEvent {
  itemId: string;
  /** Local date, YYYY-MM-DD. */
  date: string;
  qty: number;
  kind: UsageKind;
}

/** How many days of usage history are kept. */
/** One purchase, kept for Insights after its batch is used up and removed. */
export interface PurchaseEvent {
  /** The batch id it created, so Undo can take it back. */
  id: string;
  itemId: string;
  /** Local date, YYYY-MM-DD. */
  date: string;
  /** Packs bought, in the item's unit. */
  packs: number;
  /** Price per pack in RM. Missing when no price was entered. */
  price?: number;
  category: Category;
}

/** How many months of purchases are kept. */
export const PURCHASE_KEEP_MONTHS = 13;

export const USAGE_KEEP_DAYS = 120;

/** Days of watering it takes a seed to become a full tree. */
export const GARDEN_DAYS = 30;
/** A plant survives this many unwatered days in a row. The next one kills it. */
export const GARDEN_MAX_MISSED = 2;

export interface Garden {
  /** none: no seed yet. growing: a plant is alive. dead: it was not watered for too long. done: fully grown. */
  status: 'none' | 'growing' | 'dead' | 'done';
  /** Local date (YYYY-MM-DD) the current seed was planted. */
  plantedOn: string;
  /** Local date the plant was last watered, or null if it has not been watered yet. */
  lastWatered: string | null;
  /** Days this plant has been watered (0 to 30). */
  daysWatered: number;
  /** Days in a row watered right now. */
  streak: number;
  /** Longest run of days in a row across all plants. */
  bestStreak: number;
  /** Plants that reached day 30. */
  trees: number;
  /** Daily reminder to water. */
  reminder: boolean;
}
