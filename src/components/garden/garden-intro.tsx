import LottieView from 'lottie-react-native';
import { Pressable, View } from 'react-native';

import { Button } from '@/components/button';
import { Header } from '@/components/header';
import { Icon, type IconName } from '@/components/icons';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';
import { useInventory } from '@/store/inventory';

function Point({ icon, title, body }: { icon: IconName; title: string; body: string }) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
      <View
        style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: theme.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} color={theme.primaryDark} size={22} strokeWidth={2} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="h3">{title}</Text>
        <Text variant="small" color="textMuted" style={{ lineHeight: 19 }}>
          {body}
        </Text>
      </View>
    </View>
  );
}

/**
 * First-time introduction to My garden: why it exists and how it works.
 * `canPlant` is true before the first seed; later (opened from "How it works") it is just read and closed.
 */
export function GardenIntro({
  canPlant,
  motion,
  onPlant,
  onClose,
}: {
  canPlant: boolean;
  motion: boolean;
  onPlant: () => void;
  onClose: () => void;
}) {
  const theme = useTheme();
  const { t } = useInventory();
  return (
    <Screen
      insetBottom
      footer={
        <>
          <Button label={canPlant ? t('garden.introStart') : t('garden.introGotIt')} onPress={canPlant ? onPlant : onClose} />
          {canPlant ? (
            <Pressable accessibilityRole="button" onPress={onClose} hitSlop={10} style={{ alignSelf: 'center', paddingVertical: 4 }}>
              <Text weight={800} color="primaryDark" style={{ textDecorationLine: 'underline' }}>
                {t('garden.introLater')}
              </Text>
            </Pressable>
          ) : null}
        </>
      }>
      <Header title={t('garden.title')} />

      <View style={{ height: 230, borderRadius: 28, overflow: 'hidden', backgroundColor: theme.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <LottieView
          source={require('../../../assets/animations/gardening.json')}
          autoPlay={motion}
          loop
          progress={motion ? undefined : 0.15}
          resizeMode="contain"
          style={{ width: '100%', height: '100%' }}
        />
      </View>

      <Text variant="title" style={{ fontSize: 22, lineHeight: 28, marginTop: 4 }}>
        {t('garden.introTitle')}
      </Text>
      <View style={{ gap: 14 }}>
        <Point icon="sprout" title={t('garden.introWhyTitle')} body={t('garden.introWhyBody')} />
        <Point icon="drop" title={t('garden.introHowTitle')} body={t('garden.introHowBody')} />
        <Point icon="clock" title={t('garden.introOkTitle')} body={t('garden.introOkBody')} />
      </View>
    </Screen>
  );
}
