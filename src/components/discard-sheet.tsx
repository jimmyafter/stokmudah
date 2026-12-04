import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Icon } from '@/components/icons';
import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';
import { useInventory } from '@/store/inventory';

interface DiscardSheetProps {
  visible: boolean;
  /** Stay on the form. Also runs when the sheet is dismissed (tap outside, Android back). */
  onKeep: () => void;
  onDiscard: () => void;
}

/** Asks before throwing away a half-filled Add item form. The safe choice is the big green button. */
export function DiscardSheet({ visible, onKeep, onDiscard }: DiscardSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useInventory();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onKeep} statusBarTranslucent>
      <Pressable
        accessibilityLabel={t('add.keepEditing')}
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
                backgroundColor: theme.amberSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name="alert" color={theme.amberText} size={22} />
            </View>
            <Text variant="h2" style={{ flex: 1 }}>
              {t('add.discardTitle')}
            </Text>
          </View>
          <Text variant="body" color="textMuted" style={{ marginTop: 6, marginBottom: 14 }}>
            {t('add.discardBody')}
          </Text>
          <Button label={t('add.keepEditing')} onPress={onKeep} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('add.discard')}
            onPress={onDiscard}
            style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text variant="h3" weight={800} style={{ color: theme.red, fontSize: 15 }}>
              {t('add.discard')}
            </Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
