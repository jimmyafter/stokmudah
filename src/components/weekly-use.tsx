import { View } from 'react-native';

import { BarChart } from '@/components/charts/bar-chart';
import { Card } from '@/components/card';
import { Text } from '@/components/text';
import { useInventory } from '@/store/inventory';
import { summarizeUsage } from '@/lib/usage';
import { unitPlural } from '@/lib/units';
import type { Item } from '@/types';

/** "How fast do we use this?" Four weeks of packs used, plus a runs-out estimate. */
export function WeeklyUse({ item }: { item: Item }) {
  const { t, usage } = useInventory();
  const s = summarizeUsage(item, usage);
  const bars = [
    { label: t('use.w3'), value: s.weeks[0] },
    { label: t('use.w2'), value: s.weeks[1] },
    { label: t('use.w1'), value: s.weeks[2] },
    { label: t('use.now'), value: s.weeks[3] },
  ];
  return (
    <Card style={{ gap: 8 }}>
      <Text variant="h3">{t('use.title')}</Text>
      {s.hasAny ? (
        <BarChart bars={bars} description={t('use.title')} />
      ) : (
        <Text variant="small" color="textMuted">
          {t('use.empty')}
        </Text>
      )}
      {s.perWeek !== null ? (
        <View style={{ gap: 2 }}>
          <Text variant="small" color="textSoft">
            {t('use.avg', { n: s.perWeek.toFixed(1), unit: unitPlural(t, item.unit) })}
          </Text>
          {s.daysLeft !== null ? (
            <Text variant="small" color="textSoft">
              {t('use.runsOut', { days: s.daysLeft })}
            </Text>
          ) : null}
        </View>
      ) : s.hasAny ? (
        <Text variant="tiny" color="textMuted">
          {t('use.notEnough')}
        </Text>
      ) : null}
      {s.thrown > 0 ? (
        <Text variant="tiny" color="textMuted">
          {t('use.thrown', { n: s.thrown })}
        </Text>
      ) : null}
    </Card>
  );
}
