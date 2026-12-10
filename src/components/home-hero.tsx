import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

/** Deep-to-light greens of the Home header. Same in light and dark mode: it is a brand surface. */
export const HERO = {
  top: '#3A9078',
  mid: '#2E7D6B',
  low: '#1F5C4B',
  bottom: '#17493B',
  onHero: '#FFFFFF',
  onHeroSoft: 'rgba(255,255,255,0.78)',
  glass: 'rgba(255,255,255,0.16)',
  glassLine: 'rgba(255,255,255,0.32)',
  fine: '#8FE3C0',
  low_: '#F2C35B',
  expiring: '#FF8E6E',
};

const RADIUS = 40;

/**
 * The green header of Home: a gradient with rounded bottom corners and two soft glows. Children sit on top.
 * The shape is drawn in one SVG sized to the real height (not clipped with overflow), because Android keeps
 * stale corners when a clipped view grows after first layout, as it does when a long name wraps the greeting.
 */
export function HomeHero({ children, paddingTop, paddingBottom }: { children: ReactNode; paddingTop: number; paddingBottom: number }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const { w, h } = size;
  const shape = `M0 0H${w}V${h - RADIUS}A${RADIUS} ${RADIUS} 0 0 1 ${w - RADIUS} ${h}H${RADIUS}A${RADIUS} ${RADIUS} 0 0 1 0 ${h - RADIUS}Z`;
  return (
    <View
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        setSize((old) => (old.w === width && old.h === height ? old : { w: width, h: height }));
      }}
      style={{ marginHorizontal: -20, paddingHorizontal: 20, paddingTop, paddingBottom, gap: 14 }}>
      {w > 0 ? (
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }}>
          <Svg width={w} height={h}>
            <Defs>
              <LinearGradient id="heroGrad" x1="0.3" y1="0" x2="0.7" y2="1">
                <Stop offset="0" stopColor={HERO.top} />
                <Stop offset="0.38" stopColor={HERO.mid} />
                <Stop offset="0.75" stopColor={HERO.low} />
                <Stop offset="1" stopColor={HERO.bottom} />
              </LinearGradient>
              <RadialGradient id="heroGlowA" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.2} />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
              </RadialGradient>
              <RadialGradient id="heroGlowB" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#F2C35B" stopOpacity={0.16} />
                <Stop offset="1" stopColor="#F2C35B" stopOpacity={0} />
              </RadialGradient>
              <ClipPath id="heroClip">
                <Path d={shape} />
              </ClipPath>
            </Defs>
            <G clipPath="url(#heroClip)">
              <Path d={shape} fill="url(#heroGrad)" />
              <Circle cx={w + 40} cy={-40} r={150} fill="url(#heroGlowA)" />
              <Circle cx={-50} cy={h - 30} r={120} fill="url(#heroGlowB)" />
            </G>
          </Svg>
        </View>
      ) : null}
      {children}
    </View>
  );
}
