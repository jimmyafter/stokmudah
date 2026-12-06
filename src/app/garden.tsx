import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, Animated, Pressable, Switch, useWindowDimensions, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Confetti } from '@/components/confetti';
import { GardenIntro } from '@/components/garden/garden-intro';
import { HoldButton } from '@/components/garden/hold-button';
import { PlantScene, type PlantMood } from '@/components/garden/plant-scene';
import { Header } from '@/components/header';
import { Icon } from '@/components/icons';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';
import { toISODate } from '@/lib/dates';
import { missedDays, stageFor, wateredToday } from '@/lib/garden';
import { requestNotificationPermission } from '@/lib/notifications';
import { useInventory } from '@/store/inventory';
import { GARDEN_DAYS } from '@/types';

const MILESTONES = [7, 15, 23, 30];

function Stat({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <Card style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 }}>
      {icon}
      <View>
        <Text variant="tiny" color="textMuted">
          {label}
        </Text>
        <Text variant="h3">{value}</Text>
      </View>
    </Card>
  );
}

/** Water a plant by holding the button for three seconds. It grows over 30 days and dies if it is left dry too long. */
export default function Garden() {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const { t, garden, plantSeed, waterPlant, settleGarden, setGardenReminder } = useInventory();
  const hold = useRef(new Animated.Value(0)).current;
  const [reduceMotion, setReduceMotion] = useState(false);
  const [screenReader, setScreenReader] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  // The introduction shows the first time (before any seed has ever been planted), and again from "How it works".
  const [introOpen, setIntroOpen] = useState(garden.status === 'none' && garden.trees === 0);
  const lastStatus = useRef(garden.status);

  useEffect(() => {
    settleGarden();
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    AccessibilityInfo.isScreenReaderEnabled().then(setScreenReader);
  }, [settleGarden]);

  const today = toISODate(new Date());
  const watered = wateredToday(garden, today);
  const missed = missedDays(garden, today);
  const thirsty = garden.status === 'growing' && !watered && missed > 0;
  const mood: PlantMood =
    garden.status === 'dead' ? 'dead' : garden.status === 'done' ? 'done' : thirsty ? 'thirsty' : 'ok';
  const stage = garden.status === 'none' ? 0 : stageFor(garden.daysWatered);
  const sceneWidth = width - 40;
  const tapMode = reduceMotion || screenReader;

  // Put the fill back to empty once the plant is watered (or on a new day).
  useEffect(() => {
    if (watered || garden.status !== 'growing') hold.setValue(0);
  }, [watered, garden.status, hold]);

  // Confetti once, when the plant reaches day 30 while this screen is open.
  useEffect(() => {
    if (lastStatus.current === 'growing' && garden.status === 'done') setCelebrate(true);
    lastStatus.current = garden.status;
  }, [garden.status]);

  const message =
    garden.status === 'none'
      ? t('garden.msgNone')
      : garden.status === 'dead'
        ? t('garden.msgDead')
        : garden.status === 'done'
          ? t('garden.msgDone', { n: garden.trees })
          : watered
            ? t('garden.msgWatered')
            : thirsty
              ? missed >= 2
                ? t('garden.msgThirsty2')
                : t('garden.msgThirsty1')
              : null;
  const tone = thirsty ? 'amber' : garden.status === 'done' ? 'amber' : garden.status === 'dead' ? 'soft' : 'soft';
  const dayPill = t('garden.day', { n: garden.daysWatered });
  const pct = Math.min(1, garden.daysWatered / GARDEN_DAYS);
  const barColor = thirsty ? theme.amber : theme.primary;
  const stageLabels = [
    t('garden.stageSeed'),
    t('garden.stageSprout'),
    t('garden.stagePlant'),
    t('garden.stageTree'),
    t('garden.stageFull'),
  ];

  const streakValue =
    garden.status === 'dead'
      ? t('garden.streakDays', { n: garden.bestStreak })
      : thirsty
        ? t('garden.paused')
        : t('garden.streakDays', { n: garden.streak });
  const streakLabel = garden.status === 'dead' ? t('garden.longest') : t('garden.streak');

  function onPlant() {
    plantSeed();
    // Ask for permission up front so the daily reminder can actually arrive.
    if (garden.reminder) requestNotificationPermission().catch(() => {});
  }

  async function toggleReminder(on: boolean) {
    if (on && !(await requestNotificationPermission())) {
      Alert.alert(t('settings.notifyDenied'));
      return;
    }
    setGardenReminder(on);
  }

  const action =
    garden.status === 'growing' ? (
      watered ? (
        <View
          style={{
            height: 56,
            borderRadius: 28,
            backgroundColor: theme.surfaceAlt,
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'row',
            gap: 10,
          }}
          accessibilityRole="text"
        >
          <Icon name="check" color={theme.textMuted} size={20} />
          <Text variant="h3" color="textMuted">
            {t('garden.wateredToday')}
          </Text>
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <HoldButton
            progress={hold}
            label={tapMode ? t('garden.tapToWater') : t('garden.holdToWater')}
            holdingLabel={t('garden.keepHolding')}
            tapMode={tapMode}
            haptics={!reduceMotion}
            onComplete={waterPlant}
          />
          {!tapMode ? (
            <Text variant="tiny" color="textMuted" style={{ textAlign: 'center' }}>
              {t('garden.holdHint')}
            </Text>
          ) : null}
        </View>
      )
    ) : (
      <Button label={garden.status === 'none' ? t('garden.plantSeed') : t('garden.plantNew')} onPress={onPlant} />
    );

  if (introOpen) {
    return (
      <GardenIntro
        canPlant={garden.status === 'none'}
        motion={!reduceMotion}
        onPlant={() => {
          onPlant();
          setIntroOpen(false);
        }}
        onClose={() => setIntroOpen(false)}
      />
    );
  }

  return (
    <>
      <Screen insetBottom>
        <Header
          title={t('garden.title')}
          right={
            <Pressable accessibilityRole="button" onPress={() => setIntroOpen(true)} hitSlop={10} style={{ paddingHorizontal: 8, paddingVertical: 8 }}>
              <Text variant="small" weight={800} color="primaryDark" style={{ textDecorationLine: 'underline' }}>
                {t('garden.introLink')}
              </Text>
            </Pressable>
          }
        />

        <View>
          <PlantScene
            width={sceneWidth}
            stage={stage}
            mood={mood}
            hold={garden.status === 'growing' && !watered ? hold : undefined}
            still={reduceMotion}
          />
          <View
            style={{
              position: 'absolute',
              left: 14,
              top: 14,
              backgroundColor: thirsty ? theme.amberSoft : theme.surface,
              paddingHorizontal: 12,
              paddingVertical: 7,
              borderRadius: 999,
            }}
          >
            <Text variant="small" weight={800} style={{ color: thirsty ? theme.amberText : theme.text }}>
              {dayPill}
            </Text>
          </View>
        </View>

        {message ? (
          <Card tone={tone} style={{ paddingVertical: 10, paddingHorizontal: 14 }} accessibilityLiveRegion="polite">
            <Text
              variant="small"
              weight={700}
              style={{ color: tone === 'amber' ? theme.amberText : theme.primaryDark }}
            >
              {message}
            </Text>
          </Card>
        ) : null}

        {garden.status !== 'dead' && garden.status !== 'none' ? (
          <View style={{ marginTop: 4 }}>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: theme.track, marginHorizontal: 6 }}>
              <View style={{ width: `${pct * 100}%`, height: 6, borderRadius: 3, backgroundColor: barColor }} />
              {MILESTONES.map((d) => {
                const reached = garden.daysWatered >= d;
                return (
                  <View
                    key={d}
                    style={{
                      position: 'absolute',
                      left: `${(d / GARDEN_DAYS) * 100}%`,
                      top: -3,
                      marginLeft: -6,
                      width: 12,
                      height: 12,
                      borderRadius: 6,
                      backgroundColor: reached ? barColor : theme.surface,
                      borderWidth: 2,
                      borderColor: reached ? barColor : theme.border,
                    }}
                  />
                );
              })}
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
              {stageLabels.map((label) => (
                <Text key={label} variant="tiny" color="textMuted">
                  {label}
                </Text>
              ))}
            </View>
          </View>
        ) : null}

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
          <Stat label={streakLabel} value={streakValue} icon={<Icon name="flame" color="#E8742A" size={18} />} />
          <Stat
            label={t('garden.trees')}
            value={String(garden.trees)}
            icon={<Icon name="tree" color={theme.primary} size={18} />}
          />
        </View>

        {action}

        {garden.status === 'growing' ? (
          <>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
              <View style={{ flex: 1 }}>
                <Text variant="h3">{t('garden.reminder')}</Text>
                <Text variant="tiny" color="textMuted">
                  {t('garden.reminderAt')}
                </Text>
              </View>
              <Switch
                value={garden.reminder}
                onValueChange={toggleReminder}
                trackColor={{ true: theme.primary, false: theme.track }}
                accessibilityLabel={t('garden.reminder')}
              />
            </Card>
            <Text variant="tiny" color="textMuted" style={{ textAlign: 'center' }}>
              {t('garden.rule')}
            </Text>
          </>
        ) : null}
        {garden.status === 'dead' ? (
          <Text variant="tiny" color="textMuted" style={{ textAlign: 'center' }}>
            {t('garden.bestSaved')}
          </Text>
        ) : null}
      </Screen>
      {celebrate && !reduceMotion ? <Confetti active /> : null}
    </>
  );
}
