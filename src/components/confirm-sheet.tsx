import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Icon, type IconName } from '@/components/icons';
import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';

interface ConfirmSheetProps {
  visible: boolean;
  icon?: IconName;
  /** amber for "you may lose your typing", red for "this removes something". */
  tone?: 'amber' | 'red';
  title: string;
  body: string;
  /** The safe choice, shown as the big green button. */
  keepLabel: string;
  /** The risky choice, shown as plain red text under it. */
  confirmLabel: string;
  /** Also runs when the sheet is dismissed (tap outside, Android back). */
  onKeep: () => void;
  onConfirm: () => void;
}

/** Asks before something that cannot be undone, such as discarding a form or deleting an item. */
export function ConfirmSheet({
  visible,
  icon = 'alert',
  tone = 'amber',
  title,
  body,
  keepLabel,
  confirmLabel,
  onKeep,
  onConfirm,
}: ConfirmSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onKeep} statusBarTranslucent>
      <Pressable
        accessibilityLabel={keepLabel}
        onPress={onKeep}
        style={{ flex: 1, backgroundColor: 'rgba(15,30,25,0.45)', justifyContent: 'flex-end' }}
      >
        <Pressable
          onPress={() => {}}
          style={{
            backgroundColor: theme.surface,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            paddingHorizontal: 20,
            paddingTop: 10,
            paddingBottom: Math.max(insets.bottom, 16) + 8,
            gap: 6,
          }}
        >
          <View
            style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: theme.border, alignSelf: 'center', marginBottom: 8 }}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                backgroundColor: tone === 'red' ? theme.redSoft : theme.amberSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name={icon} color={tone === 'red' ? theme.redText : theme.amberText} size={22} />
            </View>
            <Text variant="h2" style={{ flex: 1 }}>
              {title}
            </Text>
          </View>
          <Text variant="body" color="textMuted" style={{ marginTop: 6, marginBottom: 14 }}>
            {body}
          </Text>
          <Button label={keepLabel} onPress={onKeep} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={confirmLabel}
            onPress={onConfirm}
            style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text variant="h3" weight={800} style={{ color: theme.red, fontSize: 15 }}>
              {confirmLabel}
            </Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
