import * as Haptics from 'expo-haptics';
import { usePreventRemove } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, BackHandler, Easing, Platform, Pressable, TextInput, View } from 'react-native';

import { EXPIRY, expiryDate, type ExpiryChoice } from '@/components/add-item-form';
import { Button } from '@/components/button';
import { ChipScroller } from '@/components/chip-scroller';
import { ConfirmSheet } from '@/components/confirm-sheet';
import { Screen } from '@/components/screen';
import { Chip } from '@/components/chip';
import { DateInput } from '@/components/date-input';
import { LevelSlider } from '@/components/level-slider';
import { Text } from '@/components/text';
import { useToast } from '@/components/toast';
import { fontFor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { levelLabel } from '@/i18n';
import { parseUserDate } from '@/lib/dates';
import { clearDraft, getDraft, setDraft } from '@/lib/update-draft';
import { isCountedWhole, unitPlural, unitSingular } from '@/lib/units';
import { useInventory } from '@/store/inventory';
import type { Item } from '@/types';

interface UpdateStockProps {
  item: Item;
  onClose: () => void;
  /** Packs went down: the screen plays the "used" animation, shows the Undo message and closes. */
  onUsed: (count: number, undo: (() => void) | undefined) => void;
  /** Shown at the top of the scrolling panel (the item name and its current numbers). */
  header?: React.ReactNode;
}

/** The big card stays dark green in light and dark mode, so white text always reads. */
const HERO = '#1F5C4B';

/**
 * One "Update" panel instead of Count now, Bought more and Used it. The user only sets how many
 * packs they have now, and the panel works out what that means:
 *  - more packs: bought more (asks for expiry and price, saved as a new batch)
 *  - fewer packs: used (logged as used, counts in Weekly use)
 *  - same packs, different open-pack level: a recount
 */
export function UpdateStock({ item, onClose, onUsed, header }: UpdateStockProps) {
  const theme = useTheme();
  const { t, addPurchase, removePack, countItem } = useInventory();
  const toast = useToast();
  const whole = isCountedWhole(item.unit);
  // Changes that were closed without saving (for example a drag-down) come back, unless the
  // item's pack count moved on since.
  const saved = getDraft(item.id);
  const draft = saved && saved.itemQuantity === item.quantity ? saved : undefined;
  const [restored, setRestored] = useState(!!draft);
  const [qty, setQty] = useState(draft?.qty ?? item.quantity);
  const [pickedLevel, setPickedLevel] = useState<number | null>(draft?.pickedLevel ?? null);
  const [expiry, setExpiry] = useState<ExpiryChoice | 'manual'>(draft?.expiry ?? 'none');
  const [dateText, setDateText] = useState(draft?.dateText ?? '');
  const [price, setPrice] = useState(draft?.price ?? (item.price !== undefined ? item.price.toFixed(2) : ''));
  const manualDate = parseUserDate(dateText);

  const delta = qty - item.quantity;
  const unitLc = unitPlural(t, item.unit).toLowerCase();
  const priceUnit = unitSingular(t, item.unit).toLowerCase();
  // When packs go down the next sealed pack becomes the open one, so it starts full.
  const level = pickedLevel ?? (delta < 0 ? 1 : item.level);
  const showLevel = !whole && delta <= 0 && qty > 0;
  const levelChanged = showLevel && delta === 0 && pickedLevel !== null && pickedLevel !== item.level;
  const changed = delta !== 0 || levelChanged;
  const blocked = delta > 0 && expiry === 'manual' && !manualDate;

  // Leaving with unsaved changes (Cancel, the back button or a swipe-back) asks first.
  const [leaving, setLeaving] = useState(false);
  const [askDiscard, setAskDiscard] = useState(false);
  const afterLeave = useRef<(() => void) | null>(null);
  const pendingNav = useRef<(() => void) | null>(null);
  // iPhone: a swipe-down is caught natively and can be stopped, so the guard works as usual.
  usePreventRemove(Platform.OS === 'ios' && changed && !leaving, ({ repeat }) => {
    pendingNav.current = repeat;
    setAskDiscard(true);
  });
  // Android: a sheet cannot be stopped once it starts closing (usePreventRemove would break the
  // navigation state), so the back button is caught here instead. Dragging the sheet down closes it.
  useEffect(() => {
    if (Platform.OS !== 'android' || !changed || leaving) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setAskDiscard(true);
      return true;
    });
    return () => sub.remove();
  }, [changed, leaving]);
  useEffect(() => {
    if (!leaving || !afterLeave.current) return;
    const run = afterLeave.current;
    afterLeave.current = null;
    run();
  }, [leaving]);
  // Keep what was typed while there are changes, so closing by accident does not lose it.
  const skipFirst = useRef(!!draft);
  useEffect(() => {
    if (leaving) return;
    // A draft that was just restored keeps its original time, so it can still expire.
    if (skipFirst.current) {
      skipFirst.current = false;
      return;
    }
    if (changed) setDraft(item.id, { itemQuantity: item.quantity, qty, pickedLevel, expiry, dateText, price });
    else clearDraft(item.id);
  }, [leaving, changed, item.id, item.quantity, qty, pickedLevel, expiry, dateText, price]);

  function startOver() {
    clearDraft(item.id);
    setRestored(false);
    setQty(item.quantity);
    setPickedLevel(null);
    setExpiry('none');
    setDateText('');
    setPrice(item.price !== undefined ? item.price.toFixed(2) : '');
  }

  function leave(action: () => void) {
    clearDraft(item.id);
    afterLeave.current = action;
    setLeaving(true);
  }
  function discard() {
    const nav = pendingNav.current;
    pendingNav.current = null;
    setAskDiscard(false);
    leave(nav ?? onClose);
  }
  function cancel() {
    if (changed) setAskDiscard(true);
    else onClose();
  }

  function save() {
    if (!changed || blocked) return;
    // The leave guard must be off before the screen closes, so the work runs after it switches off.
    leave(() => {
      if (delta > 0) {
        const parsed = parseFloat(price.replace(',', '.'));
        const result = addPurchase({
          name: item.name,
          barcode: item.barcode,
          category: item.category,
          location: item.location,
          packs: delta,
          unit: item.unit,
          perCarton: item.perCarton,
          level: 1,
          expiry: expiry === 'manual' ? (manualDate ?? undefined) : expiryDate(expiry),
          price: Number.isFinite(parsed) ? parsed : undefined,
        });
        toast.show({
          message: t('toast.updated', { name: result.name, qty: result.quantity, unit: unitLc }),
          actionLabel: t('toast.undo'),
          onAction: result.undo,
        });
        onClose();
      } else if (delta < 0) {
        // The screen plays the Used it animation and then closes itself.
        onUsed(-delta, removePack(item.id, 'used', -delta, showLevel ? level : undefined));
      } else {
        countItem(item.id, item.quantity, level);
        toast.show({ message: t('toast.updated', { name: item.name, qty: item.quantity, unit: unitLc }) });
        onClose();
      }
    });
  }

  const tag =
    delta > 0
      ? { text: t('update.bought', { n: delta }), bg: '#DDF1E6', fg: '#14573F' }
      : delta < 0
        ? { text: t('update.used', { n: -delta }), bg: '#FFF1D6', fg: '#7A4B00' }
        : { text: t('update.now', { n: item.quantity }), bg: 'rgba(255,255,255,0.18)', fg: '#FFFFFF' };

  const summary =
    delta > 0
      ? { text: t('update.sumBought', { n: delta, from: item.quantity, to: qty }), bg: '#DDF1E6', fg: '#14573F' }
      : delta < 0
        ? { text: t('update.sumUsed', { n: -delta, from: item.quantity, to: qty }), bg: '#FFF1D6', fg: '#7A4B00' }
        : levelChanged
          ? { text: t('update.sumLevel', { unit: priceUnit, level: levelLabel(t, level).toLowerCase() }), bg: theme.primarySoft, fg: theme.primaryDark }
          : { text: t('update.sumNone'), bg: theme.track, fg: theme.textMuted };

  const footer = (
    <>
      <View style={{ backgroundColor: summary.bg, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 14 }}>
        <Text variant="small" weight={700} style={{ color: summary.fg }}>
          {summary.text}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Button label={t('common.cancel')} variant="secondary" style={{ flex: 1 }} onPress={cancel} />
        <Button label={t('update.save')} style={{ flex: 2 }} disabled={!changed || blocked} onPress={save} />
      </View>
    </>
  );

  return (
    // The summary and the Cancel / Save buttons stay pinned at the bottom while the panel scrolls.
    <Screen insetBottom insetTop={false} contentStyle={{ paddingTop: 28 }} footer={footer}>
      {header}
      <Text variant="h2">{t('update.title')}</Text>
      {restored && changed ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, backgroundColor: theme.amberSoft, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 14 }}>
          <Text variant="small" weight={700} color="amberText" style={{ flex: 1 }}>
            {t('update.restored')}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel={t('update.startOver')} hitSlop={8} onPress={startOver}>
            <Text variant="small" weight={800} color="amberText" style={{ textDecorationLine: 'underline' }}>
              {t('update.startOver')}
            </Text>
          </Pressable>
        </View>
      ) : null}

      <View
        style={{
          backgroundColor: HERO,
          borderRadius: 28,
          paddingVertical: 18,
          paddingHorizontal: 18,
          alignItems: 'center',
          gap: 12,
          shadowColor: HERO,
          shadowOpacity: 0.28,
          shadowRadius: 24,
          shadowOffset: { width: 0, height: 10 },
          elevation: 6,
        }}>
        <Text weight={800} style={{ color: '#FFFFFF', fontSize: 20, lineHeight: 26, textAlign: 'center' }}>
          {t('update.question', { unit: unitLc })}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22 }}>
          <RoundButton
            kind="minus"
            label={`${unitPlural(t, item.unit)} −`}
            disabled={qty <= 0}
            onPress={() => setQty((n) => Math.max(0, n - 1))}
          />
          <Bump value={qty}>
            <Text weight={800} style={{ color: '#FFFFFF', fontSize: 56, lineHeight: 64, minWidth: 70, textAlign: 'center' }}>
              {qty}
            </Text>
          </Bump>
          <RoundButton
            kind="plus"
            label={`${unitPlural(t, item.unit)} +`}
            filled
            disabled={qty >= 99}
            onPress={() => setQty((n) => Math.min(99, n + 1))}
          />
        </View>
        <View style={{ backgroundColor: tag.bg, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 14 }}>
          <Text weight={800} style={{ color: tag.fg, fontSize: 14, lineHeight: 18 }}>
            {tag.text}
          </Text>
        </View>
      </View>

      {showLevel ? (
        <View style={{ gap: 4, paddingHorizontal: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Text variant="h3" style={{ flex: 1 }}>
              {t('update.howFull', { unit: priceUnit })}
            </Text>
            <Text weight={800} color="primaryDark">
              {levelLabel(t, level)}
            </Text>
          </View>
          <LevelSlider level={level} onChange={setPickedLevel} />
        </View>
      ) : null}

      {delta > 0 ? (
        <Pulse>
          <View style={{ gap: 2 }}>
            <Text weight={800} color="primaryDark" style={{ fontSize: 17, lineHeight: 22 }}>
              {t('update.newTitle', { n: delta, unit: delta === 1 ? priceUnit : unitLc })}
            </Text>
            <Text variant="body" color="textMuted" weight={600}>
              {t('update.newBody')}
            </Text>
          </View>
          <Text variant="label" color="textMuted">
            {t('add.expiry')}
          </Text>
          {/* The box has 2.5 border + 14 padding, so the row bleeds 16 to touch its edges. */}
          <ChipScroller selectedIndex={EXPIRY.findIndex((c) => c.id === expiry)} bleed={16} fadeColor={theme.primarySoft}>
            {EXPIRY.map((choice) => (
              <Chip
                key={choice.id}
                label={t(choice.key)}
                selected={expiry === choice.id}
                onPress={() => {
                  setExpiry(choice.id);
                  setDateText('');
                }}
              />
            ))}
          </ChipScroller>
          <DateInput
            text={dateText}
            label={t('add.typeDate')}
            onChangeText={(value) => {
              setDateText(value);
              if (parseUserDate(value)) setExpiry('manual');
            }}
          />
          <Text variant="label" color="textMuted">
            {t('add.pricePer', { unit: priceUnit })}
          </Text>
          <TextInput
            value={price}
            onChangeText={setPrice}
            keyboardType="decimal-pad"
            placeholder="0.00"
            placeholderTextColor={theme.textMuted}
            accessibilityLabel={t('add.pricePer', { unit: priceUnit })}
            style={{
              minHeight: 48,
              paddingHorizontal: 14,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: theme.border,
              backgroundColor: theme.surface,
              color: theme.text,
              fontFamily: fontFor(600),
              fontSize: 15,
            }}
          />
        </Pulse>
      ) : null}

      {delta < 0 ? (
        <Text variant="small" color="textMuted" style={{ paddingHorizontal: 4 }}>
          {t('update.throwHintA')}{' '}
          <Text variant="small" weight={800} color="redText">
            {t('item.throwAway')}
          </Text>
          .
        </Text>
      ) : null}

      <ConfirmSheet
        visible={askDiscard}
        title={t('update.discardTitle')}
        body={t('update.discardBody')}
        keepLabel={t('update.keepUpdating')}
        confirmLabel={t('add.discard')}
        onKeep={() => {
          pendingNav.current = null;
          setAskDiscard(false);
        }}
        onConfirm={discard}
      />
    </Screen>
  );
}

/**
 * The "new packs" box. A soft ring spreads out from its outline about every 1.8 seconds, so the
 * user notices it needs an expiry date. With reduce-motion on, the ring stays still.
 */
function Pulse({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  const wave = useRef(new Animated.Value(0)).current;
  const [still, setStill] = useState(false);

  useEffect(() => {
    let loop: Animated.CompositeAnimation | undefined;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      if (reduce) {
        setStill(true);
        return;
      }
      loop = Animated.loop(
        Animated.timing(wave, { toValue: 1, duration: 1800, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      );
      loop.start();
    });
    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [wave]);

  const scale = wave.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] });
  const opacity = wave.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.5, 0, 0] });
  return (
    <View>
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          right: 0,
          borderRadius: 22,
          borderWidth: 6,
          borderColor: theme.primary,
          opacity: still ? 0.25 : opacity,
          transform: [{ scale: still ? 1 : scale }],
        }}
      />
      <View
        style={{
          gap: 8,
          backgroundColor: theme.primarySoft,
          borderWidth: 2.5,
          overflow: 'hidden',
          borderColor: theme.primary,
          borderRadius: 22,
          paddingVertical: 12,
          paddingHorizontal: 14,
        }}>
        {children}
      </View>
    </View>
  );
}

/**
 * The big − and + buttons. Holding one keeps stepping. Pressing one shrinks it a little and springs back, gives a light tap
 * on the phone, and the + is solid white while the − is see-through so they are easy to tell apart.
 * The sign is drawn from two bars, so it is always dead centre in the circle.
 */
function RoundButton({
  kind,
  label,
  filled,
  disabled,
  onPress,
}: {
  kind: 'plus' | 'minus';
  label: string;
  filled?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const press = (to: number, bounciness: number) =>
    Animated.spring(scale, { toValue: to, speed: 40, bounciness, useNativeDriver: true }).start();
  // Hold to repeat: after a short wait it steps again and again, faster after a few steps.
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  const ticks = useRef(0);
  const step = useRef(onPress);
  step.current = onPress;
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  const tick = () => {
    held.current = true;
    ticks.current += 1;
    Haptics.selectionAsync();
    step.current();
    timer.current = setTimeout(tick, ticks.current > 8 ? 60 : 130);
  };
  // Stop at the limit (0 or 99) and when the screen goes away.
  useEffect(() => {
    if (disabled) stop();
  }, [disabled]);
  useEffect(() => stop, []);
  const ink = filled ? HERO : '#FFFFFF';
  const bar = { position: 'absolute', backgroundColor: ink, borderRadius: 2 } as const;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={8}
      onPressIn={() => {
        held.current = false;
        ticks.current = 0;
        press(0.86, 0);
        stop();
        timer.current = setTimeout(tick, 450);
      }}
      onPressOut={() => {
        stop();
        press(1, 10);
      }}
      onPress={() => {
        // A hold already stepped the number, so the release must not step once more.
        if (held.current) {
          held.current = false;
          return;
        }
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}>
      <Animated.View
        style={{
          width: 60,
          height: 60,
          borderRadius: 30,
          backgroundColor: filled ? '#FFFFFF' : 'rgba(255,255,255,0.16)',
          opacity: disabled ? 0.4 : 1,
          transform: [{ scale }],
        }}>
        <View style={[bar, { left: 19, top: 28.5, width: 22, height: 3 }]} />
        {kind === 'plus' ? <View style={[bar, { left: 28.5, top: 19, width: 3, height: 22 }]} /> : null}
      </Animated.View>
    </Pressable>
  );
}

/** Makes the number pop (shrink, then spring back) each time it changes. */
function Bump({ value, children }: { value: number; children: React.ReactNode }) {
  const pop = useRef(new Animated.Value(1)).current;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    pop.setValue(0.8);
    Animated.spring(pop, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true }).start();
  }, [value, pop]);
  return <Animated.View style={{ transform: [{ scale: pop }] }}>{children}</Animated.View>;
}
