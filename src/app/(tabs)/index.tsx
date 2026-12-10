import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LottieView from 'lottie-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, useColorScheme, View } from 'react-native';

import { Button } from '@/components/button';
import { backupDue } from '@/lib/backup';
import { Card } from '@/components/card';
import { HealthRing } from '@/components/charts/health-ring';
import { HERO, HomeHero } from '@/components/home-hero';
import { Icon } from '@/components/icons';
import { ItemRow } from '@/components/item-row';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { toISODate } from '@/lib/dates';
import { missedDays, wateredToday } from '@/lib/garden';
import { estimateTotal, suggestedLines } from '@/lib/shopping';
import { healthCounts, useFirst } from '@/lib/stock';
import { useInventory } from '@/store/inventory';

function greetingKey(hour: number) {
  if (hour < 12) return 'home.morning' as const;
  if (hour < 17) return 'home.afternoon' as const;
  return 'home.evening' as const;
}

function Dot({ color }: { color: string }) {
  return <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />;
}

/** Slim shortcut to My garden under the health card. The status line follows the plant. */
function GardenRow() {
  const theme = useTheme();
  const { t, garden } = useInventory();
  const today = toISODate(new Date());
  const status =
    garden.status === 'none'
      ? t('garden.rowNone')
      : garden.status === 'dead'
        ? t('garden.rowDead')
        : garden.status === 'done'
          ? t('garden.rowDone')
          : wateredToday(garden, today)
            ? t('garden.rowWatered', { n: garden.daysWatered })
            : missedDays(garden, today) > 0
              ? t('garden.rowThirsty', { n: garden.daysWatered })
              : t('garden.rowWater', { n: garden.daysWatered });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('garden.title')}. ${status}`}
      onPress={() => router.push('/garden')}
      style={{
        height: 56,
        borderRadius: 22,
        backgroundColor: theme.surface,
        paddingLeft: 10,
        paddingRight: 14,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        ...Shadow.card,
      }}>
      <View
        style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: theme.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="sprout" color={theme.green} size={22} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="small" weight={800} numberOfLines={1}>
          {t('garden.title')}
        </Text>
        <Text variant="tiny" color="textMuted" numberOfLines={1}>
          {status}
        </Text>
      </View>
      <Icon name="chevron-right" color={theme.textMuted} size={20} strokeWidth={2.2} />
    </Pressable>
  );
}

/** The walking potato with a speech bubble that points to My garden. Shown while nothing needs using first. */
function PotatoHelper({ motion }: { motion: boolean }) {
  const theme = useTheme();
  const { t, garden } = useInventory();
  const bob = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!motion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [bob, motion]);

  const today = toISODate(new Date());
  const message =
    garden.status === 'none'
      ? t('potato.none')
      : garden.status === 'dead'
        ? t('potato.dead')
        : garden.status === 'done'
          ? t('potato.done')
          : wateredToday(garden, today)
            ? t('potato.watered')
            : missedDays(garden, today) > 0
              ? t('potato.thirsty')
              : t('potato.ask');

  return (
    <View style={{ alignItems: 'center', marginTop: 8 }}>
      <Animated.View style={{ transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }] }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${message} ${t('garden.open')}`}
          onPress={() => router.push('/garden')}
          style={{
            maxWidth: 280,
            backgroundColor: theme.surface,
            borderRadius: 20,
            paddingHorizontal: 16,
            paddingVertical: 12,
            ...Shadow.card,
          }}>
          <Text variant="small" weight={700} style={{ textAlign: 'center' }}>
            {message}
          </Text>
        </Pressable>
        <View
          style={{
            alignSelf: 'center',
            marginTop: -8,
            width: 16,
            height: 16,
            borderRadius: 3,
            backgroundColor: theme.surface,
            transform: [{ rotate: '45deg' }],
          }}
        />
      </Animated.View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('garden.open')}
        onPress={() => router.push('/garden')}
        style={{ width: 94, height: 142, marginTop: 6, overflow: 'hidden' }}>
        <LottieView
          source={require('../../../assets/animations/potato.json')}
          autoPlay={motion}
          loop
          progress={motion ? undefined : 0}
          style={{ position: 'absolute', left: -91, top: -62, width: 280, height: 280 }}
        />
      </Pressable>
    </View>
  );
}

export default function HomeScreen() {
  const theme = useTheme();
  const { items, t, language, settings, lastBackupAt, backupNudgeSnoozedAt, dismissBackupNudge } = useInventory();
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme();
  const [motion, setMotion] = useState(true);
  const [scrolledPast, setScrolledPast] = useState(false);
  // The header is dark green, so the status bar icons turn white here; once the page scrolls under the bar they go dark again.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle(scrolledPast ? 'dark' : 'light');
      return () => setStatusBarStyle(scheme === 'dark' ? 'light' : 'dark');
    }, [scrolledPast, scheme]),
  );
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => live && setMotion(!reduced));
    return () => {
      live = false;
    };
  }, []);
  const now = new Date();
  const counts = healthCounts(items, now);
  const soon = useFirst(items, 3, now);
  const listLines = suggestedLines(items, now);
  const dateLabel = now.toLocaleDateString(language === 'ms' ? 'ms-MY' : 'en-MY', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });

  return (
    <Screen tabBar insetTop={false} contentStyle={{ paddingTop: 0 }} onScrollY={(y) => setScrolledPast(y > 150)}>
      <HomeHero paddingTop={insets.top + 16} paddingBottom={listLines.length > 0 ? 54 : 26}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="small" style={{ color: HERO.onHeroSoft }}>
              {dateLabel}
            </Text>
            <Text variant="title" style={{ color: HERO.onHero }}>
              {settings.name ? `${t(greetingKey(now.getHours()))}, ${settings.name}` : t(greetingKey(now.getHours()))}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('settings.title')}
            onPress={() => router.push('/settings')}
            style={{
              width: 46,
              height: 46,
              borderRadius: 23,
              backgroundColor: HERO.glass,
              borderWidth: 1,
              borderColor: HERO.glassLine,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Icon name="user" color={HERO.onHero} size={22} />
          </Pressable>
        </View>

        {items.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('home.healthTitle')}
            accessibilityHint={t('home.healthHint')}
            onPress={() => router.push('/stock')}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 26,
              paddingHorizontal: 6,
              paddingVertical: 4,
              opacity: pressed ? 0.85 : 1,
            })}>
            <HealthRing counts={counts} caption={t('home.healthy')} onHero />
            <View style={{ flex: 1, gap: 11 }}>
              {[
                { color: HERO.fine, label: t('home.fine', { n: counts.fine }) },
                { color: HERO.low_, label: t('home.low', { n: counts.low }) },
                { color: HERO.expiring, label: t('home.expiring', { n: counts.expiring }) },
              ].map((row) => (
                <View key={row.color} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Dot color={row.color} />
                  <Text variant="small" weight={700} style={{ color: HERO.onHero, flexShrink: 1 }}>
                    {row.label}
                  </Text>
                </View>
              ))}
            </View>
          </Pressable>
        ) : null}
      </HomeHero>

      {listLines.length > 0 ? (
        <View
          style={{
            marginTop: -46,
            backgroundColor: theme.surface,
            borderRadius: 26,
            paddingVertical: 12,
            paddingLeft: 14,
            paddingRight: 12,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            ...Shadow.card,
            shadowOpacity: 0.18,
          }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: theme.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="shop" color={theme.green} size={22} />
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="body" weight={800} numberOfLines={1}>
              {t('home.listReady')}
            </Text>
            <Text variant="tiny" color="textMuted" numberOfLines={1}>
              {t('home.listMeta', { n: listLines.length, total: Math.round(estimateTotal(listLines)) })}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('home.viewList')}
            onPress={() => router.push('/shop')}
            style={{ minHeight: 40, paddingHorizontal: 18, borderRadius: 20, backgroundColor: theme.primary, justifyContent: 'center' }}>
            <Text variant="small" weight={800} style={{ color: theme.onPrimary }}>
              {t('home.viewList')}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {backupDue(items.length, lastBackupAt, backupNudgeSnoozedAt) ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            backgroundColor: theme.amberSoft,
            borderRadius: 20,
            paddingVertical: 10,
            paddingLeft: 14,
            paddingRight: 6,
          }}>
          <View style={{ flex: 1 }}>
            <Text variant="small" weight={800} style={{ color: theme.amberText }}>{t('backup.nudgeTitle')}</Text>
            <Text variant="tiny" style={{ color: theme.amberText }}>{t('backup.nudgeHint')}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('backup.backupShort')}
            onPress={() => router.push('/settings')}
            style={{ minHeight: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: theme.primary, justifyContent: 'center' }}>
            <Text variant="small" weight={800} style={{ color: theme.onPrimary }}>{t('backup.backupShort')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('backup.dismiss')}
            onPress={dismissBackupNudge}
            hitSlop={8}
            style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="close" color={theme.amberText} size={18} />
          </Pressable>
        </View>
      ) : null}

      {items.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 20 }}>
          <LottieView
            source={require('../../../assets/animations/empty-box.json')}
            autoPlay
            loop
            style={{ width: 180, height: 180 }}
          />
          <Text variant="h2">{t('home.emptyTitle')}</Text>
          <Text variant="body" color="textMuted" style={{ textAlign: 'center' }}>
            {t('home.emptyBody')}
          </Text>
          <Button
            label={t('home.addFirst')}
            icon={<Icon name="plus" color={theme.onPrimary} size={22} />}
            style={{ alignSelf: 'stretch', marginTop: 10 }}
            onPress={() => router.push('/camera')}
          />
        </Card>
      ) : null}

      <GardenRow />

      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 6 }}>
        <Text variant="h2">{t('home.useFirst')}</Text>
        <Pressable accessibilityRole="link" onPress={() => router.push('/stock')} hitSlop={10}>
          <Text variant="small" weight={700} color="primaryDark">
            {t('home.seeAll')}
          </Text>
        </Pressable>
      </View>

      {soon.length === 0 ? (
        <Text variant="body" color="textMuted">
          {t('home.nothingExpiring')}
        </Text>
      ) : (
        <View style={{ gap: 10 }}>
          {soon.map((item, i) => (
            <ItemRow key={item.id} item={item} index={i} showBar={false} />
          ))}
        </View>
      )}

      {items.length === 0 ? null : (
        <>
          <Button
            label={t('home.addItem')}
            icon={<Icon name="plus" color={theme.onPrimary} size={22} />}
            style={{ marginTop: 6 }}
            onPress={() => router.push('/camera')}
          />
          {soon.length === 0 ? <PotatoHelper motion={motion} /> : null}
        </>
      )}
    </Screen>
  );
}
