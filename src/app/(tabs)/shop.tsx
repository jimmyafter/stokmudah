import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Alert, Animated, Linking, PanResponder, Pressable, TextInput, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
import { Icon } from '@/components/icons';
import { Screen } from '@/components/screen';
import { useToast } from '@/components/toast';
import { Text } from '@/components/text';
import { fontFor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  buildWhatsAppMessage,
  estimateTotal,
  extraToLine,
  groupByLocation,
  sectionLabel,
  suggestedLines,
  type ListLine,
} from '@/lib/shopping';
import { toISODate, addDays } from '@/lib/dates';
import { whatsappShareUrl, whatsappUrl } from '@/lib/whatsapp';
import { useInventory } from '@/store/inventory';

function paydayDate(day: number, today: Date): Date {
  const thisMonth = new Date(today.getFullYear(), today.getMonth(), Math.min(day, 28));
  return thisMonth >= new Date(today.getFullYear(), today.getMonth(), today.getDate())
    ? thisMonth
    : new Date(today.getFullYear(), today.getMonth() + 1, Math.min(day, 28));
}

function QtyStepper({
  value,
  changed,
  onChange,
  less,
  more,
}: {
  value: number;
  changed: boolean;
  onChange: (n: number) => void;
  name: string;
  less: string;
  more: string;
}) {
  const theme = useTheme();
  const btn = (label: string, sign: '−' | '+', disabled: boolean, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border, opacity: disabled ? 0.4 : 1 }}>
      <Text weight={700} color="primary" style={{ fontSize: 20, lineHeight: 24 }}>
        {sign}
      </Text>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: theme.primarySoft, borderRadius: 22, padding: 4 }}>
      {btn(less, '−', value <= 1, () => onChange(value - 1))}
      <View style={{ minWidth: 30, alignItems: 'center', borderRadius: 10, paddingVertical: 2, backgroundColor: changed ? theme.primarySoft : 'transparent' }}>
        <Text weight={800} color={changed ? 'primaryDark' : 'text'} style={{ fontSize: 16 }}>
          {value}
        </Text>
      </View>
      {btn(more, '+', value >= 99, () => onChange(value + 1))}
    </View>
  );
}

const REMOVE_W = 96;

/** A row you can swipe left to reveal a red Remove button. Only when `enabled`; otherwise it is just the row. */
function SwipeRow({
  enabled,
  label,
  onRemove,
  children,
}: {
  enabled: boolean;
  label: string;
  onRemove: () => void;
  children: (close: () => void, isOpen: () => boolean) => ReactNode;
}) {
  const theme = useTheme();
  const x = useRef(new Animated.Value(0)).current;
  const base = useRef(0);
  const open = useRef(false);
  const settle = (to: number) => {
    open.current = to !== 0;
    base.current = to;
    Animated.spring(x, { toValue: to, speed: 30, bounciness: 4, useNativeDriver: true }).start();
  };
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderMove: (_e, g) => x.setValue(Math.max(-REMOVE_W, Math.min(0, base.current + g.dx))),
      onPanResponderRelease: (_e, g) => settle(base.current + g.dx < -REMOVE_W / 2 || g.vx < -0.6 ? -REMOVE_W : 0),
      onPanResponderTerminate: () => settle(open.current ? -REMOVE_W : 0),
    }),
  ).current;

  if (!enabled) return <>{children(() => {}, () => false)}</>;
  return (
    <View style={{ borderRadius: 16, overflow: 'hidden', backgroundColor: theme.red }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onRemove}
        style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: REMOVE_W, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
        <Icon name="trash" color="#FFFFFF" size={20} strokeWidth={2.2} />
        <Text weight={800} style={{ color: '#FFFFFF', fontSize: 13 }}>
          {label}
        </Text>
      </Pressable>
      <Animated.View style={{ transform: [{ translateX: x }] }} {...pan.panHandlers}>
        {children(() => settle(0), () => open.current)}
      </Animated.View>
    </View>
  );
}

export default function ShopScreen() {
  const theme = useTheme();
  const toast = useToast();
  const { items, extras, excluded, shopQty, setShopQty, settings, t, language, addExtra, removeExtra, toggleExcluded } = useInventory();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [queue, setQueue] = useState<string[]>([]);

  const today = new Date();
  const lines = useMemo<ListLine[]>(
    () =>
      [...suggestedLines(items, today), ...extras.map(extraToLine)].map((line) => {
        const qty = shopQty[line.id];
        if (!qty || qty === line.qty) return line;
        return { ...line, qty, estimate: line.estimate !== undefined ? (line.estimate / line.qty) * qty : undefined };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, extras, shopQty],
  );
  const checked = lines.filter((line) => !excluded[line.id]);
  const total = estimateTotal(checked);
  const groups = groupByLocation(lines, settings.places);
  const payday = paydayDate(settings.paydayDay, today);
  const paydayLabel = payday.toLocaleDateString(language === 'ms' ? 'ms-MY' : 'en-MY', {
    day: 'numeric',
    month: 'short',
  });

  const recipients = settings.recipients;
  const isSelected = (id: string) => selected[id] ?? true;
  const chosen = recipients.filter((r) => isSelected(r.id));

  const message = () => buildWhatsAppMessage(checked, language, toISODate(addDays(today, 0)).slice(5).split('-').reverse().join('/'), settings.places);

  async function open(url: string) {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(t('shop.openFailed'));
    }
  }

  async function send() {
    if (checked.length === 0 || chosen.length === 0) return;
    const [first, ...rest] = chosen;
    setQueue(rest.map((r) => r.id));
    await open(whatsappUrl(first.phone, message()));
  }

  async function sendNext() {
    const [nextId, ...rest] = queue;
    const recipient = recipients.find((r) => r.id === nextId);
    setQueue(rest);
    if (recipient) await open(whatsappUrl(recipient.phone, message()));
  }

  function removeAdded(line: ListLine) {
    const undo = removeExtra(line.id);
    toast.show({
      message: t('shop.removed', { name: line.name }),
      actionLabel: undo ? t('toast.undo') : undefined,
      onAction: undo,
    });
  }

  function submitExtra() {
    if (draft.trim()) addExtra(draft);
    setDraft('');
    setAdding(false);
  }

  const nextRecipient = recipients.find((r) => r.id === queue[0]);

  return (
    <Screen tabBar
      footer={
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Text variant="tiny" weight={700} color="textMuted">
              {t('shop.sendTo')}
            </Text>
            {recipients.map((r) => (
              <Chip
                key={r.id}
                label={`${isSelected(r.id) ? '✓ ' : ''}${r.name}`}
                selected={isSelected(r.id)}
                onPress={() => setSelected((s) => ({ ...s, [r.id]: !isSelected(r.id) }))}
              />
            ))}
            <Chip label={t('shop.group')} onPress={() => open(whatsappShareUrl(message()))} disabled={checked.length === 0} />
          </View>
          {recipients.length === 0 ? (
            <Text variant="tiny" color="textMuted">
              {t('shop.noRecipients')}
            </Text>
          ) : null}
          {nextRecipient ? (
            <Button label={t('shop.nextRecipient', { name: nextRecipient.name })} variant="secondary" onPress={sendNext} />
          ) : (
            <Button
              label={t('shop.sendCount', { n: chosen.length })}
              variant="whatsapp"
              icon={<Icon name="chat" color={theme.onWhatsapp} size={22} strokeWidth={2} />}
              disabled={checked.length === 0 || chosen.length === 0}
              onPress={send}
            />
          )}
        </>
      }>
      <View style={{ gap: 4 }}>
        <Text variant="title">{t('shop.title')}</Text>
        <Text variant="small" color="textMuted">
          {t('shop.payday', { date: paydayLabel })} · {t('shop.estimate', { n: Math.round(total) })}
        </Text>
      </View>

      <Card tone="soft" style={{ paddingVertical: 10 }}>
        <Text variant="small" color="textSoft">
          {t('shop.note')}
        </Text>
      </Card>

      {groups.length === 0 ? (
        <Text variant="body" color="textMuted">
          {t('shop.empty')}
        </Text>
      ) : (
        groups.map((group) => (
          <View key={group.location} style={{ gap: 8, marginTop: 4 }}>
            <Text variant="label" color="textMuted">
              {sectionLabel(group.location, language, settings.places)}
            </Text>
            {group.lines.map((line) => {
              const on = !excluded[line.id];
              const reason =
                line.reason === 'low' ? t('shop.reasonLow') : line.reason === 'finished' ? t('shop.reasonFinished') : line.reason === 'expiring' ? t('shop.reasonExpiring') : t('shop.reasonExtra');
              const isExtra = line.reason === 'extra';
              return (
                <SwipeRow
                  key={line.id}
                  enabled={isExtra}
                  label={t('shop.remove')}
                  onRemove={() => removeAdded(line)}>
                  {(close, isOpen) => (
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${line.name} × ${line.qty}`}
                  accessibilityActions={isExtra ? [{ name: 'remove', label: t('shop.remove') }] : undefined}
                  onAccessibilityAction={(e) => {
                    if (e.nativeEvent.actionName === 'remove') removeAdded(line);
                  }}
                  onPress={() => (isOpen() ? close() : toggleExcluded(line.id))}
                  onLongPress={isExtra ? () => removeAdded(line) : undefined}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    minHeight: 56,
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    borderWidth: 1,
                    borderRadius: 16,
                  }}>
                  <View
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 7,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: on ? theme.primary : 'transparent',
                      borderWidth: on ? 0 : 2,
                      borderColor: theme.border,
                    }}>
                    {on ? <Icon name="check" color={theme.onPrimary} size={16} strokeWidth={3} /> : null}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text variant="h3" style={{ opacity: on ? 1 : 0.5 }}>
                      {line.name}
                    </Text>
                    <Text variant="tiny" color="textMuted">
                      {isExtra ? t('shop.reasonExtraHint') : reason}
                      {line.estimate !== undefined ? ` · RM ${line.estimate.toFixed(2)}` : ''}
                    </Text>
                  </View>
                  <QtyStepper
                    value={line.qty}
                    changed={line.reason === 'extra' ? line.qty !== 1 : shopQty[line.id] !== undefined}
                    onChange={(n) => setShopQty(line.id, n)}
                    name={line.name}
                    less={t('shop.qtyLess', { name: line.name })}
                    more={t('shop.qtyMore', { name: line.name })}
                  />
                </Pressable>
                  )}
                </SwipeRow>
              );
            })}
          </View>
        ))
      )}

      {adding ? (
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TextInput
            autoFocus
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={submitExtra}
            returnKeyType="done"
            placeholder={t('shop.addPlaceholder')}
            placeholderTextColor={theme.textMuted}
            // Closing the keyboard (tap away, back button) with nothing typed puts the dashed button back.
            onBlur={() => {
              if (!draft.trim()) setAdding(false);
            }}
            accessibilityLabel={t('shop.addPlaceholder')}
            style={{
              flex: 1,
              minHeight: 48,
              paddingHorizontal: 14,
              borderRadius: 14,
              borderWidth: 1.5,
              borderColor: theme.primary,
              backgroundColor: theme.surface,
              color: theme.text,
              fontFamily: fontFor(600),
              fontSize: 15,
            }}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.cancel')}
            onPress={() => {
              setDraft('');
              setAdding(false);
            }}
            style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border }}>
            <Icon name="close" color={theme.textMuted} size={18} strokeWidth={2.4} />
          </Pressable>
          <Button label={t('common.add')} small onPress={submitExtra} />
        </View>
      ) : (
        <Button
          label={t('shop.addOther')}
          variant="dashed"
          icon={<Icon name="plus" color={theme.primaryDark} size={20} strokeWidth={2.2} />}
          onPress={() => setAdding(true)}
        />
      )}
    </Screen>
  );
}
