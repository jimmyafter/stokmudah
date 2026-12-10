import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import type { TFunction } from '@/i18n';
import { addDays } from '@/lib/dates';
import { daysToExpiry, statusOf } from '@/lib/stock';
import type { Item, Reminders } from '@/types';

/** Where tapping a reminder goes. Each scheduled reminder carries one of these in its data. */
type Destination = 'stock' | 'stock-low' | 'stock-expiring' | 'garden';

function open(to: Destination): { open: Destination } {
  return { open: to };
}

/** Opens the screen a tapped reminder is about. Anything unrecognised just leaves the app on Home. */
function go(to: unknown): void {
  try {
    const n = String(Date.now());
    if (to === 'stock-low') router.navigate({ pathname: '/stock', params: { status: 'low', n } });
    else if (to === 'stock-expiring') router.navigate({ pathname: '/stock', params: { status: 'expiring', n } });
    else if (to === 'stock') router.navigate({ pathname: '/stock', params: { status: 'all', n } });
    else if (to === 'garden') router.push('/garden');
  } catch {
    // Navigation not ready: the app simply stays where it opened.
  }
}

/**
 * Call once, from a screen that exists only after onboarding. Handles a tap on a reminder while the app is
 * open, in the background, or closed (the tap that launched it is delivered here too).
 */
export function useOpenFromReminder(enabled: boolean): void {
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!enabled || !response) return;
    if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const to = response.notification.request.content.data?.open;
    // Forget the tap, so a later normal launch or re-render does not jump again.
    Notifications.clearLastNotificationResponse();
    go(to);
  }, [enabled, response]);
}

const CHANNEL = 'reminders';
const DAYS_AHEAD = 14;
const MAX_NAMES = 3;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Reminders',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

/**
 * Reminders are on by default, so the phone's permission prompt has to appear without the person
 * visiting Settings. This asks once, only while the phone has never been asked, so a "no" is never nagged.
 */
export async function askPermissionIfNeverAsked(): Promise<void> {
  try {
    await ensureChannel();
    const current = await Notifications.getPermissionsAsync();
    if (current.granted || current.status !== 'undetermined') return;
    await Notifications.requestPermissionsAsync();
  } catch {
    // Not available here (for example some simulators). Reminders just stay off.
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    await ensureChannel();
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted;
  } catch {
    return false;
  }
}

function list(names: string[]): string {
  const shown = names.slice(0, MAX_NAMES).join(', ');
  return names.length > MAX_NAMES ? `${shown} +${names.length - MAX_NAMES}` : shown;
}

function at(day: Date, hour: number): Date {
  const d = new Date(day);
  d.setHours(hour, 0, 0, 0);
  return d;
}

/**
 * Rebuild every scheduled reminder from the current stock. Called whenever stock or the
 * reminder switches change, so the messages always match what is on the shelf.
 * - Near expiry: one message on each of the next 14 mornings that has something to use first.
 * - Running low: one evening message, repeating daily, listing what is low right now.
 * - Weekly count: Sunday morning.
 * - Garden: a daily nudge at 8:00 to water the plant, only while a plant is growing.
 */
export async function syncNotifications(
  items: Item[],
  reminders: Reminders,
  t: TFunction,
  gardenReminder = false,
): Promise<void> {
  try {
    const anyOn = reminders.expiry || reminders.low || reminders.weekly || gardenReminder;
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!anyOn) return;
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return;

    await ensureChannel();
    const channelId = Platform.OS === 'android' ? CHANNEL : undefined;
    const now = new Date();

    if (reminders.expiry) {
      for (let i = 0; i < DAYS_AHEAD; i += 1) {
        const day = addDays(now, i);
        const when = at(day, 9);
        if (when.getTime() <= now.getTime()) continue;
        const due = items.filter((item) => {
          const days = daysToExpiry(item, day);
          return days !== null && days >= 0 && days <= Math.min(item.warnDays, 3);
        });
        if (!due.length) continue;
        await Notifications.scheduleNotificationAsync({
          content: {
            title: t('notify.expiryTitle'),
            body: t('notify.expiryBody', { names: list(due.map((d) => d.name)) }),
            data: open('stock-expiring'),
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId },
        });
      }
    }

    if (reminders.low) {
      const low = items.filter((item) => ['low', 'finished'].includes(statusOf(item, now)));
      if (low.length) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: t('notify.lowTitle'),
            body: t('notify.lowBody', { names: list(low.map((l) => l.name)) }),
            data: open('stock-low'),
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 18, minute: 0, channelId },
        });
      }
    }

    if (gardenReminder) {
      await Notifications.scheduleNotificationAsync({
        content: { title: t('notify.gardenTitle'), body: t('notify.gardenBody'), data: open('garden') },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 8, minute: 0, channelId },
      });
    }

    if (reminders.weekly) {
      await Notifications.scheduleNotificationAsync({
        content: { title: t('notify.weeklyTitle'), body: t('notify.weeklyBody'), data: open('stock') },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday: 1, // Sunday
          hour: 10,
          minute: 0,
          channelId,
        },
      });
    }
  } catch {
    // Reminders are a convenience. Never let them break the app.
  }
}
