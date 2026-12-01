import { View } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';

import { Text } from '@/components/text';
import { fontFor } from '@/constants/theme';

const INK = '#17302A';
const GREEN = '#2E7D6B';
const AMBER = '#E0A32E';

/** Rounded panel that holds an illustration. Fixed light colours so the drawing reads in dark mode too. */
export function ArtPanel({ bg = '#E3F2EA', height = 250, children }: { bg?: string; height?: number; children: React.ReactNode }) {
  return (
    <View style={{ height, borderRadius: 28, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {children}
    </View>
  );
}

export function SnapArt() {
  return (
    <Svg width={260} height={200} viewBox="0 0 260 200">
      <Rect x={70} y={10} width={120} height={180} rx={22} fill="#FFFFFF" stroke={INK} strokeWidth={3} />
      <Rect x={82} y={30} width={96} height={120} rx={10} fill="#F3EFE6" />
      <Rect x={100} y={56} width={26} height={46} rx={4} fill="#BFE3D6" stroke={INK} strokeWidth={2} />
      <Rect x={134} y={70} width={28} height={32} rx={5} fill="#F6D9A8" stroke={INK} strokeWidth={2} />
      <Path d="M92 44v-8h8M168 44v-8h-8M92 138v8h8M168 138v8h-8" stroke={GREEN} strokeWidth={3} fill="none" strokeLinecap="round" />
      <Circle cx={178} cy={160} r={22} fill={GREEN} />
      <Path d="M168 160l7 7 13-14" stroke="#FFFFFF" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={130} cy={172} r={6} fill="#E8E2D8" />
    </Svg>
  );
}

const BARS: [number, number][] = [[0, 3], [6, 2], [11, 4], [18, 2], [23, 3], [29, 5], [37, 2], [42, 3], [48, 2], [53, 4], [60, 2], [65, 3]];

function WayPicture({ kind }: { kind: 'barcode' | 'ai' | 'receipt' | 'manual' }) {
  return (
    <Svg width={120} height={80} viewBox="0 0 120 80">
      {kind === 'barcode' ? (
        <>
          <Rect x={14} y={6} width={92} height={64} rx={12} fill="#FFFFFF" stroke={INK} strokeWidth={2.5} />
          <G transform="translate(34 18) scale(0.72)">
            {BARS.map(([x, w]) => (
              <Rect key={x} x={x} y={0} width={w} height={44} fill={INK} />
            ))}
          </G>
          <Path d="M26 38h68" stroke="#D9542B" strokeWidth={2.5} strokeLinecap="round" />
          <Path d="M22 18v-6h6M98 18v-6h-6M22 58v6h6M98 58v6h-6" stroke={GREEN} strokeWidth={3} fill="none" strokeLinecap="round" />
        </>
      ) : null}
      {kind === 'ai' ? (
        <>
          <Rect x={40} y={26} width={34} height={46} rx={6} fill="#BFE3D6" stroke={INK} strokeWidth={2.5} />
          <Rect x={48} y={34} width={18} height={14} rx={3} fill="#FFFFFF" />
          <Rect x={78} y={40} width={26} height={32} rx={6} fill="#F6D9A8" stroke={INK} strokeWidth={2.5} />
          <Path d="M30 20v-8h8M86 20v-8h-8" stroke={GREEN} strokeWidth={3} fill="none" strokeLinecap="round" />
          <Path d="M96 10l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z" fill={AMBER} />
        </>
      ) : null}
      {kind === 'receipt' ? (
        <>
          <Path d="M36 4h48v70l-8-5-8 5-8-5-8 5-8-5-8 5z" fill="#FFFFFF" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
          <Path d="M44 18h32M44 30h32M44 42h20" stroke="#C9D8D0" strokeWidth={3} strokeLinecap="round" />
          <Path d="M44 56h32" stroke={GREEN} strokeWidth={3} strokeLinecap="round" />
          <Path d="M24 24v-8h8M96 24v-8h-8" stroke={GREEN} strokeWidth={3} fill="none" strokeLinecap="round" />
        </>
      ) : null}
      {kind === 'manual' ? (
        <>
          <Rect x={16} y={10} width={88} height={40} rx={12} fill="#FFFFFF" stroke={INK} strokeWidth={2.5} />
          <SvgText x={28} y={36} fontFamily={fontFor(800)} fontSize={14} fontWeight="800" fill={INK}>
            Rice 5kg
          </SvgText>
          <Rect x={90} y={22} width={2} height={18} fill={GREEN} />
          <G transform="translate(74 40)">
            <Path d="M0 22l4-12L28 -6l8 8L12 26z" fill={AMBER} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
          </G>
        </>
      ) : null}
    </Svg>
  );
}

/** Small picture card for the "ways to add" grid. */
export function WayTile({ kind, bg, label, sub }: { kind: 'barcode' | 'ai' | 'receipt' | 'manual'; bg: string; label: string; sub: string }) {
  return (
    <View style={{ flex: 1, height: 148, borderRadius: 24, backgroundColor: bg, alignItems: 'center', paddingTop: 10, overflow: 'hidden' }}>
      <WayPicture kind={kind} />
      <View
        style={{
          position: 'absolute',
          left: 10,
          right: 10,
          bottom: 10,
          backgroundColor: '#FFFFFF',
          borderRadius: 14,
          paddingHorizontal: 10,
          paddingVertical: 6,
        }}>
        <Text variant="small" weight={800} style={{ color: INK }}>
          {label}
        </Text>
        <Text variant="tiny" weight={600} style={{ color: '#55645D' }}>
          {sub}
        </Text>
      </View>
    </View>
  );
}

export function ExpiryArt() {
  return (
    <Svg width={260} height={210} viewBox="0 0 260 210">
      <Path d="M50 190a70 9 0 1 0 140 0a70 9 0 1 0 -140 0" fill="#C9E4D8" />
      <Path d="M80 60l40-34 40 34v120H80z" fill="#FFFFFF" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M80 60h80" stroke={INK} strokeWidth={3} />
      <Rect x={90} y={92} width={60} height={28} rx={6} fill="#FFF1D6" stroke={AMBER} strokeWidth={2.5} />
      <SvgText x={120} y={111} textAnchor="middle" fontFamily={fontFor(800)} fontSize={12} fontWeight="800" fill="#7A4B00">
        EXP 25/12
      </SvgText>
      <Rect x={96} y={132} width={48} height={8} rx={4} fill="#BFE3D6" />
      <Rect x={104} y={148} width={32} height={8} rx={4} fill="#BFE3D6" />
      <Circle cx={184} cy={132} r={38} fill={GREEN} stroke={INK} strokeWidth={3} />
      <Circle cx={184} cy={132} r={28} fill="#FFFFFF" />
      <Path d="M184 114v18l12 8" stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M214 36l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill={AMBER} />
    </Svg>
  );
}

export function PaydayArt({ day }: { day: number }) {
  const dots: [number, number][] = [[76, 90], [106, 90], [136, 90], [166, 90], [196, 90], [76, 118], [106, 118], [136, 118], [166, 118], [76, 146], [106, 146]];
  return (
    <Svg width={260} height={210} viewBox="0 0 260 210">
      <Rect x={46} y={26} width={168} height={152} rx={20} fill="#FFFFFF" stroke={INK} strokeWidth={3} />
      <Path d="M46 62h168V46a20 20 0 0 0-20-20H66a20 20 0 0 0-20 20z" fill={GREEN} stroke={INK} strokeWidth={3} />
      <Path d="M88 14v24M172 14v24" stroke={INK} strokeWidth={5} strokeLinecap="round" />
      {dots.map(([x, y]) => (
        <Circle key={`${x}-${y}`} cx={x} cy={y} r={4} fill="#C9D8D0" />
      ))}
      <Circle cx={196} cy={118} r={19} fill={AMBER} />
      <SvgText x={196} y={125} textAnchor="middle" fontFamily={fontFor(800)} fontSize={day > 9 ? 19 : 22} fontWeight="800" fill={INK}>
        {day}
      </SvgText>
      <Circle cx={150} cy={146} r={4} fill="#C9D8D0" />
      <G transform="translate(150 150)">
        <Circle cx={30} cy={28} r={26} fill={GREEN} stroke={INK} strokeWidth={3} />
        <Path d="M19 28l7 7 13-14" stroke="#FFFFFF" strokeWidth={4.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </G>
    </Svg>
  );
}

export function NameArt({ hello }: { hello: string }) {
  return (
    <Svg width={260} height={190} viewBox="0 0 260 210">
      <Rect x={30} y={20} width={200} height={74} rx={24} fill="#FFFFFF" stroke={INK} strokeWidth={3} />
      <Path d="M104 94l14 22 14-22z" fill="#FFFFFF" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Rect x={100} y={90} width={36} height={8} fill="#FFFFFF" />
      <SvgText x={130} y={66} textAnchor="middle" fontFamily={fontFor(800)} fontSize={22} fontWeight="800" fill={INK}>
        {hello}
      </SvgText>
      <Circle cx={118} cy={150} r={22} fill={GREEN} stroke={INK} strokeWidth={3} />
      <Path d="M70 202c0-26 22-42 48-42s48 16 48 42z" fill="#BFE3D6" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M206 128l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill={AMBER} />
    </Svg>
  );
}
