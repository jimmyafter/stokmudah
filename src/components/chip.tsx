import { Pressable, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  /** A small coloured dot before the label, used by the status chips. */
  dot?: string;
}

export function Chip({ label, selected, onPress, disabled, dot }: ChipProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{
        minHeight: 40,
        paddingHorizontal: 16,
        borderRadius: Radius.pill,
        flexDirection: 'row',
        gap: 8,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: selected ? theme.primary : theme.surface,
        borderWidth: selected ? 0 : 1,
        borderColor: theme.border,
        opacity: disabled ? 0.45 : 1,
      }}>
      {dot ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot }} /> : null}
      <Text variant="small" weight={selected ? 700 : 600} style={{ color: selected ? theme.onPrimary : theme.textSoft }}>
        {label}
      </Text>
    </Pressable>
  );
}
