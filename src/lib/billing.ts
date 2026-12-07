import { Platform } from 'react-native';
import Purchases, {
  type CustomerInfo,
  type PurchasesPackage,
} from 'react-native-purchases';

import { ensureSession, supabase } from '@/lib/supabase';

/** The entitlement name you create in RevenueCat. Both plans unlock it. */
export const ENTITLEMENT = 'premium';

const KEY = Platform.select({
  ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY,
  android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY,
  default: undefined,
});

export type PlanOffer = {
  pkg: PurchasesPackage;
  /** Price as the store shows it, in the user's currency (for example "RM 5.90"). */
  price: string;
  /** Yearly only: the per-month price, when the store can work it out. */
  perMonth: string | null;
};
export type Offers = { monthly?: PlanOffer; yearly?: PlanOffer };

let ready: Promise<boolean> | null = null;

/** True when a RevenueCat key is set for this platform. Without one, the paywall stays a preview. */
export const billingAvailable = !!KEY;

/** Starts RevenueCat once, tied to this install's Supabase user so the server can match the purchase. */
export function initBilling(): Promise<boolean> {
  if (!KEY) return Promise.resolve(false);
  if (!ready) {
    ready = (async () => {
      try {
        await ensureSession();
        const { data } = await supabase.auth.getSession();
        Purchases.configure({ apiKey: KEY, appUserID: data.session?.user.id });
        return true;
      } catch {
        ready = null;
        return false;
      }
    })();
  }
  return ready;
}

export const isPremium = (info: CustomerInfo) => !!info.entitlements.active[ENTITLEMENT];

/** Current plans and prices from the store. Null when offline or not set up yet. */
export async function loadOffers(): Promise<Offers | null> {
  if (!(await initBilling())) return null;
  try {
    const current = (await Purchases.getOfferings()).current;
    if (!current) return null;
    const make = (pkg: PurchasesPackage | null): PlanOffer | undefined =>
      pkg ? { pkg, price: pkg.product.priceString, perMonth: pkg.product.pricePerMonthString } : undefined;
    return { monthly: make(current.monthly), yearly: make(current.annual) };
  } catch {
    return null;
  }
}

export type BuyResult = 'premium' | 'cancelled' | 'pending' | 'error';

export async function buy(pkg: PurchasesPackage): Promise<BuyResult> {
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    return isPremium(customerInfo) ? 'premium' : 'pending';
  } catch (e) {
    const err = e as { userCancelled?: boolean };
    return err.userCancelled ? 'cancelled' : 'error';
  }
}

/** Returns true when the store account has an active Premium subscription. Null on failure. */
export async function restore(): Promise<boolean | null> {
  if (!(await initBilling())) return null;
  try {
    return isPremium(await Purchases.restorePurchases());
  } catch {
    return null;
  }
}

/**
 * Calls back with the true plan whenever the store reports it (on start, after a purchase, on renewal or lapse).
 * Returns a function that stops listening.
 */
export function watchPlan(onPlan: (plan: 'free' | 'premium') => void): () => void {
  let stopped = false;
  const listener = (info: CustomerInfo) => onPlan(isPremium(info) ? 'premium' : 'free');
  (async () => {
    if (!(await initBilling()) || stopped) return;
    try {
      listener(await Purchases.getCustomerInfo());
      Purchases.addCustomerInfoUpdateListener(listener);
    } catch {
      // Offline: keep whatever plan was saved last time.
    }
  })();
  return () => {
    stopped = true;
    try {
      Purchases.removeCustomerInfoUpdateListener(listener);
    } catch {
      // Not configured: nothing to remove.
    }
  };
}
