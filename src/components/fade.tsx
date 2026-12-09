import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

/** Opacity from the top (clear) to the bottom (almost solid). Eased, so there is no visible edge. */
const STOPS = [0, 0.04, 0.14, 0.3, 0.52, 0.74, 0.9, 0.96];

/** A smooth fade from transparent to `color`, top to bottom. Fill its parent (give the parent a height). */
export function Fade({ color, id }: { color: string; id: string }) {
  return (
    <Svg width="100%" height="100%" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          {STOPS.map((opacity, i) => (
            <Stop key={i} offset={i / (STOPS.length - 1)} stopColor={color} stopOpacity={opacity} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}
