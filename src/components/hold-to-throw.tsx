import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import { Animated, Easing, Pressable, View, type LayoutChangeEvent } from 'react-native';

import { Icon } from '@/components/icons';
import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';

/** How long the button has to be held. Long enough that a stray touch or a drag never gets there. */
export const THROW_HOLD_MS = 900;

interface HoldToThrowProps {
  label: string;
  holdingLabel: string;
  disabled?: boolean;
  /** Called once when the full time has been held. */
  onComplete: () => void;
}

/**
 * Throw-away button for the item sheet. A quick tap or a thumb dragging across it does nothing:
 * it has to be pressed and held while a deeper red fills it from the left.
 * Screen readers skip the hold and use the standard "activate" action.
 */
export function HoldToThrow({ label, holdingLabel, disabled = false, onComplete }: HoldToThrowProps) {
  const theme = useTheme();
  const progress = useRef(new Animated.Value(0)).current;
  const [width, setWidth] = useState(0);
  const [holding, setHolding] = useState(false);
  const done = useRef(false);

  const start = () => {
    if (disabled) return;
    done.current = false;
    setHolding(true);
    progress.stopAnimation((current) => {
      // Pressing again while the fill is draining carries on from where it is, so the hold stays the same length.
      Animated.timing(progress, {
        toValue: 1,
        duration: THROW_HOLD_MS * (1 - current),
        easing: Easing.linear,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!finished) return;
        done.current = true;
        setHolding(false);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        onComplete();
        // The sheet plays its throw-away animation next; the button is empty again by the time it is back.
        progress.setValue(0);
      });
    });
  };

  const release = () => {
    if (done.current) return;
    setHolding(false);
    progress.stopAnimation();
    Animated.timing(progress, { toValue: 0, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  };

  const fillX = progress.interpolate({ inputRange: [0, 1], outputRange: [-width, 0] });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={() => !disabled && onComplete()}
      disabled={disabled}
      onPressIn={start}
      onPressOut={release}
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      style={{
        alignSelf: 'center',
        minHeight: 44,
        marginTop: 8,
        paddingHorizontal: 26,
        borderRadius: 22,
        overflow: 'hidden',
        justifyContent: 'center',
        backgroundColor: theme.redSoft,
        opacity: disabled ? 0.4 : 1,
      }}>
      {width > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width,
            backgroundColor: theme.red,
            opacity: 0.38,
            transform: [{ translateX: fillX }],
          }}
        />
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <Icon name="trash" color={theme.redText} size={18} />
        <Text weight={800} color="redText" style={{ fontSize: 15 }}>
          {holding ? holdingLabel : label}
        </Text>
      </View>
    </Pressable>
  );
}
