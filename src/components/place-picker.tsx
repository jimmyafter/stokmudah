import { useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';

import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { Icon } from '@/components/icons';
import { Text } from '@/components/text';
import { fontFor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { BUILT_IN_PLACES, placeName } from '@/lib/places';
import { useInventory } from '@/store/inventory';
import type { Place } from '@/types';

interface PlacePickerProps {
  value: string;
  onChange: (id: string) => void;
}

/**
 * "Where is it kept?" chips. Built-in places plus the ones the user added,
 * with an inline way to add a new place and to rename or remove the added ones.
 */
export function PlacePicker({ value, onChange }: PlacePickerProps) {
  const theme = useTheme();
  const { t, settings, items, addPlace, renamePlace, removePlace } = useInventory();
  const [mode, setMode] = useState<'pick' | 'add' | 'manage'>('pick');
  const [draft, setDraft] = useState('');
  const places = settings.places;

  const inputStyle = {
    flex: 1,
    minHeight: 46,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: theme.border,
    backgroundColor: theme.surface,
    color: theme.text,
    fontFamily: fontFor(700),
    fontSize: 15,
  } as const;

  function submitAdd() {
    const id = addPlace(draft);
    if (id) onChange(id);
    setDraft('');
    setMode('pick');
  }

  function confirmRemove(place: Place) {
    const count = items.filter((item) => item.location === place.id).length;
    const doRemove = () => {
      if (value === place.id) onChange('storeroom');
      removePlace(place.id);
    };
    if (count === 0) {
      doRemove();
      return;
    }
    Alert.alert(t('place.removeTitle', { name: place.name }), t('place.removeBody', { n: count }), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('place.removeConfirm'), style: 'destructive', onPress: doRemove },
    ]);
  }

  if (mode === 'manage') {
    return (
      <View style={{ gap: 8 }}>
        {places.map((place) => (
          <PlaceRow key={place.id} place={place} onRename={(name) => renamePlace(place.id, name)} onRemove={() => confirmRemove(place)} />
        ))}
        <Button label={t('place.done')} variant="secondary" onPress={() => setMode('pick')} />
      </View>
    );
  }

  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {BUILT_IN_PLACES.map((id) => (
          <Chip key={id} label={placeName(t, places, id)} selected={value === id} onPress={() => onChange(id)} />
        ))}
        {places.map((place) => (
          <Chip key={place.id} label={place.name} selected={value === place.id} onPress={() => onChange(place.id)} />
        ))}
        {mode === 'pick' ? <Chip label={`+ ${t('place.add')}`} onPress={() => setMode('add')} /> : null}
      </View>

      {mode === 'add' ? (
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TextInput
            autoFocus
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={submitAdd}
            returnKeyType="done"
            maxLength={30}
            placeholder={t('place.placeholder')}
            placeholderTextColor={theme.textMuted}
            accessibilityLabel={t('place.name')}
            style={inputStyle}
          />
          <Button label={t('place.addButton')} small disabled={!draft.trim()} onPress={submitAdd} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.cancel')}
            onPress={() => {
              setDraft('');
              setMode('pick');
            }}
            hitSlop={8}
            style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="close" color={theme.textMuted} size={20} strokeWidth={2} />
          </Pressable>
        </View>
      ) : null}

      {places.length > 0 && mode === 'pick' ? (
        <Pressable accessibilityRole="button" onPress={() => setMode('manage')} hitSlop={8} style={{ alignSelf: 'flex-start' }}>
          <Text variant="small" weight={700} color="primaryDark">
            {t('place.manage')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function PlaceRow({ place, onRename, onRemove }: { place: Place; onRename: (name: string) => void; onRemove: () => void }) {
  const theme = useTheme();
  const { t } = useInventory();
  const [text, setText] = useState(place.name);
  const commit = () => {
    if (text.trim() && text.trim() !== place.name) onRename(text);
    else setText(place.name);
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <TextInput
        value={text}
        onChangeText={setText}
        onEndEditing={commit}
        onSubmitEditing={commit}
        maxLength={30}
        accessibilityLabel={`${t('place.rename')}: ${place.name}`}
        style={{
          flex: 1,
          minHeight: 46,
          paddingHorizontal: 14,
          borderRadius: 14,
          borderWidth: 1.5,
          borderColor: theme.border,
          backgroundColor: theme.surface,
          color: theme.text,
          fontFamily: fontFor(700),
          fontSize: 15,
        }}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('place.remove')}: ${place.name}`}
        onPress={onRemove}
        style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: theme.redSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="trash" color={theme.redText} size={20} strokeWidth={2} />
      </Pressable>
    </View>
  );
}
