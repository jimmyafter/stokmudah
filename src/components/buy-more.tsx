import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { EXPIRY, expiryDate, type ExpiryChoice } from '@/components/add-item-form';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { DateInput } from '@/components/date-input';
import { Stepper } from '@/components/stepper';
import { Text } from '@/components/text';
import { useToast } from '@/components/toast';
import { fontFor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { parseUserDate } from '@/lib/dates';
import { unitPlural, unitSingular } from '@/lib/units';
import { useInventory } from '@/store/inventory';
import type { Item } from '@/types';

interface BuyMoreProps {
  item: Item;
  onClose: () => void;
}

/**
 * "Bought more" panel inside the item sheet. The name, place and unit are already known,
 * so it only asks what changes with each shop: how many, the expiry date and the price.
 */
export function BuyMore({ item, onClose }: BuyMoreProps) {
  const theme = useTheme();
  const { t, addPurchase } = useInventory();
  const toast = useToast();
  const byCarton = !!item.perCarton;
  const perCarton = item.perCarton ?? 1;
  const [count, setCount] = useState(byCarton ? 1 : Math.max(1, item.usualQty));
  const [expiry, setExpiry] = useState<ExpiryChoice | 'manual'>('none');
  const [dateText, setDateText] = useState('');
  const [price, setPrice] = useState(item.price !== undefined ? item.price.toFixed(2) : '');
  const manualDate = parseUserDate(dateText);
  const total = count * perCarton;
  const unitName = unitPlural(t, item.unit).toLowerCase();
  const priceUnit = unitSingular(t, item.unit).toLowerCase();

  function save() {
    if (expiry === 'manual' && !manualDate) return;
    const parsed = parseFloat(price.replace(',', '.'));
    const result = addPurchase({
      name: item.name,
      barcode: item.barcode,
      category: item.category,
      location: item.location,
      packs: total,
      unit: item.unit,
      perCarton: item.perCarton,
      level: 1,
      expiry: expiry === 'manual' ? (manualDate ?? undefined) : expiryDate(expiry),
      price: Number.isFinite(parsed) ? parsed : undefined,
    });
    toast.show({
      message: t('toast.updated', { name: result.name, qty: result.quantity, unit: unitName }),
      actionLabel: t('toast.undo'),
      onAction: result.undo,
    });
    onClose();
  }

  return (
    <View style={{ gap: 12 }}>
      <Text variant="h2">{t('buy.title')}</Text>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <Text variant="h3" style={{ flex: 1 }}>
          {byCarton ? t('buy.howManyCartons') : t('add.howMany')}
        </Text>
        <Stepper
          value={count}
          min={1}
          onChange={setCount}
          decreaseLabel={`${t('add.howMany')} −`}
          increaseLabel={`${t('add.howMany')} +`}
        />
      </View>
      {byCarton ? (
        <Text variant="small" weight={700} color="primaryDark">
          {t('add.cartonTotal', { n: count, total, unit: unitName })}
        </Text>
      ) : null}

      <Text variant="label" color="textMuted">
        {t('add.expiry')}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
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
      </View>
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

      <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
        <Button label={t('common.cancel')} variant="secondary" style={{ flex: 1 }} onPress={onClose} />
        <Button label={t('buy.save')} style={{ flex: 1 }} disabled={expiry === 'manual' && !manualDate} onPress={save} />
      </View>
    </View>
  );
}
