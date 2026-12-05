import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';

import { ItemInfoRow } from '@/components/item-info-row';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { useToast } from '@/components/toast';
import { UpdateStock } from '@/components/update-stock';
import { UsedAnimation } from '@/components/used-animation';
import { placeName } from '@/lib/places';
import { unitPlural, unitSingular } from '@/lib/units';
import { useInventory } from '@/store/inventory';

/**
 * Update stock. It is its own full-height sheet, opened from the item sheet, so the whole panel
 * is visible without scrolling. The sheet can still be dragged down; with unsaved changes it asks first.
 */
export default function UpdateScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { items, t, settings } = useInventory();
  const toast = useToast();
  const item = items.find((candidate) => candidate.id === id);
  const [animCount, setAnimCount] = useState<number | null>(null);
  // The Undo message for the packs just used. It shows once the animation ends.
  const afterAnim = useRef<{ message: string; undo: () => void } | null>(null);

  if (!item) {
    return (
      <Screen insetTop={false} contentStyle={{ paddingTop: 28 }}>
        <Text variant="body" color="textMuted">
          {t('item.notFound')}
        </Text>
      </Screen>
    );
  }

  return (
    <>
      <UpdateStock
        item={item}
        onClose={() => router.back()}
        header={
          <>
            <View style={{ gap: 3 }}>
              <Text variant="title" style={{ fontSize: 24, lineHeight: 30 }}>
                {item.name}
              </Text>
              <Text variant="small" color="textMuted">
                {t(`cat.${item.category}` as const)} · {placeName(t, settings.places, item.location)}
              </Text>
            </View>
            <ItemInfoRow item={item} />
          </>
        }
        onUsed={(count, undo) => {
          afterAnim.current = undo
            ? { undo, message: t('toast.used', { name: item.name, n: count, qty: Math.max(0, item.quantity - count) }) }
            : null;
          setAnimCount(count);
        }}
      />
      <UsedAnimation
        visible={animCount !== null}
        kind="used"
        count={animCount ?? 1}
        unit={(animCount === 1 ? unitSingular(t, item.unit) : unitPlural(t, item.unit)).toLowerCase()}
        onDone={() => {
          setAnimCount(null);
          const pending = afterAnim.current;
          afterAnim.current = null;
          router.back();
          if (pending) toast.show({ message: pending.message, actionLabel: t('toast.undo'), onAction: pending.undo });
        }}
      />
    </>
  );
}
