import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';
import type { BackupFile } from '@/lib/backup';
import { useInventory } from '@/store/inventory';

interface RestoreSheetProps {
  backup: BackupFile | null;
  fileName: string;
  bytes: number;
  onClose: () => void;
  onRestore: (mode: 'replace' | 'merge') => void;
}

function Line({ label, value, last }: { label: string; value: string; last?: boolean }) {
  const theme = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 9,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: theme.border,
      }}>
      <Text variant="body" color="textMuted">{label}</Text>
      <Text variant="body" weight={800}>{value}</Text>
    </View>
  );
}

function Option({ title, hint, selected, onPress }: { title: string; hint: string; selected: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        flexDirection: 'row',
        gap: 12,
        alignItems: 'flex-start',
        padding: 14,
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: selected ? theme.primary : theme.border,
        backgroundColor: selected ? theme.primarySoft : theme.surface,
      }}>
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          borderWidth: 2,
          borderColor: selected ? theme.primary : theme.textMuted,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {selected ? <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: theme.primary }} /> : null}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="h3">{title}</Text>
        <Text variant="small" color="textMuted">{hint}</Text>
      </View>
    </Pressable>
  );
}

function formatWhen(iso: string, language: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const locale = language === 'ms' ? 'ms-MY' : 'en-GB';
  return `${date.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })}, ${date.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' })}`;
}

/** Bottom sheet that previews a chosen backup and asks how to restore it. */
export function RestoreSheet({ backup, fileName, bytes, onClose, onRestore }: RestoreSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t, items, settings } = useInventory();
  const [mode, setMode] = useState<'replace' | 'merge'>('replace');
  const size = bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
  const replaceHint =
    items.length === 0 ? t('backup.replaceEmpty') : t('backup.replaceHint', { n: items.length });

  return (
    <Modal visible={!!backup} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable accessibilityLabel={t('common.cancel')} onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(15,30,25,0.45)', justifyContent: 'flex-end' }}>
        <Pressable
          onPress={() => {}}
          style={{
            backgroundColor: theme.surface,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            paddingHorizontal: 20,
            paddingTop: 10,
            paddingBottom: Math.max(insets.bottom, 16) + 8,
            gap: 14,
          }}>
          <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: theme.border, alignSelf: 'center' }} />
          <Text variant="h2">{t('backup.restoreTitle')}</Text>
          <View style={{ backgroundColor: theme.primarySoft, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 }}>
            <Text variant="small" weight={800} numberOfLines={1}>{fileName}</Text>
            <Text variant="tiny" color="textMuted">{size}</Text>
          </View>
          {backup ? (
            <View>
              <Line label={t('backup.items')} value={String(backup.data.items.length)} />
              <Line label={t('backup.places')} value={String(backup.data.settings.places?.length ?? 0)} />
              <Line label={t('backup.contacts')} value={String(backup.data.settings.recipients?.length ?? 0)} />
              <Line label={t('backup.backedUp')} value={formatWhen(backup.createdAt, settings.language)} last />
            </View>
          ) : null}
          <Option title={t('backup.replace')} hint={replaceHint} selected={mode === 'replace'} onPress={() => setMode('replace')} />
          <Option title={t('backup.merge')} hint={t('backup.mergeHint')} selected={mode === 'merge'} onPress={() => setMode('merge')} />
          <Button label={t('backup.confirm')} onPress={() => onRestore(mode)} />
          <Button label={t('common.cancel')} variant="ghost" onPress={onClose} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}
