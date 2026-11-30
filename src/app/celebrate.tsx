import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import LottieView from 'lottie-react-native';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Confetti } from '@/components/confetti';
import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';
import { useInventory } from '@/store/inventory';

/** Shown once, right after the second item is saved. */
export default function Celebrate() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useInventory();
  const rise = useRef(new Animated.Value(0)).current;
  const [motion, setMotion] = useState(true);

  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (!live) return;
      setMotion(!reduced);
      if (reduced) {
        rise.setValue(1);
        return;
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      Animated.timing(rise, { toValue: 1, delay: 500, duration: 400, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    });
    return () => {
      live = false;
    };
  }, [rise]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top, paddingBottom: insets.bottom + 20 }}>
      {motion ? <Confetti /> : null}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 18 }}>
        <LottieView
          source={require('../../assets/animations/mascot-jump.json')}
          autoPlay={motion}
          loop={false}
          progress={motion ? undefined : 0.9}
          style={{ width: 280, height: 280 }}
        />
        <Animated.View
          style={{
            alignItems: 'center',
            gap: 8,
            opacity: rise,
            transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
          }}>
          <Text variant="title" style={{ textAlign: 'center' }}>
            {t('celebrate.title')}
          </Text>
          <Text variant="body" color="textMuted" style={{ textAlign: 'center' }}>
            {t('celebrate.body')}
          </Text>
        </Animated.View>
      </View>
      <View style={{ paddingHorizontal: 20 }}>
        <Button label={t('celebrate.cta')} onPress={() => router.back()} />
      </View>
    </View>
  );
}
