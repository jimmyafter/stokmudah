import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { Button } from '@/components/button';
import { Icon, type IconName } from '@/components/icons';
import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';
import { chatOnWhatsApp, openPrivacyPolicy, SUPPORT_EMAIL, SUPPORT_PHONE, versionLabel, writeToSupport } from '@/lib/support';
import { useInventory } from '@/store/inventory';

interface AboutSheetProps {
  visible: boolean;
  onClose: () => void;
}

/** The Malaysian flag, drawn small enough to sit beside a line of text. */
function MalaysiaFlag() {
  return (
    <Svg width={24} height={15} viewBox="0 0 28 14" accessibilityLabel="Malaysia flag">
      <Rect width={28} height={14} fill="#FFFFFF" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <Rect key={i} y={i * 2} width={28} height={1} fill="#CC0001" />
      ))}
      <Rect width={14} height={8} fill="#010066" />
      <Circle cx={5.4} cy={4} r={2.6} fill="#FFCC00" />
      <Circle cx={6.2} cy={4} r={2.1} fill="#010066" />
      <Path d="M9.6 3.2l.55 1 1.05-.3-.4 1 .8.75-1.1.1-.4 1-.5-.95-1 .2.6-.9-.8-.8 1.1.1z" fill="#FFCC00" />
    </Svg>
  );
}

function ActionRow({
  icon,
  tint,
  ink,
  title,
  hint,
  onPress,
  last,
}: {
  icon: IconName;
  tint: string;
  ink: string;
  title: string;
  hint: string;
  onPress: () => void;
  last?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${hint}`}
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 12,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: theme.border,
      }}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 12,
          backgroundColor: tint,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={icon} color={ink} size={20} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="body" weight={800}>
          {title}
        </Text>
        <Text variant="tiny" color="textMuted">
          {hint}
        </Text>
      </View>
      <Icon name="chevron-right" color={theme.textMuted} size={20} strokeWidth={2.2} />
    </Pressable>
  );
}

/** Version, ways to reach us, and the made-in-Malaysia line. Opened from the About row in Settings. */
export function AboutSheet({ visible, onClose }: AboutSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t, plan, settings } = useInventory();
  const email = t('about.emailHint', { email: SUPPORT_EMAIL });

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable
        accessibilityLabel={t('common.close')}
        onPress={onClose}
        style={{ flex: 1, backgroundColor: 'rgba(15,30,25,0.45)', justifyContent: 'flex-end' }}
      >
        <Pressable
          onPress={() => {}}
          style={{
            backgroundColor: theme.surface,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            paddingHorizontal: 20,
            paddingTop: 10,
            paddingBottom: Math.max(insets.bottom, 16) + 8,
            gap: 6,
          }}
        >
          <View
            style={{
              width: 40,
              height: 5,
              borderRadius: 3,
              backgroundColor: theme.border,
              alignSelf: 'center',
              marginBottom: 8,
            }}
          />
          <Text variant="h2">{t('about.row')}</Text>
          <View
            style={{
              backgroundColor: theme.primarySoft,
              borderRadius: 16,
              paddingHorizontal: 14,
              paddingVertical: 12,
              marginTop: 6,
              marginBottom: 4,
            }}
          >
            <Text variant="tiny" weight={700} color="textMuted">
              {t('about.version')}
            </Text>
            <Text variant="h3" selectable>
              {versionLabel()}
            </Text>
          </View>
          <ActionRow
            icon="alert"
            tint={theme.amberSoft}
            ink={theme.amberText}
            title={t('about.report')}
            hint={email}
            onPress={() => writeToSupport('report', t, plan, settings.language)}
          />
          <ActionRow
            icon="bulb"
            tint={theme.primarySoft}
            ink={theme.primaryDark}
            title={t('about.suggest')}
            hint={email}
            onPress={() => writeToSupport('suggest', t, plan, settings.language)}
          />
          <ActionRow
            icon="chat"
            tint={theme.primarySoft}
            ink={theme.primaryDark}
            title={t('about.whatsapp')}
            hint={SUPPORT_PHONE}
            onPress={() => chatOnWhatsApp(t)}
          />
          <ActionRow
            icon="check"
            tint={theme.primarySoft}
            ink={theme.primaryDark}
            title={t('about.privacyPolicy')}
            hint={t('about.privacyPolicyHint')}
            onPress={() => openPrivacyPolicy(t)}
            last
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 14 }}>
            <Text variant="small" weight={700} color="textMuted">
              {t('about.made')}
            </Text>
            <MalaysiaFlag />
          </View>
          <Text variant="tiny" color="textMuted" style={{ textAlign: 'center' }}>
            {t('about.privacy')}
          </Text>
          <Button label={t('common.close')} variant="ghost" onPress={onClose} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}
