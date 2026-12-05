import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/text';
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface ToastOptions {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastValue {
  show: (options: ToastOptions) => void;
}

const ToastContext = createContext<ToastValue>({ show: () => {} });

export function useToast(): ToastValue {
  return useContext(ToastContext);
}

const VISIBLE_MS = 4000;

/**
 * One short message that floats above the tab bar and goes away by itself.
 * It lives at the app root so it stays on screen after the screen that saved closes.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<(ToastOptions & { key: number }) | null>(null);
  const progress = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const counter = useRef(0);

  const hide = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    Animated.timing(progress, { toValue: 0, duration: 180, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(
      ({ finished }) => {
        if (finished) setToast(null);
      },
    );
  }, [progress]);

  const show = useCallback(
    (options: ToastOptions) => {
      if (timer.current) clearTimeout(timer.current);
      counter.current += 1;
      setToast({ ...options, key: counter.current });
      AccessibilityInfo.announceForAccessibility(options.message);
      progress.setValue(0);
      Animated.timing(progress, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
      timer.current = setTimeout(hide, VISIBLE_MS);
    },
    [hide, progress],
  );

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const value = useMemo(() => ({ show }), [show]);

  // Same floor as the floating tab bar, so the toast sits just above it.
  const bottomGap = Math.max(insets.bottom, Platform.OS === 'android' ? 40 : 12) + 8;
  const bottom = bottomGap + 68 + 6 + 12;

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? (
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom, zIndex: 100 }}>
          <Animated.View
            accessibilityLiveRegion="polite"
            style={{
              opacity: progress,
              transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
              minHeight: 52,
              borderRadius: 26,
              paddingLeft: 20,
              paddingRight: toast.actionLabel ? 8 : 20,
              backgroundColor: theme.amberSoft,
              borderWidth: 1.5,
              borderColor: theme.amber,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              ...Shadow.card,
            }}>
            <Text variant="body" weight={700} numberOfLines={2} style={{ flex: 1, color: theme.amberText }}>
              {toast.message}
            </Text>
            {toast.actionLabel ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={toast.actionLabel}
                onPress={() => {
                  toast.onAction?.();
                  hide();
                }}
                style={{ minHeight: 44, paddingHorizontal: 16, justifyContent: 'center' }}>
                <Text variant="body" weight={800} style={{ color: theme.amberText, textDecorationLine: 'underline' }}>
                  {toast.actionLabel}
                </Text>
              </Pressable>
            ) : null}
          </Animated.View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}
