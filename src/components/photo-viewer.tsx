import { Image, Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icons';
import { Text } from '@/components/text';
import { useInventory } from '@/store/inventory';

interface PhotoViewerProps {
  /** Large picture if there is one, otherwise the thumbnail. */
  uri?: string;
  title: string;
  onClose: () => void;
}

/** Full-screen view of an item photo. Tap anywhere, or the close button, to dismiss. */
export function PhotoViewer({ uri, title, onClose }: PhotoViewerProps) {
  const insets = useSafeAreaInsets();
  const { t } = useInventory();
  return (
    <Modal visible={!!uri} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.close')}
        onPress={onClose}
        style={{ flex: 1, backgroundColor: 'rgba(8,16,12,0.94)', alignItems: 'center', justifyContent: 'center' }}>
        {uri ? (
          <Image source={{ uri }} resizeMode="contain" accessibilityIgnoresInvertColors style={{ width: '100%', height: '70%' }} />
        ) : null}
        <View style={{ position: 'absolute', top: insets.top + 12, left: 20, right: 20, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text variant="h3" numberOfLines={1} style={{ flex: 1, color: '#FFFFFF' }}>
            {title}
          </Text>
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="close" color="#FFFFFF" size={22} strokeWidth={2} />
          </View>
        </View>
      </Pressable>
    </Modal>
  );
}
