import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName =
  | 'home'
  | 'stock'
  | 'shop'
  | 'insights'
  | 'camera'
  | 'back'
  | 'close'
  | 'plus'
  | 'search'
  | 'chat'
  | 'user'
  | 'check'
  | 'calendar'
  | 'trash'
  | 'edit'
  | 'updown'
  | 'chevron-up'
  | 'chevron-down'
  | 'chevron-right'
  | 'sprout'
  | 'sparkle'
  | 'alert'
  | 'bulb'
  | 'flame'
  | 'drop'
  | 'clock'
  | 'tree';

interface IconProps {
  name: IconName;
  color: string;
  size?: number;
  strokeWidth?: number;
}

export function Icon({ name, color, size = 24, strokeWidth = 1.9 }: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {glyph(name)}
    </Svg>
  );
}

function glyph(name: IconName) {
  switch (name) {
    case 'home':
      return <Path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />;
    case 'stock':
      return (
        <>
          <Path d="M3 7l9-4 9 4v10l-9 4-9-4z" />
          <Path d="M3 7l9 4 9-4M12 11v10" />
        </>
      );
    case 'shop':
      return (
        <>
          <Circle cx="9" cy="20" r="1.5" />
          <Circle cx="18" cy="20" r="1.5" />
          <Path d="M2 3h3l2.5 12h11l2-8H6" />
        </>
      );
    case 'insights':
      return <Path d="M4 20v-8M10 20V5M16 20v-11M21 20H3" />;
    case 'camera':
      return (
        <>
          <Path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
          <Circle cx="12" cy="13" r="4" />
        </>
      );
    case 'chevron-up':
      return <Path d="M6 15l6-6 6 6" />;
    case 'chevron-down':
      return <Path d="M6 9l6 6 6-6" />;
    case 'chevron-right':
      return <Path d="M9 6l6 6-6 6" />;
    case 'alert':
      return (
        <>
          <Path d="M12 9v4M12 17h.01" />
          <Path d="M10.3 3.9L2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
        </>
      );
    case 'bulb':
      return (
        <>
          <Path d="M9 18h6M10 21h4" />
          <Path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z" />
        </>
      );
    case 'sparkle':
      return (
        <>
          <Path d="M12 2l1.9 5.6L19.5 9.5l-5.6 1.9L12 17l-1.9-5.6L4.5 9.5l5.6-1.9z" />
          <Path d="M19 15l.9 2.6 2.6.9-2.6.9L19 22l-.9-2.6-2.6-.9 2.6-.9z" />
        </>
      );
    case 'sprout':
      return (
        <>
          <Path d="M12 21v-8" />
          <Path d="M12 13c0-4 3-6 7-6 0 4-3 6-7 6z" />
          <Path d="M12 15c0-3-2-5-6-5 0 3 2 5 6 5z" />
        </>
      );
    case 'drop':
      return <Path d="M12 3c3.5 4.5 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 2.5-6.5 6-11z" />;
    case 'clock':
      return (
        <>
          <Circle cx="12" cy="12" r="9" />
          <Path d="M12 7v5l3 2" />
        </>
      );
    case 'flame':
      return <Path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />;
    case 'tree':
      return (
        <>
          <Circle cx="12" cy="9" r="6" />
          <Path d="M12 15v6" />
        </>
      );
    case 'back':
      return <Path d="M15 5l-7 7 7 7" />;
    case 'close':
      return <Path d="M6 6l12 12M18 6L6 18" />;
    case 'plus':
      return <Path d="M12 5v14M5 12h14" />;
    case 'search':
      return (
        <>
          <Circle cx="11" cy="11" r="7" />
          <Path d="M20 20l-4-4" />
        </>
      );
    case 'chat':
      return <Path d="M21 12a9 9 0 0 1-13.4 7.8L3 21l1.3-4.4A9 9 0 1 1 21 12z" />;
    case 'user':
      return (
        <>
          <Circle cx="12" cy="8" r="4" />
          <Path d="M4 21c1-4 4-6 8-6s7 2 8 6" />
        </>
      );
    case 'check':
      return <Path d="M5 12.5l4.5 4.5L19 7.5" />;
    case 'calendar':
      return (
        <>
          <Rect x="3" y="5" width="18" height="16" rx="2" />
          <Path d="M3 10h18M8 3v4M16 3v4" />
        </>
      );
    case 'updown':
      // Two thin arrows: one up, one down.
      return <Path d="M8 20V4M4 8l4-4 4 4M16 4v16M12 16l4 4 4-4" />;
    case 'edit':
      return <Path d="M4 20h4L19 9l-4-4L4 16z" />;
    case 'trash':
      return <Path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />;
  }
}
