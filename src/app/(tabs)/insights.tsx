import { router } from 'expo-router';
import LottieView from 'lottie-react-native';
import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Pressable, View } from 'react-native';

import { BarChart } from '@/components/charts/bar-chart';
import { Donut } from '@/components/charts/donut';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Icon } from '@/components/icons';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { sampleSpend } from '@/data/sample';
import { useTheme } from '@/hooks/use-theme';
import { summarizeSpend } from '@/lib/insights';
import { useInventory } from '@/store/inventory';

/** What the screen draws, whether it is the person's own numbers or the example. */
interface View6 {
  monthName: string;
  previousName: string;
  current: number;
  previous: number;
  bars: { label: string; value: number }[];
  byCategory: { category: 'fresh' | 'pantry' | 'household' | 'toiletries'; total: number }[];
  thrown: { packs: number; value: number };
  note?: string;
}

export default function InsightsScreen() {
  const theme = useTheme();
  const { t, language, purchases, usage, items } = useInventory();
  const [example, setExample] = useState(false);
  const [motion, setMotion] = useState(true);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => live && setMotion(!reduced));
    return () => {
      live = false;
    };
  }, []);

  const colors = [theme.green, theme.amber, theme.blue, theme.rose];
  const locale = language === 'ms' ? 'ms-MY' : 'en-MY';
  const summary = useMemo(() => summarizeSpend(purchases, usage, items), [purchases, usage, items]);

  const mine: View6 = {
    monthName: summary.months[5].date.toLocaleDateString(locale, { month: 'long' }),
    previousName: summary.months[4].date.toLocaleDateString(locale, { month: 'long' }),
    current: summary.current,
    previous: summary.previous,
    bars: summary.months.map((m) => ({ label: m.date.toLocaleDateString(locale, { month: 'short' }), value: m.total })),
    byCategory: summary.byCategory,
    thrown: summary.thrown,
    note:
      summary.unpricedThisMonth > 0
        ? t('insights.noPrice', { n: summary.purchasesThisMonth, m: summary.unpricedThisMonth })
        : undefined,
  };
  const sample: View6 = {
    monthName: t('insights.sampleMonth'),
    previousName: t('insights.samplePrevious'),
    current: sampleSpend.months[5].total,
    previous: sampleSpend.months[4].total,
    bars: sampleSpend.months.map((m) => ({ label: m.label, value: m.total })),
    byCategory: [...sampleSpend.byCategory],
    thrown: { packs: sampleSpend.thrownAway.items, value: sampleSpend.thrownAway.value },
  };

  // Nothing recorded yet: a friendly empty state, with a way to see what the screen will look like.
  if (!summary.hasAny && !example) {
    return (
      <Screen tabBar>
        <Text variant="title">{t('insights.title')}</Text>
        <Card style={{ alignItems: 'center', gap: 10, paddingVertical: 24 }}>
          <View style={{ width: 94, height: 142, overflow: 'hidden' }}>
            <LottieView
              source={require('../../../assets/animations/potato.json')}
              autoPlay={motion}
              loop
              progress={motion ? undefined : 0}
              style={{ position: 'absolute', left: -91, top: -62, width: 280, height: 280 }}
            />
          </View>
          <Text variant="h2">{t('insights.emptyTitle')}</Text>
          <Text variant="body" color="textMuted" style={{ textAlign: 'center' }}>
            {t('insights.emptyBody')}
          </Text>
          <View style={{ alignSelf: 'stretch', marginTop: 6 }}>
            <Button
              label={t('home.addItem')}
              icon={<Icon name="plus" color={theme.onPrimary} size={20} strokeWidth={2.4} />}
              onPress={() => router.push('/camera')}
            />
          </View>
          <Pressable accessibilityRole="button" onPress={() => setExample(true)} hitSlop={10} style={{ paddingVertical: 6 }}>
            <Text weight={800} color="primaryDark" style={{ textDecorationLine: 'underline' }}>
              {t('insights.seeExample')}
            </Text>
          </Pressable>
        </Card>
        <Text variant="tiny" color="textMuted">
          {t('insights.emptyHint')}
        </Text>
      </Screen>
    );
  }

  const data = example ? sample : mine;
  const diff = data.current - data.previous;

  return (
    <Screen tabBar>
      <Text variant="title">{t('insights.title')}</Text>

      {example ? (
        <Card tone="amber" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 }}>
          <Text weight={700} color="amberText" style={{ flex: 1 }}>
            {t('insights.exampleBanner')}
          </Text>
          <Pressable accessibilityRole="button" onPress={() => setExample(false)} hitSlop={10}>
            <Text weight={800} color="amberText" style={{ textDecorationLine: 'underline' }}>
              {t('insights.backToMine')}
            </Text>
          </Pressable>
        </Card>
      ) : null}

      <View style={{ backgroundColor: theme.primary, borderRadius: 20, padding: 18, gap: 2 }}>
        <Text variant="small" weight={600} style={{ color: theme.onPrimary }}>
          {t('insights.spentIn', { month: data.monthName })}
        </Text>
        <Text variant="display" style={{ color: theme.onPrimary }}>
          RM {data.current}
        </Text>
        {data.previous > 0 ? (
          <Text variant="small" style={{ color: theme.onPrimary }}>
            {diff === 0
              ? t('insights.same', { month: data.previousName })
              : t(diff > 0 ? 'insights.more' : 'insights.less', { n: Math.abs(diff), month: data.previousName })}
          </Text>
        ) : null}
      </View>

      {data.byCategory.length > 0 ? (
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Donut
            size={104}
            label={t('insights.byCategory')}
            slices={data.byCategory.map((entry, i) => ({ value: entry.total, color: colors[i] }))}
          />
          <View style={{ flex: 1, gap: 8 }}>
            {data.byCategory.map((entry, i) => (
              <View key={entry.category} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors[i] }} />
                <Text variant="small" color="textSoft" style={{ flex: 1 }}>
                  {t(`cat.${entry.category}` as const)}
                </Text>
                <Text variant="small" weight={700}>
                  RM {entry.total}
                </Text>
              </View>
            ))}
          </View>
        </Card>
      ) : null}

      <Card style={{ gap: 4 }}>
        <Text variant="h3">{t('insights.last6')}</Text>
        <BarChart description={t('insights.last6')} bars={data.bars} />
      </Card>

      {data.thrown.packs > 0 ? (
        <Card tone="amber" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="h3" color="amberText">
              {t('insights.thrownIn', { month: data.monthName })}
            </Text>
            <Text variant="small" color="amberText">
              {t('insights.thrownPacks', { n: data.thrown.packs })}
            </Text>
          </View>
          <Text weight={800} color="amberText" style={{ fontSize: 20 }}>
            RM {data.thrown.value}
          </Text>
        </Card>
      ) : null}

      {!example && data.note ? (
        <Text variant="tiny" color="textMuted">
          {data.note}
        </Text>
      ) : null}
    </Screen>
  );
}
