import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Modal, Pressable, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { Text } from '@/components/text';
import { useInventory } from '@/store/inventory';

interface UsedAnimationProps {
  visible: boolean;
  onDone: () => void;
}

// Everything is drawn on a 390 x 300 board and scaled to the screen width.
const BOARD_W = 390;
const BOARD_H = 300;
const LINE = '#FFFFFF';
const HAND_FILL = '#17302A';
/** Where the hand's fingertips stop, so they close around the pack's right side. */
const HAND_STOP = 205;
const HAND_FAR = 560;
const HAND_OUT = 535;
const PACK_OUT = 330;

/**
 * "Used it" feedback: the screen dims, a hand slides in from the right, takes the pack and both
 * slide away. One colour, about 1.3 seconds, and a tap anywhere skips it.
 */
export function UsedAnimation({ visible, onDone }: UsedAnimationProps) {
  const { t } = useInventory();
  const { width } = useWindowDimensions();
  const scale = width / BOARD_W;
  const dim = useRef(new Animated.Value(0)).current;
  const hand = useRef(new Animated.Value(HAND_FAR)).current;
  const pack = useRef(new Animated.Value(0)).current;
  const label = useRef(new Animated.Value(0)).current;
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    let running: Animated.CompositeAnimation | undefined;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      if (reduce) {
        done.current();
        return;
      }
      dim.setValue(0);
      hand.setValue(HAND_FAR);
      pack.setValue(0);
      label.setValue(0);
      const ease = Easing.inOut(Easing.cubic);
      const to = (value: Animated.Value, toValue: number, duration: number) =>
        Animated.timing(value, { toValue, duration, easing: ease, useNativeDriver: true });
      running = Animated.sequence([
        Animated.parallel([to(dim, 1, 160), to(hand, HAND_STOP, 380)]),
        Animated.delay(110),
        Animated.parallel([to(hand, HAND_OUT, 420), to(pack, PACK_OUT, 420), Animated.sequence([Animated.delay(150), to(label, 1, 200)])]),
        Animated.delay(260),
        Animated.parallel([to(dim, 0, 200), to(label, 0, 200)]),
      ]);
      running.start(({ finished }) => {
        if (finished) done.current();
      });
    });
    return () => {
      cancelled = true;
      running?.stop();
    };
  }, [visible, dim, hand, pack, label]);

  const boardHeight = BOARD_H * scale;
  const handX = hand.interpolate({ inputRange: [0, 1000], outputRange: [0, 1000 * scale] });
  const packX = pack.interpolate({ inputRange: [0, 1000], outputRange: [0, 1000 * scale] });

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onDone} statusBarTranslucent>
      <Pressable
        accessibilityLabel={t('used.done')}
        onPress={onDone}
        style={{ flex: 1, overflow: 'hidden', justifyContent: 'center' }}
      >
        <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(15,30,25,0.55)', opacity: dim }} />
        <View pointerEvents="none" style={{ height: boardHeight, marginTop: -boardHeight * 0.1 }}>
          <Animated.View style={{ position: 'absolute', left: 0, top: 0, opacity: dim, transform: [{ translateX: packX }] }}>
            <Svg width={width} height={boardHeight} viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}>
              <G fill="none" stroke={LINE} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M160 120 V250 a6 6 0 0 0 6 6 H224 a6 6 0 0 0 6-6 V120 Z" />
                <Path d="M160 120 L175 90 H215 L230 120" />
                <Path d="M175 90 L180 76 H210 L215 90" />
                <Circle cx={195} cy={190} r={21} />
                <Path d="M160 150 H230" />
              </G>
            </Svg>
          </Animated.View>
          <Animated.View style={{ position: 'absolute', left: 0, top: 0, transform: [{ translateX: handX }] }}>
            <Svg width={330 * scale} height={boardHeight} viewBox={`0 0 330 ${BOARD_H}`}>
              <G stroke={LINE} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" fill={HAND_FILL}>
                <Path d="M96 158 H300 M96 200 H300" fill="none" />
                <Rect x={50} y={146} width={56} height={64} rx={16} />
                <Rect x={0} y={150} width={62} height={14} rx={7} />
                <Rect x={0} y={164} width={66} height={14} rx={7} />
                <Rect x={0} y={178} width={64} height={14} rx={7} />
                <Rect x={2} y={192} width={56} height={14} rx={7} />
                <Rect x={14} y={128} width={58} height={15} rx={7.5} rotation={10} origin="43, 135" />
              </G>
            </Svg>
          </Animated.View>
          <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: boardHeight * 0.88, alignItems: 'center', opacity: label }}>
            <Text variant="h2" style={{ color: LINE }}>
              {t('used.minus')}
            </Text>
          </Animated.View>
        </View>
      </Pressable>
    </Modal>
  );
}
