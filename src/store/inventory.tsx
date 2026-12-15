import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { defaultSettings, FREE_ITEM_LIMIT, sampleItems } from '@/data/sample';
import { toISODate } from '@/lib/dates';
import { makeT, type TFunction } from '@/i18n';
import { type BackupData } from '@/lib/backup';
import { defaultGarden, plant as plantSeedFn, settle, water as waterFn } from '@/lib/garden';
import { askPermissionIfNeverAsked, syncNotifications } from '@/lib/notifications';
import { PURCHASE_KEEP_MONTHS, USAGE_KEEP_DAYS, type PurchaseEvent, type Category, type ExtraLine, type Garden, type Item, type Language, type Location, type Reminders, type Settings, type Unit, type UsageEvent, type UsageKind } from '@/types';

const STORAGE_KEY = 'stokmudah:v1';

interface Persisted {
  items: Item[];
  settings: Settings;
  extras: ExtraLine[];
  excluded: Record<string, boolean>;
  /** Every purchase with its date and price, for Insights. */
  purchases?: PurchaseEvent[];
  /** Quantities changed on the shopping list, by item id. Cleared when that item is restocked. */
  shopQty?: Record<string, number>;
  /** False until the first-run screens are finished. */
  onboarded: boolean;
  plan: 'free' | 'premium';
  /** Packs taken out of stock, newest last. Feeds the weekly-use chart. */
  usage: UsageEvent[];
  /** True once the "first two items" celebration has been shown. */
  celebrated: boolean;
  /** True once the person has seen the note that AI scan photos are sent off the phone to be read. */
  aiNoticeSeen?: boolean;
  /** The watering game. */
  garden: Garden;
  /** ISO time of the last backup the user made. */
  lastBackupAt?: string;
  /** Set when the user dismisses the Home backup reminder. It never comes back after that. */
  backupNudgeSnoozedAt?: string;
}

/** What the add-item form produces. Merged into an existing item when it matches. */
export interface NewPurchase {
  name: string;
  barcode?: string;
  category: Category;
  location: Location;
  /** Total in the item's unit (cartons are already multiplied out). */
  packs: number;
  unit?: Unit;
  perCarton?: number;
  level: number;
  expiry?: string;
  price?: number;
  photo?: string;
  photoFull?: string;
}

/** What addPurchase did, so the screen can confirm it and offer Undo. */
export interface PurchaseResult {
  name: string;
  /** True when the purchase was added to an item that already existed. */
  merged: boolean;
  /** Units on hand for the item after this purchase. */
  quantity: number;
  unit?: Unit;
  undo: () => void;
}

interface InventoryValue {
  ready: boolean;
  items: Item[];
  settings: Settings;
  extras: ExtraLine[];
  excluded: Record<string, boolean>;
  shopQty: Record<string, number>;
  purchases: PurchaseEvent[];
  usage: UsageEvent[];
  celebrated: boolean;
  markCelebrated: () => void;
  aiNoticeSeen: boolean;
  markAiNoticeSeen: () => void;
  garden: Garden;
  /** Plant a new seed (first time, or after the last plant died or finished). */
  plantSeed: () => void;
  /** Water the plant for today. */
  waterPlant: () => void;
  /** Mark the plant dead if it went too long without water. Safe to call any time. */
  settleGarden: () => void;
  setGardenReminder: (on: boolean) => void;
  language: Language;
  t: TFunction;
  addPurchase: (purchase: NewPurchase) => PurchaseResult;
  updateItem: (id: string, patch: Partial<Item>) => void;
  /**
   * Sets what a count found and keeps the batches in step with it. Fewer packs than the batches
   * add up to: the soonest-expiring batches shrink first. More: the extra becomes a new batch
   * with no expiry date. Returns how many undated packs were added (0 if none).
   */
  countItem: (id: string, quantity: number, level: number) => number;
  /** Adds a place and returns its id, or the id of an existing place with that name. */
  addPlace: (name: string) => string | null;
  renamePlace: (id: string, name: string) => void;
  /** Removes a place. Its items move to the store room. */
  removePlace: (id: string) => void;
  deleteItem: (id: string) => void;
  /** Take one pack out of stock, earliest expiry first. Logged as used or thrown away. */
  removePack: (id: string, kind?: UsageKind, count?: number, level?: number) => (() => void) | undefined;
  setLanguage: (language: Language) => void;
  setName: (name: string) => void;
  setPayday: (day: number) => void;
  setReminder: (key: keyof Reminders, value: boolean) => void;
  /** Saves the one default person the list is sent to (replaces any earlier one). */
  setRecipient: (name: string, phone: string) => void;
  removeRecipient: () => void;
  addExtra: (name: string, qty?: number) => void;
  /** Remove an item you added to the shopping list. Returns an undo function. */
  /** Changes the name of one of your own list items (a blank name is ignored). */
  renameExtra: (id: string, name: string) => void;
  removeExtra: (id: string) => (() => void) | undefined;
  toggleExcluded: (id: string) => void;
  /** Change how many of a shopping-list line to buy (1 to 99). Only for this trip. */
  setShopQty: (id: string, qty: number) => void;
  resetDemo: () => void;
  onboarded: boolean;
  plan: 'free' | 'premium';
  /** How many more new items the free plan allows (Infinity on Premium). */
  freeSlotsLeft: number;
  /** True when saving this purchase would create a new item beyond the free limit. */
  wouldExceedLimit: (purchase: { name: string; barcode?: string }) => boolean;
  setPlan: (plan: 'free' | 'premium') => void;
  completeOnboarding: (options: { language: Language; paydayDay: number; name: string }) => void;
  clearAll: () => void;
  lastBackupAt?: string;
  backupNudgeSnoozedAt?: string;
  dismissBackupNudge: () => void;
  /** The data that goes into a backup file. */
  getBackupData: () => BackupData;
  markBackedUp: () => void;
  /** Put a backup into the app. Replace swaps everything; merge only adds what is missing. Returns items added. */
  restoreBackup: (data: BackupData, mode: 'replace' | 'merge') => number;
}

const InventoryContext = createContext<InventoryValue | null>(null);

function makeId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

/** Appends a usage event and drops anything older than the history we keep. */
function logUsage(usage: UsageEvent[], itemId: string, qty: number, kind: UsageKind): UsageEvent[] {
  const cutoff = toISODate(new Date(Date.now() - USAGE_KEEP_DAYS * 86400000));
  return [...usage.filter((e) => e.date >= cutoff), { itemId, date: toISODate(new Date()), qty, kind }];
}

/** One default person only. Older saves could hold up to three: keep the first and remember how many were dropped. */
function oneRecipient(settings: Settings): Settings {
  const list = settings.recipients ?? [];
  if (list.length <= 1) return { ...settings, recipients: list };
  return { ...settings, recipients: [list[0]], trimmedRecipients: list.length - 1 };
}

function seed(): Persisted {
  return { items: sampleItems(), settings: defaultSettings, extras: [], excluded: {}, onboarded: false, plan: 'free', usage: [], celebrated: false, garden: defaultGarden };
}

export function InventoryProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<Persisted>(seed);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw && !cancelled) {
          const saved = JSON.parse(raw) as Persisted;
          setState({
            items: saved.items ?? [],
            settings: oneRecipient({ ...defaultSettings, ...saved.settings }),
            extras: saved.extras ?? [],
            excluded: saved.excluded ?? {},
            shopQty: saved.shopQty ?? {},
            purchases: saved.purchases ?? [],
            // People who already used the app before onboarding existed skip it.
            onboarded: saved.onboarded ?? true,
            plan: saved.plan ?? 'free',
            usage: saved.usage ?? [],
            // People who already have items never see the first-items celebration.
            celebrated: saved.celebrated ?? (saved.items?.length ?? 0) >= 1,
            garden: { ...defaultGarden, ...saved.garden },
            aiNoticeSeen: saved.aiNoticeSeen,
            lastBackupAt: saved.lastBackupAt,
            backupNudgeSnoozedAt: saved.backupNudgeSnoozedAt,
          });
        }
      } catch {
        // Storage can fail or hold bad data. Fall back to the demo data.
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [ready, state]);

  // Keep scheduled reminders in step with the stock and the switches.
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(async () => {
      const r = state.settings.reminders;
      // Once there is stock to remind about, ask the phone for permission (only if it was never asked).
      if (state.onboarded && state.items.length > 0 && (r.expiry || r.low || r.weekly || state.garden.reminder)) {
        await askPermissionIfNeverAsked();
      }
      syncNotifications(
        state.items,
        state.settings.reminders,
        makeT(state.settings.language),
        state.garden.status === 'growing' && state.garden.reminder,
      );
    }, 800);
    return () => clearTimeout(timer);
  }, [ready, state.onboarded, state.items, state.settings.reminders, state.settings.language, state.garden.status, state.garden.reminder]);

  // The latest state, readable inside callbacks without making them change every render.
  const stateRef = useRef(state);
  stateRef.current = state;

  const patch = useCallback((fn: (current: Persisted) => Persisted) => setState(fn), []);

  const addPurchase = useCallback(
    (purchase: NewPurchase): PurchaseResult => {
      const newId = makeId();
      const batchId = makeId();
      const wantedName = purchase.name.trim().toLowerCase();
      const existing = stateRef.current.items.find(
        (item) => (purchase.barcode && item.barcode === purchase.barcode) || item.name.trim().toLowerCase() === wantedName,
      );
      patch((current) => {
        const wanted = purchase.name.trim().toLowerCase();
        const match = current.items.find(
          (item) =>
            (purchase.barcode && item.barcode === purchase.barcode) ||
            item.name.trim().toLowerCase() === wanted,
        );
        const batch = {
          id: batchId,
          quantity: purchase.packs,
          expiry: purchase.expiry,
          price: purchase.price,
          updatedAt: toISODate(new Date()),
        };
        if (match) {
          const { [match.id]: _cleared, ...shopQty } = current.shopQty ?? {};
          return {
            ...current,
            shopQty,
            items: current.items.map((item) =>
              item.id === match.id
                ? {
                    ...item,
                    quantity: item.quantity + purchase.packs,
                    level: item.quantity > 0 ? item.level : purchase.level,
                    unit: item.unit ?? purchase.unit,
                    perCarton: purchase.perCarton ?? item.perCarton,
                    price: purchase.price ?? item.price,
                    photo: item.photo ?? purchase.photo,
                    photoFull: item.photo ? item.photoFull : purchase.photoFull,
                    batches: [...item.batches, batch],
                  }
                : item,
            ),
          };
        }
        const created: Item = {
          id: newId,
          name: purchase.name.trim(),
          barcode: purchase.barcode,
          category: purchase.category,
          location: purchase.location,
          quantity: purchase.packs,
          level: purchase.level,
          unit: purchase.unit,
          perCarton: purchase.perCarton,
          minStock: 0.3,
          usualQty: Math.max(1, purchase.packs),
          warnDays: purchase.category === 'fresh' ? 3 : 30,
          price: purchase.price,
          photo: purchase.photo,
          photoFull: purchase.photoFull,
          batches: [batch],
        };
        return { ...current, items: [created, ...current.items] };
      });
      // Keep a dated record of the purchase for Insights; the batch itself disappears once it is used up.
      const now = new Date();
      const keepFrom = toISODate(new Date(now.getFullYear(), now.getMonth() - (PURCHASE_KEEP_MONTHS - 1), 1));
      patch((current) => ({
        ...current,
        purchases: [
          ...(current.purchases ?? []).filter((p) => p.date >= keepFrom),
          {
            id: batchId,
            itemId: existing?.id ?? newId,
            date: toISODate(now),
            packs: purchase.packs,
            price: purchase.price,
            category: existing?.category ?? purchase.category,
          },
        ],
      }));
      return {
        name: existing?.name ?? purchase.name.trim(),
        merged: !!existing,
        quantity: (existing?.quantity ?? 0) + purchase.packs,
        unit: existing?.unit ?? purchase.unit,
        // Undo takes back exactly this purchase: the new item, or this batch of an existing one.
        undo: () =>
          patch((current0) => {
            const current = { ...current0, purchases: (current0.purchases ?? []).filter((p) => p.id !== batchId) };
            return existing
              ? {
                  ...current,
                  items: current.items.map((item) =>
                    item.id === existing.id && item.batches.some((b) => b.id === batchId)
                      ? { ...item, quantity: Math.max(0, item.quantity - purchase.packs), batches: item.batches.filter((b) => b.id !== batchId) }
                      : item,
                  ),
                }
              : { ...current, items: current.items.filter((item) => item.id !== newId) };
          }),
      };
    },
    [patch],
  );

  const updateItem = useCallback(
    (id: string, changes: Partial<Item>) =>
      patch((current) => ({
        ...current,
        items: current.items.map((item) => (item.id === id ? { ...item, ...changes } : item)),
      })),
    [patch],
  );

  const countItem = useCallback(
    (id: string, quantity: number, level: number): number => {
      const before = stateRef.current.items.find((item) => item.id === id);
      if (!before) return 0;
      const target = Math.max(0, quantity);
      const inBatches = before.batches.reduce((sum, b) => sum + b.quantity, 0);
      const added = Math.max(0, target - inBatches);
      const used = Math.max(0, inBatches - target);
      patch((current) => ({
        ...current,
        usage: used > 0 ? logUsage(current.usage, id, used, 'used') : current.usage,
        items: current.items.map((item) => {
          if (item.id !== id) return item;
          const today = toISODate(new Date());
          const have = item.batches.reduce((sum, b) => sum + b.quantity, 0);
          let batches = item.batches;
          if (target < have) {
            let remove = have - target;
            const order = [...item.batches].sort((a, b) => (a.expiry ?? '9999-12-31').localeCompare(b.expiry ?? '9999-12-31'));
            const cut = new Map<string, number>();
            for (const b of order) {
              if (remove <= 0) break;
              const take = Math.min(b.quantity, remove);
              cut.set(b.id, take);
              remove -= take;
            }
            batches = item.batches
              .map((b) => (cut.has(b.id) ? { ...b, quantity: b.quantity - (cut.get(b.id) ?? 0), updatedAt: today } : b))
              .filter((b) => b.quantity > 0);
          } else if (target > have) {
            batches = [...item.batches, { id: makeId(), quantity: target - have, updatedAt: today }];
          }
          return { ...item, quantity: target, level, batches };
        }),
      }));
      return added;
    },
    [patch],
  );

  const addPlace = useCallback(
    (name: string): string | null => {
      const clean = name.trim().slice(0, 30);
      if (!clean) return null;
      const existing = state.settings.places.find((p) => p.name.toLowerCase() === clean.toLowerCase());
      if (existing) return existing.id;
      const id = `p_${makeId()}`;
      patch((c) => ({ ...c, settings: { ...c.settings, places: [...c.settings.places, { id, name: clean }] } }));
      return id;
    },
    [patch, state.settings.places],
  );

  const renamePlace = useCallback(
    (id: string, name: string) => {
      const clean = name.trim().slice(0, 30);
      if (!clean) return;
      patch((c) => ({
        ...c,
        settings: { ...c.settings, places: c.settings.places.map((p) => (p.id === id ? { ...p, name: clean } : p)) },
      }));
    },
    [patch],
  );

  const removePlace = useCallback(
    (id: string) =>
      patch((c) => ({
        ...c,
        settings: { ...c.settings, places: c.settings.places.filter((p) => p.id !== id) },
        items: c.items.map((item) => (item.location === id ? { ...item, location: 'storeroom' } : item)),
      })),
    [patch],
  );

  const deleteItem = useCallback(
    (id: string) =>
      patch((current) => ({
        ...current,
        items: current.items.filter((item) => item.id !== id),
        usage: current.usage.filter((e) => e.itemId !== id),
      })),
    [patch],
  );

  const removePack = useCallback(
    (id: string, kind: UsageKind = 'used', count = 1, level?: number): (() => void) | undefined => {
      const before = stateRef.current.items.find((item) => item.id === id);
      if (!before || before.quantity <= 0) return undefined;
      // Never take more packs than there are.
      const take = Math.max(1, Math.min(count, before.quantity));
      patch((current) => ({
        ...current,
        usage: current.items.some((i) => i.id === id && i.quantity > 0)
          ? logUsage(current.usage, id, take, kind)
          : current.usage,
        items: current.items.map((item) => {
          if (item.id !== id || item.quantity <= 0) return item;
          // Soonest-expiring batches go first.
          const order = [...item.batches]
            .filter((b) => b.quantity > 0)
            .sort((a, b) => (a.expiry ?? '9999-12-31').localeCompare(b.expiry ?? '9999-12-31'));
          const cut = new Map<string, number>();
          let remove = take;
          for (const b of order) {
            if (remove <= 0) break;
            const n = Math.min(b.quantity, remove);
            cut.set(b.id, n);
            remove -= n;
          }
          const batches = item.batches
            .map((b) => (cut.has(b.id) ? { ...b, quantity: b.quantity - (cut.get(b.id) ?? 0), updatedAt: toISODate(new Date()) } : b))
            .filter((b) => b.quantity > 0);
          const quantity = item.quantity - take;
          // The next sealed pack becomes the open one (full), unless the caller says how full it is.
          return { ...item, quantity, level: quantity > 0 ? (level ?? 1) : item.level, batches };
        }),
      }));
      // Undo puts back exactly what this tap took: the item's count, open-pack level and batches,
      // and removes the usage event it logged.
      return () =>
        patch((current) => {
          const at = current.usage.map((e) => e.itemId === id && e.kind === kind && e.qty === take).lastIndexOf(true);
          return {
            ...current,
            usage: at >= 0 ? current.usage.filter((_, i) => i !== at) : current.usage,
            items: current.items.map((item) =>
              item.id === id ? { ...item, quantity: before.quantity, level: before.level, batches: before.batches } : item,
            ),
          };
        });
    },
    [patch],
  );

  const today = () => toISODate(new Date());
  const plantSeed = useCallback(() => patch((c) => ({ ...c, garden: plantSeedFn(c.garden, today()) })), [patch]);
  const waterPlant = useCallback(() => patch((c) => ({ ...c, garden: waterFn(c.garden, today()) })), [patch]);
  const settleGarden = useCallback(
    () =>
      patch((c) => {
        const next = settle(c.garden, today());
        return next === c.garden ? c : { ...c, garden: next };
      }),
    [patch],
  );
  const setGardenReminder = useCallback(
    (on: boolean) => patch((c) => ({ ...c, garden: { ...c.garden, reminder: on } })),
    [patch],
  );

  // A plant that went too long without water dies, even if the app was closed the whole time.
  useEffect(() => {
    if (!ready) return;
    settleGarden();
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') settleGarden();
    });
    return () => sub.remove();
  }, [ready, settleGarden]);

  const markCelebrated = useCallback(() => patch((c) => ({ ...c, celebrated: true })), [patch]);
  const markAiNoticeSeen = useCallback(() => patch((c) => ({ ...c, aiNoticeSeen: true })), [patch]);

  const setName = useCallback(
    (name: string) => patch((c) => ({ ...c, settings: { ...c.settings, name: name.trim().slice(0, 30) } })),
    [patch],
  );

  const setLanguage = useCallback(
    (language: Language) => patch((c) => ({ ...c, settings: { ...c.settings, language } })),
    [patch],
  );

  const setPayday = useCallback(
    (day: number) =>
      patch((c) => ({ ...c, settings: { ...c.settings, paydayDay: Math.min(31, Math.max(1, day)) } })),
    [patch],
  );

  const setReminder = useCallback(
    (key: keyof Reminders, value: boolean) =>
      patch((c) => ({
        ...c,
        settings: { ...c.settings, reminders: { ...c.settings.reminders, [key]: value } },
      })),
    [patch],
  );

  const setRecipient = useCallback(
    (name: string, phone: string) =>
      patch((c) => ({
        ...c,
        settings: {
          ...c.settings,
          recipients: [{ id: makeId(), name: name.trim(), phone: phone.trim() }],
          trimmedRecipients: undefined,
        },
      })),
    [patch],
  );

  const removeRecipient = useCallback(
    () =>
      patch((c) => ({
        ...c,
        settings: { ...c.settings, recipients: [], trimmedRecipients: undefined },
      })),
    [patch],
  );

  const addExtra = useCallback(
    (name: string, qty = 1) =>
      patch((c) => ({ ...c, extras: [...c.extras, { id: makeId(), name: name.trim(), qty }] })),
    [patch],
  );

  const renameExtra = useCallback(
    (id: string, name: string) => {
      const next = name.trim();
      if (!next) return;
      patch((c) => ({ ...c, extras: c.extras.map((e) => (e.id === id ? { ...e, name: next } : e)) }));
    },
    [patch],
  );

  const removeExtra = useCallback(
    (id: string): (() => void) | undefined => {
      const list = stateRef.current.extras;
      const index = list.findIndex((e) => e.id === id);
      if (index < 0) return undefined;
      const removed = list[index];
      patch((c) => ({ ...c, extras: c.extras.filter((e) => e.id !== id) }));
      // Undo puts it back in the same place.
      return () =>
        patch((c) => {
          if (c.extras.some((e) => e.id === id)) return c;
          const next = [...c.extras];
          next.splice(Math.min(index, next.length), 0, removed);
          return { ...c, extras: next };
        });
    },
    [patch],
  );

  const toggleExcluded = useCallback(
    (id: string) =>
      patch((c) => ({ ...c, excluded: { ...c.excluded, [id]: !c.excluded[id] } })),
    [patch],
  );

  const setShopQty = useCallback(
    (id: string, qty: number) =>
      patch((c) => {
        const next = Math.min(99, Math.max(1, Math.round(qty)));
        if (c.extras.some((e) => e.id === id)) return { ...c, extras: c.extras.map((e) => (e.id === id ? { ...e, qty: next } : e)) };
        return { ...c, shopQty: { ...(c.shopQty ?? {}), [id]: next } };
      }),
    [patch],
  );

  const resetDemo = useCallback(
    () => patch((c) => ({ ...c, items: sampleItems(), extras: [], excluded: {}, shopQty: {}, purchases: [], usage: [], celebrated: true })),
    [patch],
  );

  const clearAll = useCallback(
    () => patch((c) => ({ ...c, items: [], extras: [], excluded: {}, shopQty: {}, purchases: [], usage: [], celebrated: false, garden: defaultGarden })),
    [patch],
  );

  const getBackupData = useCallback((): BackupData => {
    const c = stateRef.current;
    return { items: c.items, settings: c.settings, extras: c.extras, excluded: c.excluded, usage: c.usage, purchases: c.purchases ?? [], garden: c.garden };
  }, []);

  const markBackedUp = useCallback(() => patch((c) => ({ ...c, lastBackupAt: new Date().toISOString() })), [patch]);

  const dismissBackupNudge = useCallback(
    () => patch((c) => ({ ...c, backupNudgeSnoozedAt: new Date().toISOString() })),
    [patch],
  );

  const restoreBackup = useCallback(
    (data: BackupData, mode: 'replace' | 'merge'): number => {
      const current = stateRef.current;
      if (mode === 'replace') {
        patch((c) => ({
          ...c,
          items: data.items,
          settings: oneRecipient({ ...defaultSettings, ...data.settings }),
          extras: data.extras,
          excluded: data.excluded,
          usage: data.usage,
          purchases: data.purchases ?? [],
          garden: data.garden ? { ...defaultGarden, ...data.garden } : c.garden,
          onboarded: true,
          celebrated: true,
        }));
        return data.items.length;
      }
      const have = new Set(current.items.map((i) => i.name.trim().toLowerCase()));
      const haveCodes = new Set(current.items.map((i) => i.barcode).filter(Boolean));
      const haveIds = new Set(current.items.map((i) => i.id));
      const added = data.items.filter(
        (i) => !haveIds.has(i.id) && !have.has(i.name.trim().toLowerCase()) && !(i.barcode && haveCodes.has(i.barcode)),
      );
      const addedIds = new Set(added.map((i) => i.id));
      patch((c) => {
        const places = [...c.settings.places];
        for (const place of data.settings.places ?? []) if (!places.some((p) => p.id === place.id)) places.push(place);
        // Only one default person: keep ours, or take the first one from the backup if we have none.
        const recipients = c.settings.recipients.length > 0 ? c.settings.recipients : (data.settings.recipients ?? []).slice(0, 1);
        const extras = [...c.extras];
        for (const e of data.extras) if (!extras.some((x) => x.name.trim().toLowerCase() === e.name.trim().toLowerCase())) extras.push(e);
        return {
          ...c,
          items: [...c.items, ...added],
          settings: { ...c.settings, places, recipients, name: c.settings.name || data.settings.name || '' },
          extras,
          excluded: { ...data.excluded, ...c.excluded },
          usage: [...c.usage, ...data.usage.filter((e) => addedIds.has(e.itemId))],
          purchases: [...(c.purchases ?? []), ...(data.purchases ?? []).filter((p) => addedIds.has(p.itemId))],
          onboarded: true,
        };
      });
      return added.length;
    },
    [patch],
  );

  const setPlan = useCallback((plan: 'free' | 'premium') => patch((c) => ({ ...c, plan })), [patch]);

  const completeOnboarding = useCallback(
    (options: { language: Language; paydayDay: number; name: string }) =>
      patch((c) => ({
        ...c,
        onboarded: true,
        items: [],
        extras: [],
        excluded: {},
        shopQty: {},
        purchases: [],
        usage: [],
        celebrated: false,
        settings: {
          ...c.settings,
          language: options.language,
          paydayDay: options.paydayDay,
          name: options.name.trim().slice(0, 30),
          recipients: [],
        },
      })),
    [patch],
  );

  const freeSlotsLeft = state.plan === 'premium' ? Infinity : Math.max(0, FREE_ITEM_LIMIT - state.items.length);
  const wouldExceedLimit = useCallback(
    (purchase: { name: string; barcode?: string }) => {
      if (state.plan === 'premium' || state.items.length < FREE_ITEM_LIMIT) return false;
      const wanted = purchase.name.trim().toLowerCase();
      const known = state.items.some(
        (item) => (purchase.barcode && item.barcode === purchase.barcode) || item.name.trim().toLowerCase() === wanted,
      );
      return !known;
    },
    [state.plan, state.items],
  );

  const language = state.settings.language;
  const t = useMemo(() => makeT(language), [language]);

  const value = useMemo<InventoryValue>(
    () => ({
      ready,
      items: state.items,
      settings: state.settings,
      extras: state.extras,
      excluded: state.excluded,
      shopQty: state.shopQty ?? {},
      purchases: state.purchases ?? [],
      setShopQty,
      usage: state.usage,
      celebrated: state.celebrated,
      markCelebrated,
      aiNoticeSeen: state.aiNoticeSeen ?? false,
      markAiNoticeSeen,
      garden: state.garden,
      plantSeed,
      waterPlant,
      settleGarden,
      setGardenReminder,
      language,
      t,
      addPurchase,
      updateItem,
      countItem,
      addPlace,
      renamePlace,
      removePlace,
      deleteItem,
      removePack,
      setLanguage,
      setName,
      setPayday,
      setReminder,
      setRecipient,
      removeRecipient,
      addExtra,
      renameExtra,
      removeExtra,
      toggleExcluded,
      resetDemo,
      clearAll,
      lastBackupAt: state.lastBackupAt,
      backupNudgeSnoozedAt: state.backupNudgeSnoozedAt,
      dismissBackupNudge,
      getBackupData,
      markBackedUp,
      restoreBackup,
      onboarded: state.onboarded,
      plan: state.plan,
      freeSlotsLeft,
      wouldExceedLimit,
      setPlan,
      completeOnboarding,
    }),
    [
      ready, state, language, markCelebrated, markAiNoticeSeen, t, addPurchase, updateItem, countItem, addPlace, renamePlace, removePlace, deleteItem, removePack, setLanguage, setName,
      setPayday, setReminder, setRecipient, removeRecipient, addExtra, renameExtra, removeExtra,
      toggleExcluded, setShopQty, resetDemo, clearAll, state.garden, plantSeed, waterPlant, settleGarden, setGardenReminder, state.lastBackupAt, state.backupNudgeSnoozedAt, dismissBackupNudge, getBackupData, markBackedUp, restoreBackup, freeSlotsLeft, wouldExceedLimit, setPlan, completeOnboarding,
    ],
  );

  return <InventoryContext.Provider value={value}>{children}</InventoryContext.Provider>;
}

export function useInventory(): InventoryValue {
  const value = useContext(InventoryContext);
  if (!value) throw new Error('useInventory must be used inside InventoryProvider');
  return value;
}
