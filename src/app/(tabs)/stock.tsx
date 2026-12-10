import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';

import { Chip } from '@/components/chip';
import { ChipScroller } from '@/components/chip-scroller';
import { Icon } from '@/components/icons';
import { placeIds, placeName } from '@/lib/places';
import { ItemRow } from '@/components/item-row';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { fontFor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { daysToExpiry, isLow } from '@/lib/stock';
import { useInventory } from '@/store/inventory';
import type { Location } from '@/types';

/** The second row of chips. Tapping the chosen one again clears it. */
type StatusFilter = 'low' | 'expiring' | 'finished';


/** A reminder can open Stock with a filter on (?status=low or expiring). Anything else clears the filter. */
function statusFromParam(value: string | undefined): StatusFilter | null {
  return value === 'low' || value === 'expiring' || value === 'finished' ? value : null;
}

export default function StockScreen() {
  const params = useLocalSearchParams<{ status?: string; n?: string }>();
  const theme = useTheme();
  const { items, t, settings } = useInventory();
  const [query, setQuery] = useState('');
  // Place (first row) and status (second row) work together: Kitchen + Low shows low things in the kitchen.
  const [place, setPlace] = useState<'all' | Location>('all');
  const [status, setStatus] = useState<StatusFilter | null>(() => statusFromParam(params.status));
  // Opened again from a reminder while this screen is already up: apply that reminder's filter.
  useEffect(() => {
    if (!params.n) return;
    setStatus(statusFromParam(params.status));
    setPlace('all');
    setQuery('');
  }, [params.status, params.n]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return items.filter((item) => {
      // Search matches the name or the category (so "toiletries" finds those items).
      if (needle && !item.name.toLowerCase().includes(needle) && !t(`cat.${item.category}` as const).toLowerCase().includes(needle)) return false;
      if (place !== 'all' && item.location !== place) return false;
      if (status === 'finished') return item.quantity <= 0;
      // "Low" means some left but running short; nothing left is "Finished".
      if (status === 'low') return isLow(item);
      if (status === 'expiring') {
        const days = daysToExpiry(item);
        return days !== null && days <= item.warnDays;
      }
      return true;
    });
  }, [items, query, place, status, t]);

  return (
    <Screen tabBar>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Text variant="title">{t('stock.title')}</Text>
        <Text variant="small" weight={600} color="textMuted">
          {t('stock.count', { n: items.length })}
        </Text>
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          minHeight: 48,
          paddingHorizontal: 14,
          backgroundColor: theme.surface,
          borderWidth: 1,
          borderColor: theme.border,
          borderRadius: 14,
        }}>
        <Icon name="search" color={theme.textMuted} size={20} strokeWidth={2} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('stock.search')}
          placeholderTextColor={theme.textMuted}
          accessibilityLabel={t('stock.search')}
          autoCorrect={false}
          style={{ flex: 1, fontFamily: fontFor(500), fontSize: 15, color: theme.text, paddingVertical: 12 }}
        />
      </View>

      {/* Places come first in one row that swipes sideways, because the user can add more of them. */}
      <ChipScroller selectedIndex={place === 'all' ? 0 : placeIds(settings.places).indexOf(place) + 1}>
        {/* All means everything: it clears the place and the status. */}
        <Chip
          label={t('stock.all')}
          selected={place === 'all' && status === null}
          onPress={() => {
            setPlace('all');
            setStatus(null);
          }}
        />
        {placeIds(settings.places).map((location) => (
          <Chip
            key={location}
            label={placeName(t, settings.places, location)}
            selected={place === location}
            onPress={() => setPlace(location)}
          />
        ))}
      </ChipScroller>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: -4 }}>
        <Chip label={t('stock.low')} dot={theme.amber} selected={status === 'low'} onPress={() => setStatus(status === 'low' ? null : 'low')} />
        <Chip label={t('stock.expiring')} dot={theme.red} selected={status === 'expiring'} onPress={() => setStatus(status === 'expiring' ? null : 'expiring')} />
        <Chip label={t('stock.finished')} dot={theme.textMuted} selected={status === 'finished'} onPress={() => setStatus(status === 'finished' ? null : 'finished')} />
      </View>

      {visible.length === 0 ? (
        <Text variant="body" color="textMuted" style={{ marginTop: 12 }}>
          {t('stock.noResults')}
        </Text>
      ) : (
        <View style={{ gap: 8 }}>
          {visible.map((item, i) => (
            <ItemRow key={item.id} item={item} index={i} />
          ))}
        </View>
      )}
    </Screen>
  );
}
