import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Alert, Animated, BackHandler, Keyboard, Linking, PanResponder, Pressable, TextInput, View } from 'react-native';

import { Button } from '@/components/button';
import { Icon } from '@/components/icons';
import { Screen } from '@/components/screen';
import { useToast } from '@/components/toast';
import { Text } from '@/components/text';
import { fontFor, Shadow } from '@/constants/theme';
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

/** The quantity: a small "× 2" chip. Tap it and − and + open in place; tap the number to close them again. */
function QtyControl({
  value,
  changed,
  open,
  onToggle,
  onChange,
  edit,
  less,
  more,
}: {
  value: number;
  changed: boolean;
  open: boolean;
  onToggle: () => void;
  onChange: (n: number) => void;
  edit: string;
  less: string;
  more: string;
}) {
  const theme = useTheme();
  if (!open) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={edit}
        hitSlop={8}
        onPress={onToggle}
        style={{ minWidth: 44, height: 32, paddingHorizontal: 10, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: changed ? theme.primarySoft : theme.border }}>
        <Text weight={800} color={changed ? 'primaryDark' : 'text'} style={{ fontSize: 14 }}>
          {`× ${value}`}
        </Text>
      </Pressable>
    );
  }
  const btn = (label: string, sign: '−' | '+', disabled: boolean, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : 1 }}>
      <Text weight={700} color={sign === '+' ? 'primary' : 'textMuted'} style={{ fontSize: 22, lineHeight: 26 }}>
        {sign}
      </Text>
    </Pressable>
  );
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', backgroundColor: theme.surface, borderRadius: 20, padding: 2 }, Shadow.card]}>
      {btn(less, '−', value <= 1, () => onChange(value - 1))}
      <Pressable accessibilityRole="button" accessibilityLabel={edit} onPress={onToggle} style={{ minWidth: 24, height: 34, alignItems: 'center', justifyContent: 'center' }}>
        <Text weight={800} color={changed ? 'primaryDark' : 'text'} style={{ fontSize: 16 }}>
          {value}
        </Text>
      </Pressable>
      {btn(more, '+', value >= 99, () => onChange(value + 1))}
    </View>
  );
}

/** The name of one of your own items, edited in place like a note. Done on the keyboard (or tapping away) saves it. */
function NameEdit({
  initial,
  placeholder,
  onSave,
  onEmpty,
}: {
  initial: string;
  placeholder: string;
  onSave: (name: string) => void;
  onEmpty: () => void;
}) {
  const theme = useTheme();
  const [value, setValue] = useState(initial);
  // Start with the cursor at the end of the text (nothing highlighted), then let the user move it freely.
  const [selection, setSelection] = useState<{ start: number; end: number } | undefined>({ start: initial.length, end: initial.length });
  const done = useRef(false);
  const latest = useRef(value);
  latest.current = value;
  const finish = () => {
    if (done.current) return;
    done.current = true;
    const next = latest.current.trim();
    if (next) onSave(next);
    else onEmpty();
  };
  // Android: the first Back press closes the keyboard, and that saves and leaves edit mode (the screen stays).
  // Back with no keyboard showing does the same instead of leaving the screen.
  useEffect(() => {
    const hide = Keyboard.addListener('keyboardDidHide', finish);
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      finish();
      return true;
    });
    return () => {
      hide.remove();
      back.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <TextInput
      autoFocus
      value={value}
      selection={selection}
      onSelectionChange={() => setSelection(undefined)}
      onChangeText={setValue}
      onSubmitEditing={finish}
      onBlur={finish}
      returnKeyType="done"
      placeholder={placeholder}
      placeholderTextColor={theme.textMuted}
      accessibilityLabel={placeholder}
      style={{ color: theme.text, fontFamily: fontFor(700), fontSize: 16, paddingVertical: 0, minHeight: 22, borderBottomWidth: 1.5, borderBottomColor: theme.primary }}
    />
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
    <View style={{ overflow: 'hidden', backgroundColor: theme.red }}>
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
  const { items, extras, excluded, shopQty, setShopQty, settings, t, language, addExtra, renameExtra, removeExtra, toggleExcluded } = useInventory();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  // The row whose − and + are open.
  const [editing, setEditing] = useState<string | null>(null);
  // The own item whose name is being edited.
  const [renaming, setRenaming] = useState<string | null>(null);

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

  const recipient = settings.recipients[0];

  const message = () => buildWhatsAppMessage(checked, language, toISODate(addDays(today, 0)).slice(5).split('-').reverse().join('/'), settings.places);

  async function open(url: string) {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(t('shop.openFailed'));
    }
  }

  /** One tap to the default person. */
  async function send() {
    if (checked.length === 0 || !recipient) return;
    await open(whatsappUrl(recipient.phone, message()));
  }

  /** WhatsApp's own picker: tick one person, many people or groups, and send once. */
  async function pickInWhatsApp() {
    if (checked.length === 0) return;
    await open(whatsappShareUrl(message()));
  }

  function removeAdded(line: ListLine) {
    const undo = removeExtra(line.id);
    toast.show({
      message: t('shop.removed', { name: line.name }),
      actionLabel: undo ? t('toast.undo') : undefined,
      onAction: undo,
    });
  }

  /** Saved a new name for one of your own items. */
  function saveName(line: ListLine, name: string) {
    setRenaming(null);
    if (name !== line.name) renameExtra(line.id, name);
  }

  /** Cleared the whole text: ask before removing the item (Undo is offered after). */
  function emptyName(line: ListLine) {
    setRenaming(null);
    Alert.alert(t('shop.removeAsk', { name: line.name }), undefined, [
      { text: t('shop.keep'), style: 'cancel' },
      { text: t('shop.remove'), style: 'destructive', onPress: () => removeAdded(line) },
    ]);
  }

  function submitExtra() {
    if (draft.trim()) addExtra(draft);
    setDraft('');
    setAdding(false);
  }

  return (
    <Screen tabBar floatingFooter
      footer={
        recipient ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Button
              label={t('shop.choose')}
              variant="secondary"
              small
              icon={<Icon name="user" color={theme.primaryDark} size={20} strokeWidth={2} />}
              style={{ minHeight: 52, paddingHorizontal: 18, ...Shadow.card }}
              disabled={checked.length === 0}
              onPress={pickInWhatsApp}
            />
            <Button
              label={t('shop.sendToName', { name: recipient.name })}
              variant="whatsapp"
              icon={<Icon name="chat" color={theme.onWhatsapp} size={22} strokeWidth={2} />}
              small
              style={{ flex: 1, minHeight: 52, ...Shadow.card }}
              disabled={checked.length === 0}
              onPress={send}
            />
          </View>
        ) : (
          <View style={{ gap: 6, alignItems: 'center' }}>
            <Button
              label={t('shop.sendShort')}
              variant="whatsapp"
              icon={<Icon name="chat" color={theme.onWhatsapp} size={22} strokeWidth={2} />}
              small
              style={{ alignSelf: 'stretch', minHeight: 52, ...Shadow.card }}
              disabled={checked.length === 0}
              onPress={pickInWhatsApp}
            />
            <Text variant="tiny" color="textMuted">
              {t('shop.chooseHint')}
            </Text>
          </View>
        )
      }>
      <View style={{ gap: 4 }}>
        <Text variant="title">{t('shop.title')}</Text>
        <Text variant="small" color="textMuted">
          {t('shop.payday', { date: paydayLabel })} · {t('shop.estimate', { n: Math.round(total) })}
        </Text>
        <Text variant="small" color="textMuted" style={{ marginTop: 4 }}>
          {t('shop.note')}
        </Text>
      </View>

      {groups.length === 0 ? (
        <Text variant="body" color="textMuted">
          {t('shop.empty')}
        </Text>
      ) : (
        groups.map((group) => (
          <View key={group.location} style={{ marginTop: 12 }}>
            <Text variant="label" color="textMuted" style={{ marginBottom: 2 }}>
              {sectionLabel(group.location, language, settings.places)}
            </Text>
            {group.lines.map((line) => {
              const on = !excluded[line.id];
              const reason =
                line.reason === 'low' ? t('shop.reasonLow') : line.reason === 'finished' ? t('shop.reasonFinished') : line.reason === 'expiring' ? t('shop.reasonExpiring') : t('shop.reasonExtra');
              const isExtra = line.reason === 'extra';
              const rowStyle = {
                flexDirection: 'row' as const,
                alignItems: 'center' as const,
                gap: 12,
                minHeight: 60,
                paddingVertical: 10,
                backgroundColor: theme.bg,
                borderBottomColor: theme.border,
                borderBottomWidth: 1,
              };
              const tick = (checkedOn: boolean) => (
                <View
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: checkedOn ? theme.primary : 'transparent',
                    borderWidth: checkedOn ? 0 : 2,
                    borderColor: theme.textMuted,
                  }}>
                  {checkedOn ? <Icon name="check" color={theme.onPrimary} size={16} strokeWidth={3} /> : null}
                </View>
              );
              const qty = (l: ListLine) => (
                <QtyControl
                  value={l.qty}
                  changed={l.reason === 'extra' ? l.qty !== 1 : shopQty[l.id] !== undefined}
                  open={editing === l.id}
                  onToggle={() => setEditing(editing === l.id ? null : l.id)}
                  onChange={(n) => setShopQty(l.id, n)}
                  edit={t('shop.qtyEdit', { name: l.name })}
                  less={t('shop.qtyLess', { name: l.name })}
                  more={t('shop.qtyMore', { name: l.name })}
                />
              );
              return (
                <SwipeRow
                  key={line.id}
                  enabled={isExtra}
                  label={t('shop.remove')}
                  onRemove={() => removeAdded(line)}>
                  {(close, isOpen) => (
                isExtra ? (
                <View
                  accessibilityActions={[{ name: 'remove', label: t('shop.remove') }]}
                  onAccessibilityAction={(e) => {
                    if (e.nativeEvent.actionName === 'remove') removeAdded(line);
                  }}
                  style={rowStyle}>
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={`${line.name} × ${line.qty}`}
                    hitSlop={10}
                    onPress={() => {
                      setEditing(null);
                      if (isOpen()) close();
                      else toggleExcluded(line.id);
                    }}>
                    {tick(on)}
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityHint={t('shop.reasonExtraHint')}
                    onPress={() => {
                      setEditing(null);
                      if (isOpen()) close();
                      else setRenaming(line.id);
                    }}
                    onLongPress={() => removeAdded(line)}
                    style={{ flex: 1, minHeight: 40, justifyContent: 'center' }}>
                    {renaming === line.id ? (
                      <NameEdit
                        initial={line.name}
                        placeholder={t('shop.addPlaceholder')}
                        onSave={(name) => saveName(line, name)}
                        onEmpty={() => emptyName(line)}
                      />
                    ) : (
                      <Text variant="h3" numberOfLines={2} style={{ opacity: on ? 1 : 0.5 }}>
                        {line.name}
                      </Text>
                    )}
                    <Text variant="tiny" color="textMuted">
                      {t('shop.reasonExtraHint')}
                    </Text>
                  </Pressable>
                  {qty(line)}
                </View>
                ) : (
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${line.name} × ${line.qty}`}
                  onPress={() => {
                    setEditing(null);
                    if (isOpen()) close();
                    else toggleExcluded(line.id);
                  }}
                  style={rowStyle}>
                  {tick(on)}
                  <View style={{ flex: 1 }}>
                    <Text variant="h3" numberOfLines={2} style={{ opacity: on ? 1 : 0.5 }}>
                      {line.name}
                    </Text>
                    <Text variant="tiny" color="textMuted">
                      {reason}
                      {line.estimate !== undefined ? ` · RM ${line.estimate.toFixed(2)}` : ''}
                    </Text>
                  </View>
                  {qty(line)}
                </Pressable>
                )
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
