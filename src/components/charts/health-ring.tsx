import { View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import { HERO } from '@/components/home-hero';
import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';
import type { HealthCounts } from '@/lib/stock';

const SIZE = 96;
const RADIUS = 41;
const STROKE = 9;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Ring of fine, low and expiring shares, with the healthy percentage in the middle. */
export function HealthRing({ counts, caption, onHero = false }: { counts: HealthCounts; caption: string; onHero?: boolean }) {
  return onHero ? <HeroRing counts={counts} caption={caption} /> : <PlainRing counts={counts} caption={caption} />;
}

function PlainRing({ counts, caption }: { counts: HealthCounts; caption: string }) {
  const theme = useTheme();
  const total = Math.max(1, counts.total);
  const segments = [
    { value: counts.fine, color: theme.green },
    { value: counts.low, color: theme.amber },
    { value: counts.expiring, color: theme.red },
  ];
  const percent = counts.total === 0 ? 0 : Math.round((counts.fine / total) * 100);
  let offset = 0;

  return (
    <View
      style={{ width: SIZE, height: SIZE }}
      accessible
      accessibilityLabel={`${caption}: ${percent}%`}>
      <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        <G rotation={-90} origin={`${SIZE / 2}, ${SIZE / 2}`}>
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} stroke={theme.track} strokeWidth={STROKE} fill="none" />
          {segments.map((segment, i) => {
            if (segment.value <= 0) return null;
            const length = (segment.value / total) * CIRCUMFERENCE;
            const circle = (
              <Circle
                key={i}
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                stroke={segment.color}
                strokeWidth={STROKE}
                fill="none"
                strokeDasharray={`${Math.max(0, length - 3)} ${CIRCUMFERENCE}`}
                strokeDashoffset={-offset}
              />
            );
            offset += length;
            return circle;
          })}
        </G>
      </Svg>
      <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Text weight={800} style={{ fontSize: percent >= 100 ? 19 : 22, lineHeight: 24 }}>
          {percent}%
        </Text>
        <Text variant="tiny" color="textMuted" numberOfLines={1} style={{ fontSize: 11, lineHeight: 14 }}>
          {caption}
        </Text>
      </View>
    </View>
  );
}

const HERO_SIZE = 150;
const HERO_STROKE = 16;
const HERO_RADIUS = (HERO_SIZE - HERO_STROKE) / 2;
const HERO_CIRCUMFERENCE = 2 * Math.PI * HERO_RADIUS;
const HERO_GAP = 22;

/** The bigger ring on the green header: light colours, rounded ends, white text. */
function HeroRing({ counts, caption }: { counts: HealthCounts; caption: string }) {
  const total = Math.max(1, counts.total);
  const segments = [
    { value: counts.fine, color: HERO.fine },
    { value: counts.low, color: HERO.low_ },
    { value: counts.expiring, color: HERO.expiring },
  ].filter((segment) => segment.value > 0);
  const percent = counts.total === 0 ? 0 : Math.round((counts.fine / total) * 100);
  const single = segments.length === 1;
  let offset = 0;

  return (
    <View style={{ width: HERO_SIZE, height: HERO_SIZE }} accessible accessibilityLabel={`${caption}: ${percent}%`}>
      <Svg width={HERO_SIZE} height={HERO_SIZE} viewBox={`0 0 ${HERO_SIZE} ${HERO_SIZE}`}>
        <G rotation={-90} origin={`${HERO_SIZE / 2}, ${HERO_SIZE / 2}`}>
          <Circle cx={HERO_SIZE / 2} cy={HERO_SIZE / 2} r={HERO_RADIUS} stroke="rgba(255,255,255,0.16)" strokeWidth={HERO_STROKE} fill="none" />
          {segments.map((segment, i) => {
            const length = (segment.value / total) * HERO_CIRCUMFERENCE;
            // Round caps stick out half a stroke at each end, so the dash is shortened by the gap and centred in its share.
            const dash = single ? HERO_CIRCUMFERENCE : Math.max(0.01, length - HERO_GAP);
            const start = single ? 0 : offset + HERO_GAP / 2;
            offset += length;
            return (
              <Circle
                key={i}
                cx={HERO_SIZE / 2}
                cy={HERO_SIZE / 2}
                r={HERO_RADIUS}
                stroke={segment.color}
                strokeWidth={HERO_STROKE}
                strokeLinecap={single ? 'butt' : 'round'}
                fill="none"
                strokeDasharray={`${dash} ${HERO_CIRCUMFERENCE}`}
                strokeDashoffset={-start}
              />
            );
          })}
        </G>
      </Svg>
      <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Text weight={800} style={{ fontSize: percent >= 100 ? 32 : 38, lineHeight: 42, color: HERO.onHero }}>
          {percent}%
        </Text>
        <Text variant="tiny" numberOfLines={1} style={{ fontSize: 13, lineHeight: 16, color: HERO.onHeroSoft }}>
          {caption}
        </Text>
      </View>
    </View>
  );
}
