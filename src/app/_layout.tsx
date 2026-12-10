import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, type ReactNode } from 'react';
import { Platform, useColorScheme } from 'react-native';

import { ToastProvider } from '@/components/toast';
import { watchPlan } from '@/lib/billing';
import { useOpenFromReminder } from '@/lib/notifications';
import { Colors } from '@/constants/theme';
import { InventoryProvider, useInventory } from '@/store/inventory';

SplashScreen.preventAutoHideAsync();

/**
 * The item and Update stock screens are sheets. Android uses the native form sheet (half height, then full).
 * On iPhone the native form sheet drew nothing inside (tested on iOS 27 in Expo Go), so iPhone uses the
 * standard pop-up screen instead: same rounded top, swipe down to close.
 */
const SHEET_PRESENTATION = Platform.OS === 'ios' ? ('modal' as const) : ('formSheet' as const);

function Gate({ children }: { children: ReactNode }) {
  const { ready, setPlan } = useInventory();
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const show = ready && (fontsLoaded || !!fontError);

  useEffect(() => {
    if (show) SplashScreen.hideAsync();
  }, [show]);

  // The store is the source of truth for Premium: renewals, cancellations and restores all arrive here.
  useEffect(() => {
    if (!ready) return;
    return watchPlan(setPlan);
  }, [ready, setPlan]);

  return show ? <>{children}</> : null;
}

function Routes({ palette }: { palette: (typeof Colors)['light'] | (typeof Colors)['dark'] }) {
  const { onboarded } = useInventory();
  // Tapping a reminder opens the screen it is about (Stock with a filter, or the garden).
  useOpenFromReminder(onboarded);
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.bg } }}>
      <Stack.Protected guard={!onboarded}>
        <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={onboarded}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="camera" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="tour" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="celebrate" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
        <Stack.Screen name="count" options={{ presentation: 'modal' }} />
        <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
        <Stack.Screen name="settings" />
        <Stack.Screen name="garden" />
        <Stack.Screen
          name="update/[id]"
          options={{
            presentation: SHEET_PRESENTATION,
            sheetAllowedDetents: [1],
            sheetGrabberVisible: true,
            sheetCornerRadius: 32,
            contentStyle: { backgroundColor: palette.bg },
          }}
        />
        <Stack.Screen
          name="item/[id]"
          options={{
            presentation: SHEET_PRESENTATION,
            sheetAllowedDetents: [0.62, 1],
            sheetGrabberVisible: true,
            sheetCornerRadius: 32,
            sheetExpandsWhenScrolledToEdge: true,
            contentStyle: { backgroundColor: palette.bg },
          }}
        />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const palette = Colors[scheme];
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      background: palette.bg,
      card: palette.surface,
      text: palette.text,
      border: palette.border,
      primary: palette.primary,
    },
  };

  return (
    <InventoryProvider>
      <ThemeProvider value={navTheme}>
        <Gate>
          <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
          <ToastProvider>
            <Routes palette={palette} />
          </ToastProvider>
        </Gate>
      </ThemeProvider>
    </InventoryProvider>
  );
}
