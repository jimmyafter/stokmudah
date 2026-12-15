import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Icon } from '@/components/icons';
import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';

interface AiNoticeSheetProps {
  visible: boolean;
  title: string;
  body: string;
  okLabel: string;
  cancelLabel: string;
  onOk: () => void;
  onCancel: () => void;
}

/** Shown once, before the first AI scan, so people know the photo leaves the phone to be read. */
export function AiNoticeSheet({ visible, title, body, okLabel, cancelLabel, onOk, onCancel }: AiNoticeSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel} statusBarTranslucent>
      <Pressable
        accessibilityLabel={cancelLabel}
        onPress={onCancel}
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
            gap: 6,
          }}>
          <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: theme.border, alignSelf: 'center', marginBottom: 8 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: theme.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="sparkle" color={theme.primaryDark} size={22} />
            </View>
            <Text variant="h2" style={{ flex: 1 }}>
              {title}
            </Text>
          </View>
          <Text variant="body" color="textMuted" style={{ marginTop: 6, marginBottom: 14 }}>
            {body}
          </Text>
          <Button label={okLabel} onPress={onOk} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={cancelLabel}
            onPress={onCancel}
            style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
            <Text variant="h3" weight={800} style={{ color: theme.textMuted, fontSize: 15 }}>
              {cancelLabel}
            </Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
