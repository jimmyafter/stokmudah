import { useEffect, useMemo, useRef, useState } from 'react';
import { router, usePreventRemove } from 'expo-router';
import { Pressable, TextInput, View } from 'react-native';

import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { ChipScroller } from '@/components/chip-scroller';
import { DateInput } from '@/components/date-input';
import { ConfirmSheet } from '@/components/confirm-sheet';
import { isCountedWhole, UNIT_CHOICES, unitPickLabel, unitPlural, unitSingular, type UnitChoice } from '@/lib/units';
import type { Unit } from '@/types';
import { PlacePicker } from '@/components/place-picker';
import { placeName } from '@/lib/places';
import { PhotoTile } from '@/components/photo-tile';
import { LevelSlider } from '@/components/level-slider';
import { Screen, useRevealOnFocus, type Measurable } from '@/components/screen';
import { Stepper } from '@/components/stepper';
import { Text } from '@/components/text';
import { fontFor, Shadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { addDays, addMonths, parseUserDate, toISODate } from '@/lib/dates';
import { levelLabel, type TKey } from '@/i18n';
import { useInventory, type NewPurchase } from '@/store/inventory';
import type { Category, Location } from '@/types';

const CATEGORIES: Category[] = ['fresh', 'pantry', 'household', 'toiletries'];

export type ExpiryChoice = 'none' | '3d' | '1w' | '2w' | '1m' | '6m' | '1y';
export const EXPIRY: { id: ExpiryChoice; key: TKey }[] = [
  { id: 'none', key: 'add.noExpiry' },
  { id: '3d', key: 'add.in3d' },
  { id: '1w', key: 'add.in1w' },
  { id: '2w', key: 'add.in2w' },
  { id: '1m', key: 'add.in1m' },
  { id: '6m', key: 'add.in6m' },
  { id: '1y', key: 'add.in1y' },
];

export function expiryDate(choice: ExpiryChoice): string | undefined {
  const now = new Date();
  switch (choice) {
    case '3d': return toISODate(addDays(now, 3));
    case '1w': return toISODate(addDays(now, 7));
    case '2w': return toISODate(addDays(now, 14));
    case '1m': return toISODate(addMonths(now, 1));
    case '6m': return toISODate(addMonths(now, 6));
    case '1y': return toISODate(addMonths(now, 12));
    default: return undefined;
  }
}

interface AddItemFormProps {
  initialName: string;
  barcode?: string;
  initialCategory?: Category;
  /** Thumbnail from the scan, saved with the item. */
  photo?: string;
  photoFull?: string;
  /** An exact date (YYYY-MM-DD), for example read from a photo of the pack. */
  initialExpiry?: string;
  /** Shown above the form, for example "Product found". */
  banner?: string;
  onSave: (purchase: NewPurchase) => void;
  onCancel: () => void;
}

export function AddItemForm({ initialName, barcode, initialCategory, initialExpiry, photo, photoFull, banner, onSave, onCancel }: AddItemFormProps) {
  const theme = useTheme();
  const { t, items, settings, wouldExceedLimit } = useInventory();
  const [pickedBarcode, setPickedBarcode] = useState<string | undefined>();
  const [typed, setTyped] = useState(false);
  const [itemPhoto, setItemPhoto] = useState<string | undefined>(photo);
  const [itemPhotoFull, setItemPhotoFull] = useState<string | undefined>(photoFull);
  const [name, setName] = useState(initialName);
  const [count, setCount] = useState(1);
  const [unitChoice, setUnitChoice] = useState<UnitChoice>('pack');
  const [perCarton, setPerCarton] = useState(12);
  /** What is inside a carton/box: packs (milk cartons) or pieces (a box of eggs). */
  const [inner, setInner] = useState<'pack' | 'piece'>('pack');
  const byCarton = unitChoice === 'carton';
  const packs = byCarton ? count * perCarton : count;
  const storedUnit: Unit = byCarton ? inner : (unitChoice as Unit);
  const [level, setLevel] = useState(1);
  const [category, setCategory] = useState<Category>(initialCategory ?? 'pantry');
  const [location, setLocation] = useState<Location>('kitchen');
  const [expiry, setExpiry] = useState<ExpiryChoice | 'scanned' | 'manual'>(initialExpiry ? 'scanned' : 'none');
  const expiryIndex =
    expiry === 'scanned' ? 0 : expiry === 'manual' ? -1 : EXPIRY.findIndex((c) => c.id === expiry) + (initialExpiry ? 1 : 0);
  const [dateText, setDateText] = useState('');
  const manualDate = parseUserDate(dateText);
  const [price, setPrice] = useState('');
  // With Carton chosen the box asks for the carton's price (what the receipt shows); the item stores the price per piece or pack.
  const typedPrice = parseFloat(price.replace(',', '.'));
  const unitPrice = Number.isFinite(typedPrice) ? (byCarton ? typedPrice / perCarton : typedPrice) : undefined;
  const innerWord = unitSingular(t, byCarton ? inner : unitChoice).toLowerCase();
  const [missingName, setMissingName] = useState(false);
  const nameBlock = useRef<Measurable | null>(null);
  const suggestBlock = useRef<Measurable | null>(null);

  // Warn before losing what was typed. A scanned form counts as started too, since the scan is already spent.
  const started =
    name.trim() !== '' ||
    !!barcode ||
    !!pickedBarcode ||
    !!itemPhoto ||
    !!initialExpiry ||
    count !== 1 ||
    unitChoice !== 'pack' ||
    level !== 1 ||
    category !== (initialCategory ?? 'pantry') ||
    location !== 'kitchen' ||
    expiry !== 'none' ||
    dateText !== '' ||
    price !== '';
  const [leaving, setLeaving] = useState(false);
  const [askDiscard, setAskDiscard] = useState(false);
  // What to run once the guard is switched off (after Discard, or after a successful save).
  const afterLeave = useRef<(() => void) | null>(null);
  // Set when the system back button or a swipe was caught, so Discard can carry it on.
  const pendingNav = useRef<(() => void) | null>(null);
  usePreventRemove(started && !leaving, ({ repeat }) => {
    pendingNav.current = repeat;
    setAskDiscard(true);
  });
  useEffect(() => {
    if (!leaving || !afterLeave.current) return;
    const run = afterLeave.current;
    afterLeave.current = null;
    run();
  }, [leaving]);

  function leave(action: () => void) {
    afterLeave.current = action;
    setLeaving(true);
  }

  function keepEditing() {
    pendingNav.current = null;
    setAskDiscard(false);
  }

  function discard() {
    const nav = pendingNav.current;
    pendingNav.current = null;
    setAskDiscard(false);
    leave(nav ?? onCancel);
  }

  function cancel() {
    if (started) setAskDiscard(true);
    else onCancel();
  }

  // Suggest items you already track while typing, so a repeat purchase is one tap.
  const suggestions = useMemo(() => {
    const query = name.trim().toLowerCase();
    if (!typed || query.length < 2) return [];
    const words = query.split(/\s+/);
    return items
      .filter((item) => {
        const hay = item.name.toLowerCase();
        return hay !== query && words.every((w) => hay.includes(w));
      })
      .sort((a, b) => Number(b.name.toLowerCase().startsWith(query)) - Number(a.name.toLowerCase().startsWith(query)))
      .slice(0, 4);
  }, [name, typed, items]);

  function save() {
    if (!name.trim()) {
      setMissingName(true);
      return;
    }
    if (expiry === 'manual' && !manualDate) return;
    if (wouldExceedLimit({ name, barcode: barcode ?? pickedBarcode })) {
      router.push({ pathname: '/paywall', params: { reason: 'items' } });
      return;
    }
    leave(() =>
    onSave({
      name,
      barcode: barcode ?? pickedBarcode,
      category,
      location,
      packs,
      unit: storedUnit,
      perCarton: byCarton ? perCarton : undefined,
      level,
      photo: itemPhoto,
      photoFull: itemPhotoFull,
      expiry: expiry === 'manual' ? (manualDate ?? undefined) : expiry === 'scanned' ? initialExpiry : expiryDate(expiry),
      price: unitPrice !== undefined ? Math.round(unitPrice * 100) / 100 : undefined,
    }));
  }

  return (
    <Screen
      insetBottom
      footer={
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Button label={t('common.cancel')} variant="secondary" style={{ flex: 1 }} onPress={cancel} />
          <Button label={t('add.saveItem')} style={{ flex: 2 }} onPress={save} />
        </View>
      }>
      <Text variant="title">{t('camera.title')}</Text>
      {banner ? (
        <Text variant="small" weight={700} color="primaryDark">
          {banner}
        </Text>
      ) : null}

      <PhotoTile
        name={name}
        photo={itemPhoto}
        size={72}
        withLabel
        onChange={(thumb, full) => {
          setItemPhoto(thumb);
          setItemPhotoFull(full);
        }}
      />

      <View
        ref={(node) => {
          nameBlock.current = node;
        }}
        style={{ gap: 12 }}>
      <Text variant="label" color="textMuted">
        {t('add.name')}
      </Text>
      <TextInput
        value={name}
        onChangeText={(value) => {
          setName(value);
          setTyped(true);
          setMissingName(false);
        }}
        placeholder={t('add.namePlaceholder')}
        placeholderTextColor={theme.textMuted}
        accessibilityLabel={t('add.name')}
        style={{
          minHeight: 52,
          paddingHorizontal: 14,
          borderRadius: 14,
          borderWidth: 1.5,
          borderColor: missingName ? theme.red : theme.border,
          backgroundColor: theme.surface,
          color: theme.text,
          fontFamily: fontFor(700),
          fontSize: 16,
        }}
      />
      </View>
      {missingName ? (
        <Text variant="tiny" color="redText">
          {t('add.nameRequired')}
        </Text>
      ) : null}
      {suggestions.length > 0 ? (
        <View
          ref={(node) => {
            suggestBlock.current = node;
          }}
          style={{ gap: 6 }}>
          <Text variant="tiny" color="textMuted">
            {t('add.suggest')}
          </Text>
          {suggestions.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={item.name}
              onPress={() => {
                setName(item.name);
                setCategory(item.category);
                setLocation(item.location);
                setPickedBarcode(item.barcode);
                setUnitChoice(item.perCarton ? 'carton' : (item.unit ?? 'pack'));
                if (item.perCarton && (item.unit === 'pack' || item.unit === 'piece')) setInner(item.unit);
                if (item.perCarton) setPerCarton(item.perCarton);
                if (item.price !== undefined) setPrice((item.perCarton ? item.price * item.perCarton : item.price).toFixed(2));
                setTyped(false);
              }}
              style={{
                minHeight: 48,
                paddingHorizontal: 14,
                borderRadius: 20,
                backgroundColor: theme.surface,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                ...Shadow.card,
              }}>
              <Text variant="body" weight={700} numberOfLines={1} style={{ flex: 1 }}>
                {item.name}
              </Text>
              <Text variant="tiny" color="textMuted">
                {placeName(t, settings.places, item.location)}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <Text variant="label" color="textMuted" style={{ marginTop: 6 }}>
        {t('add.unit')}
      </Text>
      <ChipScroller selectedIndex={UNIT_CHOICES.indexOf(unitChoice)}>
        {UNIT_CHOICES.map((u) => (
          <Chip key={u} label={unitPickLabel(t, u)} selected={unitChoice === u} onPress={() => setUnitChoice(u)} />
        ))}
      </ChipScroller>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 }}>
        <Text variant="h3">{t('add.howMany')}</Text>
        <Stepper
          value={count}
          min={1}
          onChange={setCount}
          decreaseLabel={`${t('add.howMany')} −`}
          increaseLabel={`${t('add.howMany')} +`}
        />
      </View>

      {byCarton ? (
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text variant="h3" style={{ flex: 1 }}>
              {t('add.perCarton')}
            </Text>
            <Stepper
              value={perCarton}
              min={1}
              onChange={setPerCarton}
              decreaseLabel={`${t('add.perCarton')} −`}
              increaseLabel={`${t('add.perCarton')} +`}
            />
          </View>
          <Text variant="label" color="textMuted">
            {t('add.cartonOf')}
          </Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Chip label={unitSingular(t, 'pack')} selected={inner === 'pack'} onPress={() => setInner('pack')} />
            <Chip label={unitSingular(t, 'piece')} selected={inner === 'piece'} onPress={() => setInner('piece')} />
          </View>
          <Text variant="small" weight={700} color="primaryDark">
            {t('add.cartonTotal', { n: count, total: packs, unit: unitPlural(t, inner).toLowerCase() })}
          </Text>
        </View>
      ) : null}

      {isCountedWhole(storedUnit) ? null : (
        <>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
        <Text variant="h3">{t('add.howFull')}</Text>
        <Text variant="small" weight={700} color="primaryDark">
          {levelLabel(t, level)}
        </Text>
      </View>
      <LevelSlider level={level} onChange={setLevel} />
        </>
      )}

      <Text variant="label" color="textMuted" style={{ marginTop: 6 }}>
        {t('add.expiry')}
      </Text>
      <ChipScroller selectedIndex={expiryIndex}>
        {[
          ...(initialExpiry
            ? [<Chip key="scanned" label={initialExpiry} selected={expiry === 'scanned'} onPress={() => setExpiry('scanned')} />]
            : []),
          ...EXPIRY.map((choice) => (
            <Chip
              key={choice.id}
              label={t(choice.key)}
              selected={expiry === choice.id}
              onPress={() => {
                setExpiry(choice.id);
                setDateText('');
              }}
            />
          )),
        ]}
      </ChipScroller>
      <DateInput
        text={dateText}
        label={t('add.typeDate')}
        onChangeText={(value) => {
          setDateText(value);
          if (parseUserDate(value)) setExpiry('manual');
        }}
      />

      <Text variant="label" color="textMuted" style={{ marginTop: 6 }}>
        {t('add.category')}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {CATEGORIES.map((c) => (
          <Chip key={c} label={t(`cat.${c}` as const)} selected={category === c} onPress={() => setCategory(c)} />
        ))}
      </View>

      <Text variant="label" color="textMuted" style={{ marginTop: 6 }}>
        {t('add.location')}
      </Text>
      <PlacePicker value={location} onChange={setLocation} />

      <Text variant="label" color="textMuted" style={{ marginTop: 6 }}>
        {byCarton ? t('add.pricePerCarton') : t('add.pricePer', { unit: innerWord })}
      </Text>
      <TextInput
        value={price}
        onChangeText={setPrice}
        keyboardType="decimal-pad"
        placeholder="0.00"
        placeholderTextColor={theme.textMuted}
        accessibilityLabel={byCarton ? t('add.pricePerCarton') : t('add.pricePer', { unit: innerWord })}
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
      {byCarton && unitPrice !== undefined && unitPrice > 0 ? (
        <Text variant="small" weight={700} color="primaryDark">
          {t('add.priceResult', { price: unitPrice.toFixed(2), unit: innerWord })}
        </Text>
      ) : null}
      <RevealSuggestions count={suggestions.length} target={suggestBlock} anchor={nameBlock} />
      <ConfirmSheet
        visible={askDiscard}
        title={t('add.discardTitle')}
        body={t('add.discardBody')}
        keepLabel={t('add.keepEditing')}
        confirmLabel={t('add.discard')}
        onKeep={keepEditing}
        onConfirm={discard}
      />
    </Screen>
  );
}

/**
 * With the keyboard up there is little room under the Name field, so when "You already have these" shows
 * up, scroll the form until the whole list is visible (or the Name field is at the top).
 * It lives inside the Screen so it can reach the scroller.
 */
function RevealSuggestions({
  count,
  target,
  anchor,
}: {
  count: number;
  target: React.RefObject<Measurable | null>;
  anchor: React.RefObject<Measurable | null>;
}) {
  const reveal = useRevealOnFocus();
  useEffect(() => {
    if (count > 0) reveal(target.current, anchor.current);
  }, [count, reveal, target, anchor]);
  return null;
}
