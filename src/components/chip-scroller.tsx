import { Children, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ScrollView,
  View,
  type LayoutChangeEvent,
  type ScrollViewInstance,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';

interface ChipScrollerProps {
  children: ReactNode;
  /** Index of the selected chip. It is scrolled into view when it changes. */
  selectedIndex?: number;
  /** Side padding of the screen. The row runs edge to edge and lines up with the content. */
  bleed?: number;
  /** Colour behind the row, for the fade on the right edge (default: the screen background). */
  fadeColor?: string;
}

/** One line of chips that slides sideways. A soft fade on the right edge hints that there is more. */
export function ChipScroller({ children, selectedIndex = -1, bleed = 20, fadeColor }: ChipScrollerProps) {
  const theme = useTheme();
  const scroller = useRef<ScrollViewInstance>(null);
  const xs = useRef<number[]>([]);
  const [atEnd, setAtEnd] = useState(false);
  const [sizes, setSizes] = useState({ view: 0, content: 0 });

  useEffect(() => {
    const x = xs.current[selectedIndex];
    if (x !== undefined) scroller.current?.scrollTo({ x: Math.max(0, x - bleed), animated: true });
  }, [selectedIndex, bleed]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    setAtEnd(contentOffset.x + layoutMeasurement.width >= contentSize.width - 8);
  };
  const overflowing = sizes.content > sizes.view + 4;

  return (
    <View style={{ marginHorizontal: -bleed }}>
      <ScrollView
        ref={scroller}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onScroll={onScroll}
        scrollEventThrottle={32}
        onLayout={(e: LayoutChangeEvent) => setSizes((s) => ({ ...s, view: e.nativeEvent.layout.width }))}
        onContentSizeChange={(w) => setSizes((s) => ({ ...s, content: w }))}
        contentContainerStyle={{ paddingHorizontal: bleed, gap: 8 }}
      >
        {Children.toArray(children).map((child, i) => (
          <View key={i} onLayout={(e) => (xs.current[i] = e.nativeEvent.layout.x)}>
            {child}
          </View>
        ))}
      </ScrollView>
      {overflowing && !atEnd ? (
        <View pointerEvents="none" style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 44 }}>
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="chipFade" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={fadeColor ?? theme.bg} stopOpacity={0} />
                <Stop offset="0.85" stopColor={fadeColor ?? theme.bg} stopOpacity={1} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#chipFade)" />
          </Svg>
        </View>
      ) : null}
    </View>
  );
}
