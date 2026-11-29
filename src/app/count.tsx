import { placeName } from '@/lib/places';
import { isCountedWhole, unitPlural } from '@/lib/units';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
import { Header } from '@/components/header';
import { LevelSlider } from '@/components/level-slider';
import { Screen } from '@/components/screen';
import { Stepper } from '@/components/stepper';
import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';
import { levelLabel } from '@/i18n';
import { unitsLeft } from '@/lib/stock';
import { useInventory } from '@/store/inventory';
import type { Item } from '@/types';

type Method = 'level' | 'number';

interface Difference {
  name: string;
  estimate: number;
  counted: number;
}

export default function CountScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { items, t, settings, countItem } = useInventory();

  const queue = useMemo<Item[]>(() => {
    if (id) return items.filter((item) => item.id === id);
    return [...items].sort((a, b) => a.location.localeCompare(b.location));
    // The queue is fixed when the screen opens, so edits made while counting do not reorder it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const [index, setIndex] = useState(0);
  const [method, setMethod] = useState<Method>('level');
  const [quantity, setQuantity] = useState<number | null>(null);
  const [level, setLevel] = useState<number | null>(null);
  const [differences, setDifferences] = useState<Difference[]>([]);
  const [updated, setUpdated] = useState(0);
  /** Items where the count found more packs than the batches knew about. */
  const [undated, setUndated] = useState<{ name: string; n: number }[]>([]);

  const current = queue[index];
  const finished = index >= queue.length;

  if (queue.length === 0) {
    return (
      <Screen insetBottom>
        <Header title={t('count.title')} />
        <Text variant="body" color="textMuted">
          {t('count.nothing')}
        </Text>
      </Screen>
    );
  }

  if (finished) {
    return (
      <Screen
        insetBottom
        footer={<Button label={t('count.finish')} onPress={() => router.back()} />}>
        <Header title={t('count.summaryTitle')} />
        <Text variant="body" color="textMuted">
          {t('count.summaryBody', { n: updated })}
        </Text>
        {undated.length > 0 ? (
          <>
            <Text variant="h2" style={{ marginTop: 8 }}>
              {t('count.undatedTitle')}
            </Text>
            <Text variant="small" color="textMuted">
              {t('count.undatedBody')}
            </Text>
            {undated.map((u) => (
              <Card key={u.name} style={{ paddingVertical: 10 }}>
                <Text variant="h3">{u.name}</Text>
                <Text variant="small" color="textMuted">
                  {t('count.undatedLine', { n: u.n })}
                </Text>
              </Card>
            ))}
          </>
        ) : null}
        {differences.length > 0 ? (
          <>
            <Text variant="h2" style={{ marginTop: 8 }}>
              {t('count.differences')}
            </Text>
            {differences.map((d) => (
              <Card key={d.name} style={{ paddingVertical: 10 }}>
                <Text variant="h3">{d.name}</Text>
                <Text variant="small" color="textMuted">
                  {d.estimate.toFixed(1)} → {d.counted.toFixed(1)}
                </Text>
              </Card>
            ))}
          </>
        ) : null}
      </Screen>
    );
  }

  const whole = isCountedWhole(current.unit);
  const mode: Method = whole ? 'number' : method;
  const shownQuantity = quantity ?? current.quantity;
  const shownLevel = level ?? current.level;
  const estimate = unitsLeft(current);

  function advance() {
    setIndex((i) => i + 1);
    setQuantity(null);
    setLevel(null);
  }

  function apply() {
    let next: { quantity: number; level: number };
    if (mode === 'number') {
      next = { quantity: shownQuantity, level: current.level };
    } else {
      next = { quantity: shownQuantity, level: shownLevel };
    }
    const added = countItem(current.id, next.quantity, next.level);
    // Only worth mentioning for items that do carry expiry dates.
    if (added > 0 && current.batches.some((b) => b.expiry)) setUndated((list) => [...list, { name: current.name, n: added }]);
    setUpdated((n) => n + 1);
    const counted = unitsLeft({ ...current, ...next });
    if (estimate - counted > 0.5) {
      setDifferences((list) => [...list, { name: current.name, estimate, counted }]);
    }
    advance();
  }

  return (
    <Screen
      insetBottom
      footer={
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Button label={t('common.skip')} variant="secondary" style={{ flex: 1 }} onPress={advance} />
          <Button label={t('common.next')} style={{ flex: 2 }} onPress={apply} />
        </View>
      }>
      <Header title={t('count.title')} />
      <Text variant="small" weight={700} color="textMuted">
        {t('count.progress', { current: index + 1, total: queue.length })} · {placeName(t, settings.places, current.location)}
      </Text>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: theme.track }}>
        <View
          style={{
            width: `${Math.round(((index + 1) / queue.length) * 100)}%`,
            height: 6,
            borderRadius: 3,
            backgroundColor: theme.primary,
          }}
        />
      </View>

      <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 20 }}>
        <Text variant="title" style={{ fontSize: 22, textAlign: 'center' }}>
          {current.name}
        </Text>
        <Text variant="small" color="textMuted">
          {mode === 'level' ? t('count.howMuch') : t('count.howMany')}
        </Text>
        <Text weight={800} style={{ fontSize: 28, marginTop: 6 }}>
          {mode === 'level' ? levelLabel(t, shownLevel) : shownQuantity}
        </Text>
      </Card>

      {whole ? null : (
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Chip label={t('count.level')} selected={mode === 'level'} onPress={() => setMethod('level')} />
        <Chip label={t('count.number')} selected={mode === 'number'} onPress={() => setMethod('number')} />
      </View>
      )}

      {mode === 'level' ? (
        <View style={{ gap: 12 }}>
          <LevelSlider level={shownLevel} onChange={setLevel} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text variant="h3">{t('count.howMany')}</Text>
            <Stepper value={shownQuantity} onChange={setQuantity} decreaseLabel={`${unitPlural(t, current.unit)} −`} increaseLabel={`${unitPlural(t, current.unit)} +`} />
          </View>
        </View>
      ) : null}

      {mode === 'number' ? (
        <View style={{ alignItems: 'center', paddingVertical: 8 }}>
          <Stepper value={shownQuantity} onChange={setQuantity} decreaseLabel={`${unitPlural(t, current.unit)} −`} increaseLabel={`${unitPlural(t, current.unit)} +`} />
        </View>
      ) : null}
    </Screen>
  );
}
