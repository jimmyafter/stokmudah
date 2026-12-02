import { router } from 'expo-router';
import LottieView from 'lottie-react-native';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, LayoutAnimation, Pressable, View } from 'react-native';

import { Button } from '@/components/button';
import { backupDue } from '@/lib/backup';
import { Card } from '@/components/card';
import { HealthRing } from '@/components/charts/health-ring';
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
  const [motion, setMotion] = useState(true);
  // Always starts expanded; the choice is not remembered between visits.
  const [listOpen, setListOpen] = useState(true);
  const toggleList = (open: boolean) => {
    if (motion) LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setListOpen(open);
  };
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
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="small" color="textMuted">
            {dateLabel}
          </Text>
          <Text variant="title">
            {settings.name ? `${t(greetingKey(now.getHours()))}, ${settings.name}` : t(greetingKey(now.getHours()))}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('settings.title')}
          onPress={() => router.push('/settings')}
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: theme.surface,
            alignItems: 'center',
            justifyContent: 'center',
            ...Shadow.card,
          }}>
          <Icon name="user" color={theme.text} size={22} />
        </Pressable>
      </View>

      {listLines.length > 0 ? (
        listOpen ? (
          <View style={{ backgroundColor: theme.deep, borderRadius: 28, paddingHorizontal: 20, paddingVertical: 18, gap: 4, overflow: 'hidden' }}>
            <View style={{ position: 'absolute', right: -34, top: -40, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.07)' }} />
            <View style={{ position: 'absolute', right: 30, bottom: -50, width: 100, height: 100, borderRadius: 50, backgroundColor: 'rgba(255,255,255,0.06)' }} />
            <View style={{ position: 'absolute', right: 12, top: 12 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('home.minimize')}
                onPress={() => toggleList(false)}
                hitSlop={6}
                style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="chevron-up" color={theme.onDeep} size={18} />
              </Pressable>
            </View>
            <Text variant="h2" numberOfLines={1} style={{ color: theme.onDeep, maxWidth: '80%' }}>
              {t('home.listReady')}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 4 }}>
              <Text variant="small" numberOfLines={2} style={{ color: theme.onDeep, opacity: 0.85, flex: 1 }}>
                {t('home.listMeta', { n: listLines.length, total: Math.round(estimateTotal(listLines)) })}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('home.viewList')}
                onPress={() => router.push('/shop')}
                style={{ minHeight: 40, paddingHorizontal: 18, borderRadius: 20, backgroundColor: '#DFF5E8', justifyContent: 'center' }}>
                <Text variant="small" weight={800} style={{ color: '#1F5C4B' }}>
                  {t('home.viewList')}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View
            style={{
              backgroundColor: theme.deep,
              borderRadius: 26,
              height: 76,
              paddingLeft: 14,
              paddingRight: 10,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              overflow: 'hidden',
            }}>
            <View style={{ flex: 1 }}>
              <Text variant="body" weight={800} numberOfLines={1} style={{ color: theme.onDeep }}>
                {t('home.listShort')}
              </Text>
              <Text variant="tiny" numberOfLines={1} style={{ color: theme.onDeep, opacity: 0.85 }}>
                {t('home.listMeta', { n: listLines.length, total: Math.round(estimateTotal(listLines)) })}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('home.viewList')}
              onPress={() => router.push('/shop')}
              style={{ minHeight: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: '#DFF5E8', justifyContent: 'center' }}>
              <Text variant="small" weight={800} style={{ color: '#1F5C4B' }}>
                {t('home.viewList')}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('home.expand')}
              onPress={() => toggleList(true)}
              hitSlop={6}
              style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="chevron-down" color={theme.onDeep} size={18} />
            </Pressable>
          </View>
        )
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
            style={{ width: 240, height: 240 }}
          />
          <Text variant="h2">{t('home.emptyTitle')}</Text>
          <Text variant="body" color="textMuted" style={{ textAlign: 'center' }}>
            {t('home.emptyBody')}
          </Text>
        </Card>
      ) : (
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
          <HealthRing counts={counts} caption={t('home.healthy')} />
          <View style={{ flex: 1, gap: 8 }}>
            <Text variant="h3">{t('home.healthTitle')}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Dot color={theme.green} />
              <Text variant="small" color="textSoft">
                {t('home.fine', { n: counts.fine })}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Dot color={theme.amber} />
              <Text variant="small" color="textSoft">
                {t('home.low', { n: counts.low })}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Dot color={theme.red} />
              <Text variant="small" color="textSoft">
                {t('home.expiring', { n: counts.expiring })}
              </Text>
            </View>
          </View>
        </Card>
      )}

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

      {items.length === 0 ? (
        <Button
          label={t('home.addFirst')}
          icon={<Icon name="plus" color={theme.onPrimary} size={22} />}
          style={{ marginTop: 6 }}
          onPress={() => router.push('/camera')}
        />
      ) : (
        <>
          <Button
            label={t('home.justBought')}
            style={{ marginTop: 6 }}
            onPress={() => router.push({ pathname: '/camera', params: { mode: 'receipt' } })}
          />
          {soon.length === 0 ? <PotatoHelper motion={motion} /> : null}
        </>
      )}
    </Screen>
  );
}
