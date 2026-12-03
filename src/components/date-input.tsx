import { useRef, useState } from 'react';
import { Text as RNText, TextInput, View } from 'react-native';

import { Icon } from '@/components/icons';
import { useRevealOnFocus, type Measurable } from '@/components/screen';
import { Text } from '@/components/text';
import { fontFor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { maskDateInput, parseUserDate } from '@/lib/dates';
import { useInventory } from '@/store/inventory';

interface DateInputProps {
  /** The text in the box, DD/MM/YYYY. The parent turns it into a date with parseUserDate. */
  text: string;
  onChangeText: (text: string) => void;
  label: string;
}

/** Type a date by hand. Slashes are added for you, and a date that does not exist is flagged. */
export function DateInput({ text, onChangeText, label }: DateInputProps) {
  const theme = useTheme();
  const { t } = useInventory();
  const [focused, setFocused] = useState(false);
  const box = useRef<Measurable | null>(null);
  const reveal = useRevealOnFocus();
  const guide = t('date.placeholder');
  const inputText = {
    fontFamily: fontFor(700),
    fontSize: 16,
    lineHeight: 22,
    height: 22,
    includeFontPadding: false,
  } as const;
  const invalid = text.length === 10 && parseUserDate(text) === null;
  return (
    <View style={{ gap: 4 }}>
      <View
        ref={(el) => {
          box.current = el;
        }}
        style={{
          minHeight: 52,
          paddingHorizontal: 14,
          borderRadius: 20,
          borderWidth: 1.5,
          borderColor: invalid ? theme.red : focused ? theme.primary : 'transparent',
          backgroundColor: theme.surface,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <Icon name="calendar" color={theme.textMuted} size={20} />
        <View style={{ flex: 1, height: 22, justifyContent: 'center' }}>
          {/* The DD/MM/YYYY guide stays behind your numbers: typed part dark, the rest faded. */}
          <RNText
            accessible={false}
            importantForAccessibility="no-hide-descendants"
            numberOfLines={1}
            style={[inputText, { position: 'absolute', left: 0, right: 0, color: theme.text }]}
          >
            {text}
            <RNText style={{ color: theme.textMuted, opacity: 0.55 }}>{guide.slice(text.length)}</RNText>
          </RNText>
          <TextInput
            value={text}
            onChangeText={(value) => onChangeText(maskDateInput(value, value.length >= text.length))}
            onFocus={() => {
              setFocused(true);
              reveal(box.current);
            }}
            onBlur={() => setFocused(false)}
            keyboardType="number-pad"
            maxLength={10}
            accessibilityLabel={label}
            accessibilityHint={guide}
            cursorColor={theme.primary}
            selectionColor={theme.primary}
            style={[inputText, { color: 'transparent', padding: 0 }]}
          />
        </View>
      </View>
      {invalid ? (
        <Text variant="tiny" color="redText">
          {t('date.invalid')}
        </Text>
      ) : null}
    </View>
  );
}
