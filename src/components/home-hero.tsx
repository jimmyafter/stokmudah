import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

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

function Glow({ size, color, opacity, id, style }: { size: number; color: string; opacity: number; id: string; style: object }) {
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={opacity} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width={size} height={size} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** The green header of Home: a gradient with rounded bottom corners and two soft glows. Children sit on top. */
export function HomeHero({ children, paddingTop, paddingBottom }: { children: ReactNode; paddingTop: number; paddingBottom: number }) {
  return (
    <View
      style={{
        marginHorizontal: -20,
        paddingHorizontal: 20,
        paddingTop,
        paddingBottom,
        borderBottomLeftRadius: 40,
        borderBottomRightRadius: 40,
        overflow: 'hidden',
        gap: 14,
      }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
        <Svg width="100%" height="100%" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id="heroGrad" x1="0.3" y1="0" x2="0.7" y2="1">
              <Stop offset="0" stopColor={HERO.top} />
              <Stop offset="0.38" stopColor={HERO.mid} />
              <Stop offset="0.75" stopColor={HERO.low} />
              <Stop offset="1" stopColor={HERO.bottom} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#heroGrad)" />
        </Svg>
      </View>
      <Glow id="heroGlowA" size={300} color="#FFFFFF" opacity={0.2} style={{ right: -110, top: -110 }} />
      <Glow id="heroGlowB" size={240} color="#F2C35B" opacity={0.16} style={{ left: -100, bottom: -60 }} />
      {children}
    </View>
  );
}
