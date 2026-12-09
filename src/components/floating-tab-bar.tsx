import { router, type Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Icon, type IconName } from '@/components/icons';
import { Text } from '@/components/text';
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useInventory } from '@/store/inventory';

type BarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const ICONS: Record<string, IconName> = { index: 'home', stock: 'stock', shop: 'shop', insights: 'insights' };

const BAR_HEIGHT = 68;
/** Opacity of the page colour from the top of the fade (clear) to the bottom (almost solid). Eased, so there is no visible edge. */
const FADE_STOPS = [0, 0.04, 0.14, 0.3, 0.52, 0.74, 0.9, 0.96];
const FADE_ABOVE_BAR = 40;

/** Space under the bottom safe area that the floating bar needs. Some Android phones report 0 for the bottom inset even with on-screen buttons, so keep a floor. */
function useBottomGap(extra = 0) {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom, extra, Platform.OS === 'android' ? 40 : 12) + 8;
}

/** Height a screen should keep free at its bottom so its last item can scroll above the floating bar. */
export function useTabBarSpace() {
  return BAR_HEIGHT + useBottomGap() + 12;
}

/** Floating pill bar: the active tab shows its label, the others are round icon buttons. */
export function FloatingTabBar({ state, descriptors, emitter, navigateToTab, insets: navInsets }: BarProps) {
  const theme = useTheme();
  const { t } = useInventory();
  const bottomGap = useBottomGap(navInsets.bottom);
  const fadeHeight = BAR_HEIGHT + bottomGap + FADE_ABOVE_BAR;

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
      {/* A soft fade so lists scroll away behind the bar instead of being cut off. */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: fadeHeight }}>
        <Svg width="100%" height="100%" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id="barFade" x1="0" y1="0" x2="0" y2="1">
              {FADE_STOPS.map((opacity, i) => (
                <Stop key={i} offset={i / (FADE_STOPS.length - 1)} stopColor={theme.bg} stopOpacity={opacity} />
              ))}
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#barFade)" />
        </Svg>
      </View>
      <View style={{ paddingHorizontal: 16, paddingBottom: bottomGap }}>
        <View
          style={{
            height: BAR_HEIGHT,
            borderRadius: BAR_HEIGHT / 2,
            backgroundColor: theme.surface,
            borderWidth: 1.5,
            borderColor: theme.barBorder,
            paddingHorizontal: 12,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            ...Shadow.bar,
          }}>
          {state.routes.map((route, index) => {
            const focused = state.index === index;
            const title = descriptors[route.key].options.title ?? route.name;

            if (route.name === 'add') {
              return (
                <Pressable
                  key={route.key}
                  accessibilityRole="button"
                  accessibilityLabel={t('camera.title')}
                  onPress={() => router.push('/camera')}
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 28,
                    backgroundColor: theme.deep,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Icon name="camera" color={theme.onDeep} size={26} />
                </Pressable>
              );
            }

            const icon = ICONS[route.name] ?? 'home';
            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityLabel={title}
                accessibilityState={{ selected: focused }}
                onPress={() => {
                  const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                  if (!focused && !event.defaultPrevented) navigateToTab(route.key);
                }}
                style={{
                  height: focused ? 46 : 44,
                  minWidth: 44,
                  paddingHorizontal: focused ? 14 : 0,
                  borderRadius: 23,
                  backgroundColor: focused ? theme.primary : 'transparent',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}>
                <Icon name={icon} color={focused ? theme.onPrimary : theme.textMuted} size={22} />
                {focused ? (
                  <Text variant="small" weight={700} style={{ color: theme.onPrimary }}>
                    {title}
                  </Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
