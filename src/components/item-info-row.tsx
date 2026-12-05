import { View } from 'react-native';

import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';
import { levelLabel } from '@/i18n';
import { isCountedWhole, unitPlural, unitSingular } from '@/lib/units';
import { unitsLeft } from '@/lib/stock';
import { useInventory } from '@/store/inventory';
import type { Item } from '@/types';

/**
 * What the item has now: plain text, no boxes, because it is information and not something to tap.
 * "Current packs" is what the Update panel below changes.
 */
export function ItemInfoRow({ item }: { item: Item }) {
  const theme = useTheme();
  const { t } = useInventory();
  const whole = isCountedWhole(item.unit);
  const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
  const current = t('item.current', { unit: unitPlural(t, item.unit).toLowerCase() });
  const columns = [
    ...(whole ? [] : [{ label: cap(t('item.open', { unit: unitSingular(t, item.unit).toLowerCase() })), value: levelLabel(t, item.level) }]),
    { label: cap(current), value: String(item.quantity) },
    { label: t('item.unitsLeft'), value: unitsLeft(item).toFixed(1) },
  ];
  return (
    <View style={{ flexDirection: 'row' }}>
      {columns.map((c, i) => (
        <View
          key={c.label}
          style={{
            flex: 1,
            gap: 2,
            paddingLeft: i === 0 ? 0 : 14,
            borderLeftWidth: i === 0 ? 0 : 1.5,
            borderLeftColor: theme.border,
          }}>
          <Text variant="tiny" color="textMuted">
            {c.label}
          </Text>
          <Text weight={800} style={{ fontSize: 22, lineHeight: 28 }}>
            {c.value}
          </Text>
        </View>
      ))}
    </View>
  );
}
