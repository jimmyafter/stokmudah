import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Alert, Linking, Platform } from 'react-native';

import type { TFunction } from '@/i18n';

export const SUPPORT_EMAIL = 'support@stokmudah.com';
export const SUPPORT_PHONE = '+60 11-3375 4814';
const SUPPORT_WHATSAPP = '601133754814';

type Translate = TFunction;

/** "1.0.0" or "1.0.0 (build 12)" when the build number is known. */
export function versionLabel(): string {
  const version = Constants.expoConfig?.version ?? '1.0.0';
  const build =
    Platform.OS === 'ios' ? Constants.expoConfig?.ios?.buildNumber : Constants.expoConfig?.android?.versionCode;
  return build ? `${version} (build ${build})` : version;
}

/** Facts that help us fix a problem. Never includes anything from the user's stock. */
function deviceFacts(plan: string, language: string): string {
  const phone = [Device.manufacturer, Device.modelName].filter(Boolean).join(' ') || Platform.OS;
  return [
    `App: StokMudah ${versionLabel()}`,
    `Phone: ${phone}`,
    `System: ${Device.osName ?? Platform.OS} ${Device.osVersion ?? Platform.Version}`,
    `Plan: ${plan}`,
    `Language: ${language}`,
  ].join('\n');
}

export async function writeToSupport(kind: 'report' | 'suggest', t: Translate, plan: string, language: string) {
  const subject = t(kind === 'report' ? 'about.reportSubject' : 'about.suggestSubject');
  const body = `${t(kind === 'report' ? 'about.reportBody' : 'about.suggestBody')}\n---\n${deviceFacts(plan, language)}\n`;
  const url = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert(t('about.noMail', { email: SUPPORT_EMAIL }));
  }
}

export async function chatOnWhatsApp(t: Translate) {
  const url = `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(t('about.waHello'))}`;
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert(t('about.noWhatsApp', { phone: SUPPORT_PHONE }));
  }
}
