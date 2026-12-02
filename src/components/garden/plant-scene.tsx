import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export type PlantMood = 'ok' | 'thirsty' | 'dead' | 'done';
export type PlantStage = 0 | 1 | 2 | 3 | 4 | 5;

const VB_W = 300;
const VB_H = 260;
/** Base of the stem in picture units. The plant sways around this point. */
const PIVOT_X = 150;
const PIVOT_Y = 218;

const G1 = '#5DBB63';
const G2 = '#3FA25A';
const SOIL = '#8B5E3C';

const SKY: Record<PlantMood, [string, string]> = {
  ok: ['#D8F1E3', '#F1FAF5'],
  thirsty: ['#F7EBCB', '#FCF6E6'],
  dead: ['#E4E6E3', '#F2F3F1'],
  done: ['#D8F1E3', '#FFF8DC'],
};

function Leaf({ x, y, rot, color, scale = 1 }: { x: number; y: number; rot: number; color: string; scale?: number }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`}>
      <Path d="M0 0C6 -14 22 -16 30 -8C22 4 8 8 0 0Z" fill={color} />
      <Path d="M2 -1C10 -5 18 -7 26 -8" stroke="rgba(0,0,0,0.18)" strokeWidth={1.2} fill="none" />
    </G>
  );
}

function Canopy({ cx, cy, r, c1, c2 }: { cx: number; cy: number; r: number; c1: string; c2: string }) {
  return (
    <>
      <Circle cx={cx - r * 0.7} cy={cy + r * 0.25} r={r * 0.62} fill={c1} />
      <Circle cx={cx + r * 0.7} cy={cy + r * 0.25} r={r * 0.62} fill={c1} />
      <Circle cx={cx} cy={cy - r * 0.1} r={r * 0.78} fill={c2} />
      <Circle cx={cx - r * 0.25} cy={cy - r * 0.3} r={r * 0.28} fill="rgba(255,255,255,0.18)" />
    </>
  );
}

const APPLES: [number, number][] = [
  [112, 96],
  [176, 78],
  [140, 64],
  [168, 110],
  [122, 122],
];

function PlantShapes({ stage, mood }: { stage: PlantStage; mood: PlantMood }) {
  const g1 = mood === 'thirsty' ? '#B9B04A' : G1;
  const g2 = mood === 'thirsty' ? '#9A9440' : G2;
  if (mood === 'dead') {
    return (
      <>
        <Path d="M150 214C150 180 148 150 150 124" stroke="#6B5646" strokeWidth={9} strokeLinecap="round" fill="none" />
        <Path
          d="M150 150C132 140 120 128 112 112M150 140C166 132 176 120 184 104M150 128C146 118 144 108 146 98"
          stroke="#6B5646"
          strokeWidth={5}
          strokeLinecap="round"
          fill="none"
        />
        <Leaf x={104} y={208} rot={101} color="#A9825A" scale={0.6} />
        <Leaf x={196} y={210} rot={-30} color="#A9825A" scale={0.6} />
        <Leaf x={150} y={206} rot={10} color="#A9825A" scale={0.6} />
        <Leaf x={130} y={200} rot={-10} color="#A9825A" scale={0.6} />
      </>
    );
  }
  switch (stage) {
    case 0:
      return (
        <>
          <Ellipse cx={150} cy={205} rx={13} ry={9} fill="#C79A5B" />
          <Ellipse cx={146} cy={202} rx={4} ry={2.5} fill="rgba(255,255,255,0.45)" />
        </>
      );
    case 1:
      return (
        <>
          <Path d="M150 212C150 200 150 192 150 184" stroke={g2} strokeWidth={5} strokeLinecap="round" fill="none" />
          <Leaf x={150} y={186} rot={-30} color={g1} scale={0.8} />
          <Leaf x={150} y={190} rot={-150} color={g2} scale={0.8} />
        </>
      );
    case 2:
      return (
        <>
          <Path d="M150 214C150 190 150 170 150 152" stroke={g2} strokeWidth={6} strokeLinecap="round" fill="none" />
          <Leaf x={150} y={196} rot={-25} color={g1} />
          <Leaf x={150} y={190} rot={-155} color={g2} />
          <Leaf x={150} y={172} rot={-35} color={g2} />
          <Leaf x={150} y={166} rot={-145} color={g1} />
          <Leaf x={150} y={152} rot={-80} color={g1} scale={0.9} />
        </>
      );
    case 3:
      return (
        <>
          <Path
            d="M150 216C149 190 150 168 150 146"
            stroke="#7B5535"
            strokeWidth={9}
            strokeLinecap="round"
            fill="none"
          />
          <Canopy cx={150} cy={128} r={30} c1={g2} c2={g1} />
        </>
      );
    case 4:
      return (
        <>
          <Path
            d="M150 218C148 188 150 158 150 124"
            stroke="#7B5535"
            strokeWidth={12}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M150 168C138 160 130 152 126 142M150 156C162 148 170 140 172 130"
            stroke="#7B5535"
            strokeWidth={5}
            strokeLinecap="round"
            fill="none"
          />
          <Canopy cx={150} cy={100} r={44} c1={g2} c2={g1} />
        </>
      );
    default:
      return (
        <>
          <Path
            d="M150 218C147 186 150 150 150 112"
            stroke="#7B5535"
            strokeWidth={15}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M150 170C134 160 124 150 120 138M150 154C166 146 178 136 180 124"
            stroke="#7B5535"
            strokeWidth={7}
            strokeLinecap="round"
            fill="none"
          />
          <Canopy cx={150} cy={84} r={58} c1={g2} c2={g1} />
          {APPLES.map(([x, y]) => (
            <G key={`${x}-${y}`}>
              <Circle cx={x} cy={y} r={8} fill="#E0412B" />
              <Circle cx={x - 2.5} cy={y - 2.5} r={2.4} fill="rgba(255,255,255,0.55)" />
              <Path d={`M${x} ${y - 8}l2 -5`} stroke="#5A3A20" strokeWidth={2} strokeLinecap="round" />
            </G>
          ))}
        </>
      );
  }
}

interface PlantSceneProps {
  width: number;
  stage: PlantStage;
  mood: PlantMood;
  /** 0 to 1 while the button is held. Drives the watering can, the drops and the plant perking up. */
  hold?: Animated.Value;
  /** Turn off the swaying and pouring (reduce motion). */
  still?: boolean;
}

/** The garden picture: sky, soil, the plant for this stage, and a watering can while the button is held. */
export function PlantScene({ width, stage, mood, hold, still = false }: PlantSceneProps) {
  const k = width / VB_W;
  const height = VB_H * k;
  const sway = useRef(new Animated.Value(0)).current;
  const fall = useRef(new Animated.Value(0)).current;

  // Swaying (calm) or quivering (thirsty). The dead plant does not move.
  useEffect(() => {
    sway.setValue(0);
    if (still || mood === 'dead') return;
    const half = mood === 'thirsty' ? 380 : 1400;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(sway, { toValue: 1, duration: half, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(sway, { toValue: 0, duration: half, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [sway, still, mood]);

  // Water drops falling while the can pours.
  useEffect(() => {
    if (still || !hold) return;
    const loop = Animated.loop(
      Animated.timing(fall, { toValue: 1, duration: 900, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [fall, hold, still]);

  const none = useRef(new Animated.Value(0)).current;
  const progress = hold ?? none;
  const amp = mood === 'thirsty' ? 1 : 2.4;
  const rotate = sway.interpolate({ inputRange: [0, 1], outputRange: [`${-amp}deg`, `${amp}deg`] });
  const pivotY = PIVOT_Y * k - height / 2;
  const perk = progress.interpolate({ inputRange: [0, 0.2, 0.88, 1], outputRange: [1, 1, 1.05, 1.05] });

  // The can slides in, then tips its spout over the plant.
  const slideX = progress.interpolate({ inputRange: [0, 0.14], outputRange: [46 * k, 0], extrapolate: 'clamp' });
  const slideY = progress.interpolate({ inputRange: [0, 0.14], outputRange: [-24 * k, 0], extrapolate: 'clamp' });
  const canOpacity = progress.interpolate({
    inputRange: [0, 0.01, 0.08],
    outputRange: [0, 0, 1],
    extrapolate: 'clamp',
  });
  const tilt = progress.interpolate({
    inputRange: [0, 0.1, 0.26, 0.88, 1],
    outputRange: ['0deg', '0deg', '-22deg', '-24deg', '-24deg'],
  });
  const dropsOpacity = progress.interpolate({ inputRange: [0, 0.24, 0.28, 0.9, 1], outputRange: [0, 0, 1, 1, 0] });
  const canPx = 212 * k - width / 2;
  const canPy = 96 * k - height / 2;

  const sky = SKY[mood];
  const drops = useMemo(
    () =>
      [
        { x: 160, y: 128, o: 0 },
        { x: 154, y: 126, o: 0.33 },
        { x: 165, y: 130, o: 0.66 },
      ].map((d) => ({ ...d, phase: Animated.modulo(Animated.add(fall, d.o), 1) })),
    [fall],
  );

  return (
    <View style={{ width, height, borderRadius: 28, overflow: 'hidden' }}>
      <Svg width={width} height={height} viewBox={`0 0 ${VB_W} ${VB_H}`} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={sky[0]} />
            <Stop offset="1" stopColor={sky[1]} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={VB_W} height={VB_H} fill="url(#sky)" />
        <Circle cx={238} cy={54} r={30} fill={mood === 'dead' ? '#C9CCC8' : '#F7C948'} opacity={0.25} />
        <Circle cx={238} cy={54} r={22} fill={mood === 'dead' ? '#C9CCC8' : '#F7C948'} />
        <Ellipse cx={62} cy={62} rx={28} ry={10} fill="rgba(255,255,255,0.85)" />
        <Ellipse cx={82} cy={54} rx={20} ry={10} fill="rgba(255,255,255,0.85)" />
        <Ellipse cx={206} cy={112} rx={22} ry={8} fill="rgba(255,255,255,0.85)" />
        <Ellipse cx={150} cy={226} rx={104} ry={22} fill="#6E4A2F" />
        <Ellipse cx={150} cy={219} rx={100} ry={20} fill={SOIL} />
        <Ellipse cx={128} cy={216} rx={7} ry={2.6} fill="#A47649" />
        <Ellipse cx={176} cy={222} rx={9} ry={3} fill="#A47649" />
      </Svg>

      <Animated.View style={{ position: 'absolute', width, height, transform: [{ scale: perk }] }}>
        <Animated.View
          style={{ width, height, transform: [{ translateY: pivotY }, { rotate }, { translateY: -pivotY }] }}
        >
          <Svg width={width} height={height} viewBox={`0 0 ${VB_W} ${VB_H}`}>
            <PlantShapes stage={stage} mood={mood} />
          </Svg>
        </Animated.View>
      </Animated.View>

      {hold && !still ? (
        <>
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              width,
              height,
              opacity: canOpacity,
              transform: [{ translateX: slideX }, { translateY: slideY }],
            }}
          >
            <Animated.View
              style={{
                width,
                height,
                transform: [
                  { translateX: canPx },
                  { translateY: canPy },
                  { rotate: tilt },
                  { translateX: -canPx },
                  { translateY: -canPy },
                ],
              }}
            >
              <Svg width={width} height={height} viewBox={`0 0 ${VB_W} ${VB_H}`}>
                <G transform="translate(212 96) scale(-1 1)">
                  <Rect x={0} y={0} width={38} height={26} rx={6} fill="#4A9BD6" />
                  <Path d="M38 8l20 -8v10l-20 8z" fill="#3A84BE" />
                  <Path d="M-2 4c-10 0 -10 16 0 16" stroke="#3A84BE" strokeWidth={4} fill="none" />
                  <Rect x={4} y={4} width={30} height={5} rx={2.5} fill="rgba(255,255,255,0.3)" />
                </G>
              </Svg>
            </Animated.View>
          </Animated.View>
          <Animated.View pointerEvents="none" style={{ position: 'absolute', width, height, opacity: dropsOpacity }}>
            {drops.map((d) => {
              const phase = d.phase;
              return (
                <Animated.View
                  key={d.x}
                  style={{
                    position: 'absolute',
                    left: d.x * k - 4 * k,
                    top: d.y * k,
                    opacity: phase.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }),
                    transform: [{ translateY: phase.interpolate({ inputRange: [0, 1], outputRange: [0, 26 * k] }) }],
                  }}
                >
                  <Svg width={8 * k} height={12 * k} viewBox="0 0 8 12">
                    <Path d="M4 0c2 3 4 5 4 8a4 4 0 0 1-8 0c0-3 2-5 4-8z" fill="#7CC4F0" />
                  </Svg>
                </Animated.View>
              );
            })}
          </Animated.View>
        </>
      ) : null}
    </View>
  );
}
