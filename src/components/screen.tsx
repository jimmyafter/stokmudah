import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/use-theme';

interface ScreenProps {
  children: ReactNode;
  scroll?: boolean;
  /** Reserve room under the content for the bottom safe area (screens outside the tab bar). */
  insetBottom?: boolean;
  contentStyle?: ViewStyle;
  footer?: ReactNode;
  /** Set false inside a bottom sheet, which has no status bar above it. */
  insetTop?: boolean;
  /** Keep the first child pinned at the top while the rest scrolls. */
  stickyFirst?: boolean;
}

export function Screen({ children, scroll = true, insetBottom = false, contentStyle, footer, insetTop = true, stickyFirst = false }: ScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const padding: ViewStyle = {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24 + (insetBottom ? insets.bottom : 0),
    gap: 12,
  };
  return (
    // Lifts the form (and its footer buttons) above the keyboard so a focused field is never hidden.
    <KeyboardAvoidingView
      behavior="padding"
      style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insetTop ? insets.top : 0 }}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[padding, contentStyle]}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          stickyHeaderIndices={stickyFirst ? [0] : undefined}
          showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, padding, contentStyle]}>{children}</View>
      )}
      {footer ? (
        <View
          style={{
            paddingHorizontal: 20,
            paddingTop: 12,
            paddingBottom: 12 + (insetBottom ? insets.bottom : 0),
            borderTopWidth: 1,
            borderTopColor: theme.border,
            backgroundColor: theme.bg,
            gap: 8,
          }}>
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}
