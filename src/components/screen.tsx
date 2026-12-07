import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Keyboard, KeyboardAvoidingView, ScrollView, View, type ScrollViewInstance, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabBarSpace } from '@/components/floating-tab-bar';
import { useTheme } from '@/hooks/use-theme';

interface ScreenProps {
  children: ReactNode;
  scroll?: boolean;
  /** Reserve room under the content for the bottom safe area (screens outside the tab bar). */
  insetBottom?: boolean;
  /** Keep the bottom free for the floating tab bar (screens inside the tabs). */
  tabBar?: boolean;
  contentStyle?: ViewStyle;
  footer?: ReactNode;
  /** Set false inside a bottom sheet, which has no status bar above it. */
  insetTop?: boolean;
}

export interface Measurable {
  measureInWindow(callback: (x: number, y: number, width: number, height: number) => void): void;
}
/**
 * Scrolls `target` into view above the keyboard. With an `anchor`, the scroll never goes further than
 * putting the anchor at the top of the list, so a tall block (like the suggestions under the Name field)
 * is shown as fully as the screen allows without pushing its own heading out of sight.
 */
type Reveal = (target: Measurable | null, anchor?: Measurable | null) => void;
const RevealContext = createContext<Reveal>(() => {});

/** Returns a function that scrolls a field into view once the keyboard is up. Call it from the field's onFocus. */
export function useRevealOnFocus(): Reveal {
  return useContext(RevealContext);
}

/** True while the on-screen keyboard is up. */
function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return open;
}

export function Screen({ children, scroll = true, insetBottom = false, tabBar = false, contentStyle, footer, insetTop = true }: ScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  // The floating tab bar hides behind the keyboard, so its reserved room is not needed while typing.
  const keyboardOpen = useKeyboardOpen();
  const tabBarSpace = useTabBarSpace();
  const scroller = useRef<ScrollViewInstance>(null);
  const offset = useRef(0);
  const reveal = useCallback<Reveal>((target, anchor) => {
    // Wait for the keyboard to finish opening (a block that appears while typing needs only a moment),
    // then nudge the field above it with a little air.
    setTimeout(() => {
      const list = scroller.current;
      if (!target || !list) return;
      list.measureInWindow((_lx, listY, _lw, listH) => {
        target.measureInWindow((_fx, fieldY, _fw, fieldH) => {
          const overflow = fieldY + fieldH + (anchor ? 16 : 28) - (listY + listH);
          if (overflow <= 0) return;
          if (!anchor) {
            list.scrollTo({ y: offset.current + overflow, animated: true });
            return;
          }
          anchor.measureInWindow((_ax, anchorY) => {
            const room = Math.max(0, anchorY - listY - 8);
            list.scrollTo({ y: offset.current + Math.min(overflow, room), animated: true });
          });
        });
      });
    }, anchor ? 120 : 350);
  }, []);
  const padding: ViewStyle = {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: (tabBar && !keyboardOpen ? tabBarSpace : 24) + (insetBottom ? insets.bottom : 0),
    gap: 12,
  };
  return (
    // Lifts the form (and its footer buttons) above the keyboard so a focused field is never hidden.
    <KeyboardAvoidingView
      behavior="padding"
      style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insetTop ? insets.top : 0 }}>
      {scroll ? (
        <ScrollView
          ref={scroller}
          onScroll={(e) => (offset.current = e.nativeEvent.contentOffset.y)}
          scrollEventThrottle={32}
          contentContainerStyle={[padding, contentStyle]}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          showsVerticalScrollIndicator={false}>
          <RevealContext.Provider value={reveal}>{children}</RevealContext.Provider>
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, padding, contentStyle]}>{children}</View>
      )}
      {footer ? (
        <View
          style={{
            paddingHorizontal: 20,
            paddingTop: 12,
            paddingBottom: (tabBar && !keyboardOpen ? tabBarSpace : 12) + (insetBottom ? insets.bottom : 0),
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
