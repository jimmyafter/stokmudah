import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { useStatusLabel } from '@/components/item-row';
import { PhotoTile } from '@/components/photo-tile';
import { isCountedWhole, UNIT_CHOICES, unitPlural, unitSingular } from '@/lib/units';
import { UpdateStock } from '@/components/update-stock';
import { useToast } from '@/components/toast';
import { PlacePicker } from '@/components/place-picker';
import { placeName } from '@/lib/places';
import { PhotoViewer } from '@/components/photo-viewer';
import { deletePhotoFile } from '@/lib/photo';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
import { DateInput } from '@/components/date-input';
import { Stepper } from '@/components/stepper';
import { Icon } from '@/components/icons';
import { Pill } from '@/components/pill';
import { ConfirmSheet } from '@/components/confirm-sheet';
import { UsedAnimation } from '@/components/used-animation';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { fontFor, Shadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDays, levelLabel } from '@/i18n';
import { daysUntil, formatUserDate, toISODate, parseISODate, parseUserDate } from '@/lib/dates';
import { unitsLeft } from '@/lib/stock';
import { useInventory } from '@/store/inventory';
import type { Category, Item, Location, Unit } from '@/types';

const CATEGORIES: Category[] = ['fresh', 'pantry', 'household', 'toiletries'];

export default function ItemDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const { items, t, settings, language, removePack, deleteItem, excluded, toggleExcluded, updateItem } = useInventory();
  const statusLabel = useStatusLabel();
  const item = items.find((candidate) => candidate.id === id);
  const [editing, setEditing] = useState(false);
  const [viewing, setViewing] = useState(false);
  const [updating, setUpdating] = useState(false);
  // The sheet opens at about 60% of the screen. While Update is open it goes to full height so
  // the whole panel is visible; it can still be dragged down or dismissed as usual.
  const navigation = useNavigation();
  const sheetTouched = useRef(false);
  useEffect(() => {
    // Leave the layout's own options alone until Update is opened for the first time.
    if (!updating && !sheetTouched.current) return;
    sheetTouched.current = true;
    navigation.setOptions({ sheetAllowedDetents: updating ? [1] : [0.62, 1] });
  }, [navigation, updating]);
  const [usedCount, setUsedCount] = useState(1);
  const [askDelete, setAskDelete] = useState(false);
  const [usedAnim, setUsedAnim] = useState<'used' | 'thrown' | null>(null);
  // The message and Undo for the last Used it / Throw away. They show once the animation ends.
  const afterAnim = useRef<{ message: string; undo: () => void } | null>(null);
  const toast = useToast();
  const [batchId, setBatchId] = useState<string | null>(null);
  const [batchQty, setBatchQty] = useState(1);
  const [batchDate, setBatchDate] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('pantry');
  const [location, setLocation] = useState<Location>('kitchen');
  const [unit, setUnit] = useState<Unit>('pack');

  if (!item) {
    return (
      <Screen insetTop={false} contentStyle={{ paddingTop: 28 }}>
        <Text variant="body" color="textMuted">
          {t('item.notFound')}
        </Text>
      </Screen>
    );
  }

  const { label, tone } = statusLabel(item);
  const onList = excluded[item.id] === false;
  const batches = [...item.batches].sort((a, b) =>
    (a.expiry ?? '9999-12-31').localeCompare(b.expiry ?? '9999-12-31'),
  );
  const locale = language === 'ms' ? 'ms-MY' : 'en-MY';

  return (
    <Screen
      insetBottom
      insetTop={false}
      contentStyle={{ paddingTop: 28 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <PhotoTile
          name={item.name}
          photo={item.photo}
          size={64}
          onView={() => setViewing(true)}
          onChange={(photo, photoFull) => {
            deletePhotoFile(item.photoFull);
            updateItem(item.id, { photo, photoFull });
          }}
        />
        <View style={{ flex: 1, gap: 3 }}>
          <Text variant="title" style={{ fontSize: 24, lineHeight: 30 }}>
            {item.name}
          </Text>
          <Text variant="small" color="textMuted">
            {t(`cat.${item.category}` as const)} · {placeName(t, settings.places, item.location)}
          </Text>
          <Pill label={label} tone={tone} />
        </View>
        {!editing && !updating && !batchId ? (
          <View style={{ gap: 8 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={onList ? t('item.addedToList') : t('item.addToList')}
              accessibilityState={{ selected: onList }}
              onPress={() => {
                toggleExcluded(item.id);
                toast.show({ message: t(onList ? 'toast.listRemoved' : 'toast.listAdded', { name: item.name }) });
              }}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: onList ? theme.primary : theme.surface,
                alignItems: 'center',
                justifyContent: 'center',
                ...Shadow.card,
              }}>
              <Icon name="shop" color={onList ? theme.onPrimary : theme.text} size={19} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('item.edit')}
              onPress={() => {
                setName(item.name);
                setCategory(item.category);
                setLocation(item.location);
                setUnit(item.unit ?? 'pack');
                setEditing(true);
              }}
              style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: theme.surface, alignItems: 'center', justifyContent: 'center', ...Shadow.card }}>
              <Icon name="edit" color={theme.text} size={19} />
            </Pressable>
          </View>
        ) : null}
      </View>

      {editing ? (
        <View style={{ gap: 12 }}>
          <Text variant="label" color="textMuted">
            {t('add.name')}
          </Text>
          <TextInput
            value={name}
            onChangeText={setName}
            accessibilityLabel={t('add.name')}
            style={{
              minHeight: 52,
              paddingHorizontal: 14,
              borderRadius: 20,
              backgroundColor: theme.surface,
              color: theme.text,
              fontFamily: fontFor(700),
              fontSize: 16,
            }}
          />
          <Text variant="label" color="textMuted">
            {t('add.category')}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {CATEGORIES.map((c) => (
              <Chip key={c} label={t(`cat.${c}` as const)} selected={category === c} onPress={() => setCategory(c)} />
            ))}
          </View>
          <Text variant="label" color="textMuted">
            {t('add.location')}
          </Text>
          <PlacePicker value={location} onChange={setLocation} />
          <Text variant="label" color="textMuted">
            {t('add.unit')}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {UNIT_CHOICES.filter((u) => u !== 'carton').map((u) => (
              <Chip key={u} label={unitSingular(t, u)} selected={unit === u} onPress={() => setUnit(u as Unit)} />
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
            <Button label={t('common.cancel')} variant="secondary" style={{ flex: 1 }} onPress={() => setEditing(false)} />
            <Button
              label={t('common.save')}
              style={{ flex: 1 }}
              disabled={!name.trim()}
              onPress={() => {
                updateItem(item.id, {
                  name: name.trim(),
                  category,
                  location,
                  unit,
                  // Pieces have no half-full open pack, so reset it.
                  ...(isCountedWhole(unit) ? { level: 1 } : {}),
                });
                setEditing(false);
              }}
            />
          </View>
        </View>
      ) : updating ? (
        <>
          <InfoRow item={item} />
          <UpdateStock
            item={item}
            onClose={() => setUpdating(false)}
            onUsed={(count, undo) => {
              afterAnim.current = undo
                ? { undo, message: t('toast.used', { name: item.name, n: count, qty: Math.max(0, item.quantity - count) }) }
                : null;
              setUsedCount(count);
              setUsedAnim('used');
            }}
          />
        </>
      ) : batchId ? (
        <View style={{ gap: 12 }}>
          <Text variant="h2">{t('batch.edit')}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text variant="h3">{unitPlural(t, item.unit)}</Text>
            <Stepper
              value={batchQty}
              min={1}
              onChange={setBatchQty}
              decreaseLabel={`${unitPlural(t, item.unit)} −`}
              increaseLabel={`${unitPlural(t, item.unit)} +`}
            />
          </View>
          <Text variant="label" color="textMuted">
            {t('add.expiry')}
          </Text>
          <DateInput text={batchDate} label={t('add.expiry')} onChangeText={setBatchDate} />
          <Chip label={t('batch.expiryNone')} selected={batchDate === ''} onPress={() => setBatchDate('')} />
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
            <Button label={t('common.cancel')} variant="secondary" style={{ flex: 1 }} onPress={() => setBatchId(null)} />
            <Button
              label={t('common.save')}
              style={{ flex: 1 }}
              disabled={batchDate !== '' && parseUserDate(batchDate) === null}
              onPress={() => {
                const expiry = batchDate === '' ? undefined : (parseUserDate(batchDate) ?? undefined);
                const old = item.batches.find((b) => b.id === batchId);
                if (!old) return setBatchId(null);
                updateItem(item.id, {
                  batches: item.batches.map((b) => (b.id === batchId ? { ...b, quantity: batchQty, expiry, updatedAt: toISODate(new Date()) } : b)),
                  quantity: Math.max(0, item.quantity - old.quantity + batchQty),
                });
                setBatchId(null);
              }}
            />
          </View>
          <Button
            label={t('batch.remove')}
            variant="danger"
            small
            onPress={() => {
              const old = item.batches.find((b) => b.id === batchId);
              if (!old) return setBatchId(null);
              updateItem(item.id, {
                batches: item.batches.filter((b) => b.id !== batchId),
                quantity: Math.max(0, item.quantity - old.quantity),
              });
              setBatchId(null);
            }}
          />
        </View>
      ) : (
        <>

      <InfoRow item={item} />

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button
          label={t('item.update')}
          icon={<Icon name="updown" color={theme.onPrimary} size={20} strokeWidth={1.6} />}
          style={{ flex: 1 }}
          onPress={() => setUpdating(true)}
        />
        <Button
          label={t('item.throwAway')}
          variant="danger"
          icon={<Icon name="trash" color={theme.redText} size={19} />}
          style={{ flex: 1 }}
          disabled={item.quantity <= 0}
          onPress={() => {
            const undo = removePack(item.id, 'thrown');
            afterAnim.current = undo
              ? { undo, message: t('toast.thrown', { name: item.name, qty: Math.max(0, item.quantity - 1) }) }
              : null;
            setUsedCount(1);
            setUsedAnim('thrown');
          }}
        />
      </View>

      <Text variant="h2" style={{ marginTop: 6 }}>
        {t('item.batches')}
      </Text>
      <Text variant="tiny" color="textMuted" style={{ marginTop: -6 }}>
        {t('batch.hint')}
      </Text>
      <View style={{ gap: 8 }}>
        {batches.map((batch) => {
          const days = batch.expiry ? daysUntil(batch.expiry) : null;
          return (
            <Pressable
              key={batch.id}
              accessibilityRole="button"
              accessibilityLabel={t('batch.edit')}
              onPress={() => {
                setBatchId(batch.id);
                setBatchQty(batch.quantity);
                setBatchDate(formatUserDate(batch.expiry));
              }}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
              <View style={{ flex: 1 }}>
                <Text variant="h3">
                  {batch.quantity} × {unitPlural(t, item.unit)}
                </Text>
                <Text variant="small" color="textMuted">
                  {batch.expiry
                    ? t('item.expires', {
                        date: parseISODate(batch.expiry).toLocaleDateString(locale, { day: 'numeric', month: 'short' }),
                      })
                    : t('item.noExpiry')}
                </Text>
                {batch.updatedAt ? (
                  <Text variant="tiny" color="textMuted">
                    {t('batch.updated', {
                      date: parseISODate(batch.updatedAt).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }),
                    })}
                  </Text>
                ) : null}
              </View>
              {days !== null ? (
                <Pill label={formatDays(t, days)} tone={days < 0 ? 'red' : days <= item.warnDays ? 'red' : 'green'} />
              ) : null}
            </Card>
            </Pressable>
          );
        })}
      </View>

      {item.price !== undefined ? (
        <Text variant="small" color="textMuted">
          {t('item.lastBought', { price: item.price.toFixed(2) })}
          {item.store ? ` · ${item.store}` : ''}
        </Text>
      ) : null}

      <Button
        label={t('item.delete')}
        small
        variant="ghost"
        onPress={() => setAskDelete(true)}
      />
        </>
      )}
      <UsedAnimation visible={usedAnim !== null} kind={usedAnim ?? 'used'} count={usedCount} onDone={() => {
          setUsedAnim(null);
          const pending = afterAnim.current;
          afterAnim.current = null;
          if (pending) toast.show({ message: pending.message, actionLabel: t('toast.undo'), onAction: pending.undo });
        }}
      />
      <ConfirmSheet
        visible={askDelete}
        icon="trash"
        tone="red"
        title={t('item.deleteTitle', { name: item.name })}
        body={t('item.deleteBody')}
        keepLabel={t('item.deleteKeep')}
        confirmLabel={t('item.deleteConfirm')}
        onKeep={() => setAskDelete(false)}
        onConfirm={() => {
          setAskDelete(false);
          deletePhotoFile(item.photoFull);
          deleteItem(item.id);
          router.back();
        }}
      />
      <PhotoViewer uri={viewing ? (item.photoFull ?? item.photo) : undefined} title={item.name} onClose={() => setViewing(false)} />
    </Screen>
  );
}

/**
 * What the item has now: plain text, no boxes, because it is information and not something to tap.
 * "Current packs" is what the Update panel below changes.
 */
function InfoRow({ item }: { item: Item }) {
  const theme = useTheme();
  const { t } = useInventory();
  const whole = isCountedWhole(item.unit);
  const current = t('item.current', { unit: unitPlural(t, item.unit).toLowerCase() });
  const columns = [
    ...(whole ? [] : [{ label: t('item.open'), value: levelLabel(t, item.level) }]),
    { label: current.charAt(0).toUpperCase() + current.slice(1), value: String(item.quantity) },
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
