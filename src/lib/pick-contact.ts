import * as Contacts from 'expo-contacts/legacy';
import { Alert, Platform } from 'react-native';

export type PickedContact = { name: string; phone: string };
export type PickResult =
  | { ok: true; contact: PickedContact }
  | { ok: false; reason: 'cancelled' | 'denied' | 'no-number' | 'failed' };

interface Labels {
  title: string;
  cancel: string;
}

/** Lets the user choose one number when a contact has several. Resolves null if they cancel. */
function chooseNumber(numbers: { number: string; label: string }[], labels: Labels): Promise<string | null> {
  return new Promise((resolve) => {
    // Android alerts hold three buttons, so offer the first two numbers plus Cancel when there are more.
    const options = numbers.slice(0, 2);
    Alert.alert(labels.title, undefined, [
      ...options.map((n) => ({ text: n.label ? `${n.number} (${n.label})` : n.number, onPress: () => resolve(n.number) })),
      { text: labels.cancel, style: 'cancel' as const, onPress: () => resolve(null) },
    ], { cancelable: true, onDismiss: () => resolve(null) });
  });
}

/** Opens the phone's own contact picker and returns the chosen person's name and WhatsApp-style number. */
export async function pickContact(labels: Labels): Promise<PickResult> {
  try {
    // Android needs read access to the one contact that was picked. iPhone's picker needs no permission.
    if (Platform.OS === 'android') {
      const current = await Contacts.getPermissionsAsync();
      const asked = current.granted ? current : await Contacts.requestPermissionsAsync();
      if (!asked.granted) return { ok: false, reason: 'denied' };
    }
    const contact = await Contacts.presentContactPickerAsync();
    if (!contact) return { ok: false, reason: 'cancelled' };

    const seen = new Set<string>();
    const numbers = (contact.phoneNumbers ?? [])
      .map((p) => ({ number: (p.number ?? p.digits ?? '').trim(), label: p.label ?? '' }))
      .filter((p) => {
        const key = p.number.replace(/\D/g, '');
        if (key.length < 7 || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    if (numbers.length === 0) return { ok: false, reason: 'no-number' };

    let phone = numbers[0].number;
    if (numbers.length > 1) {
      const mobiles = numbers.filter((n) => n.label.toLowerCase() === 'mobile');
      if (mobiles.length === 1) phone = mobiles[0].number;
      else {
        const chosen = await chooseNumber(numbers, labels);
        if (!chosen) return { ok: false, reason: 'cancelled' };
        phone = chosen;
      }
    }
    return { ok: true, contact: { name: (contact.name ?? '').trim(), phone } };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}
