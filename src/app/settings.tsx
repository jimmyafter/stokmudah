import { requestNotificationPermission } from '@/lib/notifications';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, Switch, TextInput, View } from 'react-native';

import { Avatar } from '@/components/item-row';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
import { Header } from '@/components/header';
import { Icon } from '@/components/icons';
import { Screen } from '@/components/screen';
import { AboutSheet } from '@/components/about-sheet';
import { RestoreSheet } from '@/components/restore-sheet';
import { Stepper } from '@/components/stepper';
import { Text } from '@/components/text';
import { useToast } from '@/components/toast';
import { FREE_ITEM_LIMIT, FREE_SCAN_LIMIT, PREMIUM_SCAN_LIMIT } from '@/data/sample';
import { versionLabel } from '@/lib/support';
import { getScanUsage } from '@/lib/scan-usage';
import { fontFor, Shadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { pickBackup, shareBackup, type BackupFile } from '@/lib/backup';
import { pickContact } from '@/lib/pick-contact';
import { isPlausiblePhone, normalizePhone } from '@/lib/whatsapp';
import { useInventory } from '@/store/inventory';
import type { Reminders } from '@/types';

function Row({ title, hint, right }: { title: string; hint?: string; right: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 60, paddingVertical: 8 }}>
      <View style={{ flex: 1 }}>
        <Text variant="h3">{title}</Text>
        {hint ? (
          <Text variant="tiny" color="textMuted">
            {hint}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

/** The name used in the Home greeting. Saved as you type, so leaving the screen with Back never loses it. */
function NameField() {
  const theme = useTheme();
  const { settings, setName, t } = useInventory();
  const [value, setValue] = useState(settings.name);
  return (
    <TextInput
      value={value}
      onChangeText={(text) => {
        setValue(text);
        setName(text);
      }}
      onBlur={() => setName(value)}
      onSubmitEditing={() => setName(value)}
      placeholder={t('settings.namePlaceholder')}
      placeholderTextColor={theme.textMuted}
      maxLength={30}
      returnKeyType="done"
      accessibilityLabel={t('settings.name')}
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
  );
}

export default function SettingsScreen() {
  const theme = useTheme();
  const {
    t, settings, items, setLanguage, setPayday, setReminder, setRecipient, removeRecipient, resetDemo, clearAll, plan,
    lastBackupAt, getBackupData, markBackedUp, restoreBackup,
  } = useInventory();
  const toast = useToast();
  const [picked, setPicked] = useState<{ backup: BackupFile; fileName: string; bytes: number } | null>(null);
  const [busy, setBusy] = useState(false);

  async function backUpNow() {
    if (busy) return;
    setBusy(true);
    try {
      const data = getBackupData();
      const shared = await shareBackup(data);
      if (!shared) {
        Alert.alert(t('backup.noShare'));
        return;
      }
      markBackedUp();
      toast.show({ message: t('backup.ready', { n: data.items.length }) });
    } catch {
      Alert.alert(t('backup.err.unreadable'));
    } finally {
      setBusy(false);
    }
  }

  async function chooseBackup() {
    if (busy) return;
    setBusy(true);
    const result = await pickBackup();
    setBusy(false);
    if (result.ok) setPicked({ backup: result.backup, fileName: result.fileName, bytes: result.bytes });
    else if (result.reason !== 'cancelled') Alert.alert(t(`backup.err.${result.reason}` as const));
  }

  function doRestore(mode: 'replace' | 'merge') {
    if (!picked) return;
    const added = restoreBackup(picked.backup.data, mode);
    setPicked(null);
    toast.show({ message: added === 0 ? t('backup.restoredNone') : t('backup.restored', { n: added }) });
  }

  function lastBackupLabel(): string {
    if (!lastBackupAt) return t('backup.never');
    const when = new Date(lastBackupAt);
    const locale = settings.language === 'ms' ? 'ms-MY' : 'en-GB';
    const time = when.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
    if (when.toDateString() === new Date().toDateString()) return t('backup.today', { time });
    return when.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  }
  const [scans, setScans] = useState<{ used: number; limit: number } | null>(null);
  useEffect(() => {
    getScanUsage().then((usage) =>
      setScans(usage ? { used: usage.used, limit: plan === 'premium' ? PREMIUM_SCAN_LIMIT : FREE_SCAN_LIMIT } : null),
    );
  }, [plan]);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState(false);
  const [fromContacts, setFromContacts] = useState(false);
  const [changing, setChanging] = useState(false);

  const recipient = settings.recipients[0];

  const inputStyle = {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.bg,
    color: theme.text,
    fontFamily: fontFor(600),
    fontSize: 15,
  } as const;

  function saveContact() {
    if (!name.trim() || !isPlausiblePhone(phone)) {
      setError(true);
      return;
    }
    setRecipient(name, phone);
    setChanging(false);
    setName('');
    setPhone('');
    setError(false);
    setFromContacts(false);
    setAdding(false);
  }

  async function chooseFromContacts() {
    const result = await pickContact({ title: t('settings.pickNumber'), cancel: t('common.cancel') });
    if (result.ok) {
      setName(result.contact.name);
      setPhone(result.contact.phone);
      setError(false);
      setFromContacts(true);
      setAdding(true);
    } else if (result.reason === 'denied') Alert.alert(t('settings.contactsDenied'));
    else if (result.reason === 'no-number') Alert.alert(t('settings.noNumber'));
    else if (result.reason === 'failed') Alert.alert(t('settings.contactsFailed'));
  }

  const reminders: { key: keyof Reminders; title: string; hint: string }[] = [
    { key: 'expiry', title: t('settings.remindExpiry'), hint: t('settings.remindExpiryHint') },
    { key: 'low', title: t('settings.remindLow'), hint: t('settings.remindLowHint') },
    { key: 'weekly', title: t('settings.remindWeekly'), hint: t('settings.remindWeeklyHint') },
  ];

  return (
    <Screen insetBottom>
      <Header title={t('settings.title')} />

      <Text variant="label" color="textMuted">
        {t('settings.name')}
      </Text>
      <NameField />

      <Text variant="label" color="textMuted" style={{ marginTop: 10 }}>
        {t('settings.language')}
      </Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label="English" selected={settings.language === 'en'} onPress={() => setLanguage('en')} />
        <Chip label="Bahasa Melayu" selected={settings.language === 'ms'} onPress={() => setLanguage('ms')} />
      </View>

      <Text variant="label" color="textMuted" style={{ marginTop: 10 }}>
        {t('settings.household')}
      </Text>
      <Card style={{ paddingVertical: 4 }}>
        <Row
          title={t('settings.payday')}
          hint={`${t('settings.paydayHint')} · ${t('settings.paydayValue', { n: settings.paydayDay })}`}
          right={
            <Stepper
              value={settings.paydayDay}
              min={1}
              max={31}
              onChange={setPayday}
              decreaseLabel={`${t('settings.payday')} −`}
              increaseLabel={`${t('settings.payday')} +`}
            />
          }
        />
      </Card>

      <Card style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <Text variant="h3">{t('settings.recipients')}</Text>
          <Text variant="tiny" weight={700} color="textMuted">
            {t('settings.optional')}
          </Text>
        </View>
        {recipient && !changing ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 }}>
              <Avatar name={recipient.name} index={0} size={36} />
              <View style={{ flex: 1 }}>
                <Text variant="h3" numberOfLines={1}>
                  {recipient.name}
                </Text>
                <Text variant="small" color="textMuted">
                  {recipient.phone}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('settings.change')} ${recipient.name}`}
                onPress={() => setChanging(true)}
                hitSlop={8}
                style={{ minHeight: 44, justifyContent: 'center' }}>
                <Text variant="small" weight={700} color="primaryDark">
                  {t('settings.change')}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('common.remove')} ${recipient.name}`}
                onPress={removeRecipient}
                hitSlop={8}
                style={{ minHeight: 44, justifyContent: 'center', marginLeft: 6 }}>
                <Text variant="small" weight={700} color="redText">
                  {t('common.remove')}
                </Text>
              </Pressable>
            </View>
            <Text variant="small" color="textMuted">
              {t('settings.recipientNote')}
            </Text>
            {settings.trimmedRecipients ? (
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: theme.amberSoft, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12 }}>
                <Icon name="alert" color={theme.amberText} size={16} strokeWidth={2.2} />
                <Text variant="tiny" weight={600} style={{ flex: 1, color: theme.amberText }}>
                  {t('settings.recipientTrimmed', { n: settings.trimmedRecipients + 1, name: recipient.name })}
                </Text>
              </View>
            ) : null}
          </>
        ) : null}
        {adding ? (
          <View style={{ gap: 8 }}>
            {fromContacts ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: theme.primarySoft, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12 }}>
                <Icon name="check" color={theme.primaryDark} size={16} strokeWidth={2.6} />
                <Text variant="small" weight={700} color="primaryDark" style={{ flex: 1 }}>
                  {t('settings.fromContacts')}
                </Text>
              </View>
            ) : null}
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={t('settings.contactName')}
              placeholderTextColor={theme.textMuted}
              accessibilityLabel={t('settings.contactName')}
              style={inputStyle}
            />
            <TextInput
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder={t('settings.contactPhone')}
              placeholderTextColor={theme.textMuted}
              accessibilityLabel={t('settings.contactPhone')}
              style={inputStyle}
            />
            {error ? (
              <Text variant="tiny" color="redText">
                {t('settings.contactInvalid')}
              </Text>
            ) : isPlausiblePhone(phone) ? (
              <Text variant="tiny" color="textMuted">
                {t('settings.willSendTo', { number: normalizePhone(phone) })}
              </Text>
            ) : null}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button
                label={t('common.cancel')}
                variant="secondary"
                small
                style={{ flex: 1 }}
                onPress={() => {
                  setAdding(false);
                  setFromContacts(false);
                  setChanging(false);
                }}
              />
              <Button label={t('common.save')} small style={{ flex: 1 }} onPress={saveContact} />
            </View>
          </View>
        ) : !recipient || changing ? (
          <>
            <Text variant="tiny" color="textMuted">
              {t('settings.contactPrivacy')}
            </Text>
            <Button
              label={t('settings.chooseContact')}
              small
              icon={<Icon name="user" color={theme.onPrimary} size={20} strokeWidth={2} />}
              onPress={chooseFromContacts}
            />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: theme.border }} />
              <Text variant="tiny" weight={700} color="textMuted">
                {t('settings.or')}
              </Text>
              <View style={{ flex: 1, height: 1, backgroundColor: theme.border }} />
            </View>
            <Button label={`+ ${t('settings.typeContact')}`} variant="dashed" small onPress={() => setAdding(true)} />
            {changing ? <Button label={t('common.cancel')} variant="ghost" small onPress={() => setChanging(false)} /> : null}
          </>
        ) : null}
      </Card>

      <Text variant="label" color="textMuted" style={{ marginTop: 10 }}>
        {t('settings.reminders')}
      </Text>
      <Card style={{ paddingVertical: 4 }}>
        {reminders.map((reminder) => (
          <Row
            key={reminder.key}
            title={reminder.title}
            hint={reminder.hint}
            right={
              <Switch
                value={settings.reminders[reminder.key]}
                onValueChange={async (value) => {
                  if (value && !(await requestNotificationPermission())) {
                    Alert.alert(t('settings.notifyDenied'));
                    return;
                  }
                  setReminder(reminder.key, value);
                }}
                trackColor={{ true: theme.primary, false: theme.track }}
                accessibilityLabel={reminder.title}
              />
            }
          />
        ))}
      </Card>
      <Text variant="tiny" color="textMuted">
        {t('settings.remindersNote')}
      </Text>

      <Text variant="label" color="textMuted" style={{ marginTop: 10 }}>
        {t('settings.plan')}
      </Text>
      <Pressable accessibilityRole="button" onPress={() => router.push('/paywall')}>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="h3">{plan === 'premium' ? t('settings.premiumPlan') : t('settings.freePlan')}</Text>
            {plan === 'free' ? (
              <Text variant="small" color="textMuted">
                {t('settings.freeUsage', { used: items.length, max: FREE_ITEM_LIMIT })}
              </Text>
            ) : null}
            {scans ? (
              <Text variant="small" color="textMuted">
                {t('settings.scansUsage', { used: scans.used, max: scans.limit })}
              </Text>
            ) : null}
          </View>
          {plan === 'free' ? (
            <View style={{ backgroundColor: theme.primary, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 }}>
              <Text variant="small" weight={700} style={{ color: theme.onPrimary }}>
                {t('settings.upgrade')}
              </Text>
            </View>
          ) : null}
        </Card>
      </Pressable>

      <Text variant="label" color="textMuted" style={{ marginTop: 10 }}>
        {t('settings.garden')}
      </Text>
      <Button label={t('settings.garden')} variant="secondary" onPress={() => router.push('/garden')} />
      <Text variant="tiny" color="textMuted">
        {t('settings.gardenHint')}
      </Text>

      <Text variant="label" color="textMuted" style={{ marginTop: 10 }}>
        {t('settings.help')}
      </Text>
      <Button label={t('settings.replayOnboarding')} variant="secondary" onPress={() => router.push('/tour')} />
      <Text variant="tiny" color="textMuted" style={{ marginTop: -4 }}>
        {t('settings.replayOnboardingHint')}
      </Text>

      <Text variant="label" color="textMuted" style={{ marginTop: 10 }}>
        {t('settings.backup')}
      </Text>
      <Card style={{ gap: 14 }}>
        <View>
          <Text variant="h3">{t('backup.title')}</Text>
          <Text variant="small" color="textMuted">{t('backup.sub')}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text variant="small" color="textMuted">{t('backup.last')}</Text>
          <View style={{ backgroundColor: lastBackupAt ? theme.primarySoft : theme.amberSoft, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 }}>
            <Text variant="tiny" weight={800} style={{ color: lastBackupAt ? theme.primaryDark : theme.amberText }}>
              {lastBackupLabel()}
            </Text>
          </View>
        </View>
        <Button label={t('backup.backupNow')} onPress={backUpNow} disabled={busy} />
        <Button label={t('backup.restore')} variant="secondary" onPress={chooseBackup} disabled={busy} />
        <Text variant="tiny" color="textMuted">{t('backup.hint')}</Text>
      </Card>

      <Text variant="label" color="textMuted" style={{ marginTop: 10 }}>
        {t('settings.data')}
      </Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button label={t('settings.resetDemo')} variant="secondary" small style={{ flex: 1 }} onPress={resetDemo} />
        <Button
          label={t('settings.clearAll')}
          variant="danger"
          small
          style={{ flex: 1 }}
          onPress={() =>
            Alert.alert(t('backup.firstTitle'), t('backup.firstBody'), [
              { text: t('common.cancel'), style: 'cancel' },
              { text: t('backup.firstAction'), onPress: backUpNow },
              { text: t('settings.clearAll'), style: 'destructive', onPress: clearAll },
            ])
          }
        />
      </View>
      <Text variant="label" color="textMuted" style={{ marginTop: 10 }}>
        {t('settings.about')}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('about.row')}. ${versionLabel()}`}
        onPress={() => setAboutOpen(true)}
        style={{
          backgroundColor: theme.surface,
          borderRadius: 24,
          minHeight: 60,
          paddingHorizontal: 16,
          paddingVertical: 8,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          ...Shadow.card,
        }}>
        <View style={{ flex: 1 }}>
          <Text variant="body" weight={700}>
            {t('about.row')}
          </Text>
          <Text variant="tiny" color="textMuted">
            {`${t('about.version')} ${versionLabel()}`}
          </Text>
        </View>
        <Icon name="chevron-right" color={theme.textMuted} size={20} strokeWidth={2.2} />
      </Pressable>
      <AboutSheet visible={aboutOpen} onClose={() => setAboutOpen(false)} />
      <RestoreSheet
        backup={picked?.backup ?? null}
        fileName={picked?.fileName ?? ''}
        bytes={picked?.bytes ?? 0}
        onClose={() => setPicked(null)}
        onRestore={doRestore}
      />
    </Screen>
  );
}
