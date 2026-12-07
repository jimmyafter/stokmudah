import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Icon } from '@/components/icons';
import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';

interface Recipient {
  id: string;
  name: string;
}

interface SendToSheetProps {
  visible: boolean;
  title: string;
  hint: string;
  recipients: Recipient[];
  selected: (id: string) => boolean;
  onToggle: (id: string) => void;
  emptyText: string;
  /** Opens WhatsApp's own picker, where you can choose any contact or group. */
  chooseLabel: string;
  onChoose: () => void;
  doneLabel: string;
  onClose: () => void;
}

/** Pick who gets the shopping list on WhatsApp: saved people (ticked) or anyone, chosen inside WhatsApp. */
export function SendToSheet({
  visible,
  title,
  hint,
  recipients,
  selected,
  onToggle,
  emptyText,
  chooseLabel,
  onChoose,
  doneLabel,
  onClose,
}: SendToSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable
        accessibilityLabel={doneLabel}
        onPress={onClose}
        style={{ flex: 1, backgroundColor: 'rgba(15,30,25,0.45)', justifyContent: 'flex-end' }}>
        <Pressable
          onPress={() => {}}
          style={{
            backgroundColor: theme.surface,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            paddingHorizontal: 20,
            paddingTop: 10,
            paddingBottom: Math.max(insets.bottom, 16) + 8,
            gap: 2,
          }}>
          <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: theme.border, alignSelf: 'center', marginBottom: 10 }} />
          <Text variant="h2">{title}</Text>
          <Text variant="small" color="textMuted" style={{ marginBottom: 6 }}>
            {hint}
          </Text>

          {recipients.length === 0 ? (
            <Text variant="small" color="textMuted" style={{ paddingVertical: 10 }}>
              {emptyText}
            </Text>
          ) : (
            recipients.map((r) => {
              const on = selected(r.id);
              return (
                <Pressable
                  key={r.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={r.name}
                  onPress={() => onToggle(r.id)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 }}>
                  <View
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 12,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: on ? theme.primary : 'transparent',
                      borderWidth: on ? 0 : 2,
                      borderColor: theme.border,
                    }}>
                    {on ? <Icon name="check" color={theme.onPrimary} size={15} strokeWidth={3} /> : null}
                  </View>
                  <Text variant="h3">{r.name}</Text>
                </Pressable>
              );
            })
          )}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={chooseLabel}
            onPress={onChoose}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 }}>
            <View style={{ width: 24, alignItems: 'center' }}>
              <Icon name="chat" color={theme.primaryDark} size={20} strokeWidth={2} />
            </View>
            <Text variant="h3" color="primaryDark">
              {chooseLabel}
            </Text>
          </Pressable>

          <Button label={doneLabel} onPress={onClose} style={{ marginTop: 8 }} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}
