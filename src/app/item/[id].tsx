import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { useStatusLabel } from '@/components/item-row';
import { PhotoTile } from '@/components/photo-tile';
import { isCountedWhole, lowStep, UNIT_CHOICES, unitPickLabel, unitPlural, unitSingular } from '@/lib/units';
import { ItemInfoRow } from '@/components/item-info-row';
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
import { summarizeUsage } from '@/lib/usage';
import { useInventory } from '@/store/inventory';
import type { Category, Item, Location, Unit } from '@/types';

const CATEGORIES: Category[] = ['fresh', 'pantry', 'household', 'toiletries'];

export default function ItemDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const { items, t, settings, language, removePack, deleteItem, excluded, toggleExcluded, updateItem, usage } = useInventory();
  const statusLabel = useStatusLabel();
  const item = items.find((candidate) => candidate.id === id);
  const [editing, setEditing] = useState(false);
  const [viewing, setViewing] = useState(false);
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
  const [lowAt, setLowAt] = useState(1);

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
  const unitWord = unitSingular(t, item.unit).toLowerCase();
  const perWeek = summarizeUsage(item, usage).perWeek;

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
        {!editing && !batchId ? (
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
                setLowAt(item.minStock);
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
              <Chip key={u} label={unitPickLabel(t, u)} selected={unit === u} onPress={() => setUnit(u as Unit)} />
            ))}
          </View>
          <Text variant="label" color="textMuted">
            {t('item.lowTitle')}
          </Text>
          <Card style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <Text variant="h3" style={{ flex: 1 }}>
                {t('item.lowWhen')}
              </Text>
              <Stepper
                value={lowAt}
                min={lowStep(unit).min}
                step={lowStep(unit).step}
                display={`${lowAt} ${(lowAt === 1 ? unitSingular(t, unit) : unitPlural(t, unit)).toLowerCase()}`}
                onChange={setLowAt}
                decreaseLabel={`${t('item.lowWhen')} −`}
                increaseLabel={`${t('item.lowWhen')} +`}
              />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <Text variant="small" color="textMuted" style={{ flex: 1 }}>
                {t('item.lowHave', { n: Math.round(unitsLeft(item) * 10) / 10, unit: unitPlural(t, unit).toLowerCase() })}
              </Text>
              <Pill
                label={item.quantity <= 0 ? t('status.finished') : unitsLeft(item) <= lowAt ? t('status.low') : t('status.fine')}
                tone={item.quantity <= 0 ? 'red' : unitsLeft(item) <= lowAt ? 'amber' : 'green'}
              />
            </View>
            {perWeek !== null && perWeek > 0 ? (
              <Text variant="tiny" color="textMuted">
                {t('item.lowHint', {
                  rate: (Math.round(perWeek * 10) / 10).toString(),
                  unit: unitPlural(t, unit).toLowerCase(),
                  at: `${lowAt} ${(lowAt === 1 ? unitSingular(t, unit) : unitPlural(t, unit)).toLowerCase()}`,
                  days: Math.max(1, Math.round(lowAt / (perWeek / 7))),
                })}
              </Text>
            ) : null}
          </Card>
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
                  minStock: lowAt,
                  // Pieces have no half-full open pack, so reset it.
                  ...(isCountedWhole(unit) ? { level: 1 } : {}),
                });
                setEditing(false);
              }}
            />
          </View>
        </View>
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

      <ItemInfoRow item={item} />

      <View style={{ alignItems: 'center', gap: 2 }}>
        <Button
          label={t('item.update')}
          icon={<Icon name="updown" color={theme.onPrimary} size={22} strokeWidth={1.6} />}
          style={{ alignSelf: 'stretch', minHeight: 56 }}
          onPress={() => router.push({ pathname: '/update/[id]', params: { id: item.id } })}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('item.throwOne', { unit: unitWord })}
          disabled={item.quantity <= 0}
          hitSlop={6}
          onPress={() => {
            const undo = removePack(item.id, 'thrown');
            afterAnim.current = undo
              ? { undo, message: t('toast.thrown', { name: item.name, qty: Math.max(0, item.quantity - 1) }) }
              : null;
            setUsedAnim('thrown');
          }}
          style={({ pressed }) => ({
            minHeight: 44,
            paddingHorizontal: 14,
            marginTop: 4,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            opacity: item.quantity <= 0 ? 0.4 : pressed ? 0.6 : 1,
          })}>
          <Icon name="trash" color={theme.redText} size={18} />
          <Text weight={800} color="redText" style={{ fontSize: 15 }}>
            {t('item.throwOne', { unit: unitWord })}
          </Text>
        </Pressable>
        <Text variant="tiny" color="textMuted" style={{ textAlign: 'center', marginTop: -2 }}>
          {t('item.throwNote', { unit: unitWord })}
        </Text>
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
      <UsedAnimation visible={usedAnim !== null} kind={usedAnim ?? 'used'} unit={unitSingular(t, item.unit).toLowerCase()} onDone={() => {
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

