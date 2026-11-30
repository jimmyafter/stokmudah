import { useEffect, useMemo } from 'react';
import { Animated, Easing, useWindowDimensions, View } from 'react-native';

const COLORS = ['#2E7D6B', '#E0A32E', '#D9542B', '#4A7BA8', '#B35A7A', '#25D366'];
const COUNT = 36;

interface Piece {
  x: number;
  size: number;
  color: string;
  delay: number;
  duration: number;
  drift: number;
  spin: number;
  round: boolean;
  fall: Animated.Value;
}

/** Pieces of confetti that fall once from the top of the screen. Skipped when motion is reduced. */
export function Confetti({ active = true }: { active?: boolean }) {
  const { width, height } = useWindowDimensions();
  const pieces = useMemo<Piece[]>(
    () =>
      Array.from({ length: COUNT }, (_, i) => ({
        x: Math.random() * width,
        size: 8 + Math.random() * 8,
        color: COLORS[i % COLORS.length],
        delay: Math.random() * 600,
        duration: 2200 + Math.random() * 1600,
        drift: (Math.random() - 0.5) * 120,
        spin: 2 + Math.random() * 4,
        round: i % 3 === 0,
        fall: new Animated.Value(0),
      })),
    [width],
  );

  useEffect(() => {
    if (!active) return;
    const runs = pieces.map((p) =>
      Animated.timing(p.fall, {
        toValue: 1,
        delay: p.delay,
        duration: p.duration,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    );
    const all = Animated.parallel(runs);
    all.start();
    return () => all.stop();
  }, [active, pieces]);

  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      {pieces.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            left: p.x,
            top: -24,
            width: p.size,
            height: p.round ? p.size : p.size * 0.5,
            borderRadius: p.round ? p.size / 2 : 2,
            backgroundColor: p.color,
            opacity: p.fall.interpolate({ inputRange: [0, 0.05, 0.85, 1], outputRange: [0, 1, 1, 0] }),
            transform: [
              { translateY: p.fall.interpolate({ inputRange: [0, 1], outputRange: [0, height + 40] }) },
              { translateX: p.fall.interpolate({ inputRange: [0, 1], outputRange: [0, p.drift] }) },
              { rotate: p.fall.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spin * 180}deg`] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}
