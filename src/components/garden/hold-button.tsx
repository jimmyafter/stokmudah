import * as Haptics from 'expo-haptics';
import { useCallback, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';

/** How long the button has to be held. */
export const HOLD_MS = 3000;

function Drop({ color }: { color: string }) {
  return (
    <Svg
      width={22}
      height={22}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M12 3c3.5 4.5 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 2.5-6.5 6-11z" />
    </Svg>
  );
}

interface HoldButtonProps {
  /** Shared with the garden picture so the watering can follows the fill. */
  progress: Animated.Value;
  label: string;
  holdingLabel: string;
  /** Called once when the full time has been held. */
  onComplete: () => void;
  /** Screen readers and reduce motion: a plain tap waters the plant. */
  tapMode?: boolean;
  haptics?: boolean;
}

/** A button that fills like a progress bar while it is pressed, and only fires when held to the end. */
export function HoldButton({
  progress,
  label,
  holdingLabel,
  onComplete,
  tapMode = false,
  haptics = true,
}: HoldButtonProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [holding, setHolding] = useState(false);
  const done = useRef(false);

  const onLayout = useCallback((e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width), []);

  const start = () => {
    if (tapMode) return;
    done.current = false;
    setHolding(true);
    if (haptics) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    progress.stopAnimation((current) => {
      // Pressing again while the fill is draining carries on from where it is, so the hold stays 3 seconds.
      Animated.timing(progress, {
        toValue: 1,
        duration: HOLD_MS * (1 - current),
        easing: Easing.linear,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!finished) return;
        done.current = true;
        setHolding(false);
        if (haptics) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        onComplete();
      });
    });
  };

  const release = () => {
    if (tapMode || done.current) return;
    setHolding(false);
    progress.stopAnimation();
    Animated.timing(progress, {
      toValue: 0,
      duration: 250,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  };

  const fillX = progress.interpolate({ inputRange: [0, 1], outputRange: [-width, 0] });
  const labelX = progress.interpolate({ inputRange: [0, 1], outputRange: [width, 0] });

  const content = (color: string, text: string) => (
    <View
      style={{ width, height: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}
    >
      <Drop color={color} />
      <Text variant="h3" style={{ color }}>
        {text}
      </Text>
    </View>
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={tapMode ? undefined : label}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={() => onComplete()}
      onPressIn={start}
      onPressOut={release}
      onPress={tapMode ? onComplete : undefined}
      onLayout={onLayout}
      style={{
        height: 56,
        borderRadius: 28,
        overflow: 'hidden',
        backgroundColor: theme.primarySoft,
        borderWidth: 2,
        borderColor: theme.primary,
      }}
    >
      <View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          right: 0,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {content(theme.primaryDark, holding ? holdingLabel : label)}
      </View>
      {!tapMode && width > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width,
            overflow: 'hidden',
            backgroundColor: theme.primary,
            transform: [{ translateX: fillX }],
          }}
        >
          <Animated.View style={{ width, height: '100%', transform: [{ translateX: labelX }] }}>
            {content(theme.onPrimary, holding ? holdingLabel : label)}
          </Animated.View>
        </Animated.View>
      ) : null}
    </Pressable>
  );
}
