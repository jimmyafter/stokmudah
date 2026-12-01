import * as Haptics from "expo-haptics";
import LottieView from "lottie-react-native";
import { useEffect, useState } from "react";
import { AccessibilityInfo, Pressable, TextInput, View } from "react-native";

import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { Chip } from "@/components/chip";
import { Confetti } from "@/components/confetti";
import { Icon } from "@/components/icons";
import {
  ArtPanel,
  ExpiryArt,
  NameArt,
  PaydayArt,
  SnapArt,
  WayTile,
} from "@/components/onboarding-art";
import { Pill } from "@/components/pill";
import { Screen } from "@/components/screen";
import { Stepper } from "@/components/stepper";
import { Text } from "@/components/text";
import { fontFor, Shadow } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { makeT } from "@/i18n";
import { useInventory } from "@/store/inventory";
import type { Language } from "@/types";

const STEPS = 6;
const LAST = STEPS - 1;

function greetingKey(hour: number) {
  if (hour < 12) return "home.morning" as const;
  if (hour < 17) return "home.afternoon" as const;
  return "home.evening" as const;
}

/**
 * First-run screens: snap it and language, ways to add items, expiry dates, payday, your name,
 * then a "you are all set" screen. Ends on an empty Home.
 */
export default function Onboarding() {
  const theme = useTheme();
  const { settings, completeOnboarding } = useInventory();
  const [step, setStep] = useState(0);
  const [language, setLanguage] = useState<Language>(settings.language);
  const [payday, setPayday] = useState(settings.paydayDay);
  const [name, setName] = useState(settings.name);
  const [motion, setMotion] = useState(true);
  // Strings follow the language picked on this screen straight away.
  const t = makeT(language);
  const cleanName = name.trim();

  const finish = () =>
    completeOnboarding({ language, paydayDay: payday, name: cleanName });

  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then(
      (reduced) => live && setMotion(!reduced),
    );
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (step === LAST && motion)
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
  }, [step, motion]);

  const footer = (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      {step > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("onboard.back")}
          onPress={() => setStep(step - 1)}
          style={{
            width: 52,
            height: 52,
            borderRadius: 26,
            backgroundColor: theme.surface,
            alignItems: "center",
            justifyContent: "center",
            ...Shadow.card,
          }}
        >
          <Icon name="back" color={theme.text} size={26} strokeWidth={1.4} />
        </Pressable>
      ) : null}
      <Button
        label={step === LAST ? t("onboard.home") : t("common.next")}
        style={{ flex: 1 }}
        onPress={() => (step === LAST ? finish() : setStep(step + 1))}
      />
    </View>
  );

  return (
    <>
      <Screen footer={footer} insetBottom>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View
            style={{ flexDirection: "row", gap: 6 }}
            accessibilityLabel={`${step + 1} / ${STEPS}`}
          >
            {Array.from({ length: STEPS }, (_, i) => (
              <View
                key={i}
                style={{
                  width: i === step ? 26 : 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: i === step ? theme.primary : theme.track,
                }}
              />
            ))}
          </View>
          {step < LAST ? (
            <Button
              label={t("common.skip")}
              variant="ghost"
              small
              onPress={finish}
            />
          ) : (
            <View style={{ height: 44 }} />
          )}
        </View>

        {step === 0 ? (
          <>
            <ArtPanel>
              <SnapArt />
            </ArtPanel>
            <Text variant="title" style={{ fontSize: 30, lineHeight: 36 }}>
              {t("onboard.title1")}
            </Text>
            <Text variant="body" color="textSoft">
              {t("onboard.body1")}
            </Text>
            <Text variant="label" color="textMuted" style={{ marginTop: 6 }}>
              {t("onboard.language")}
            </Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Chip
                label="English"
                selected={language === "en"}
                onPress={() => setLanguage("en")}
              />
              <Chip
                label="Bahasa Melayu"
                selected={language === "ms"}
                onPress={() => setLanguage("ms")}
              />
            </View>
          </>
        ) : null}

        {step === 1 ? (
          <>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <WayTile
                kind="barcode"
                bg="#E3F2EA"
                label={t("onboard.way.barcode")}
                sub={t("onboard.way.barcodeSub")}
              />
              <WayTile
                kind="ai"
                bg="#F6EBDD"
                label={t("onboard.way.ai")}
                sub={t("onboard.way.aiSub")}
              />
            </View>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <WayTile
                kind="receipt"
                bg="#E6F0F7"
                label={t("onboard.way.receipt")}
                sub={t("onboard.way.receiptSub")}
              />
              <WayTile
                kind="manual"
                bg="#FDE4DC"
                label={t("onboard.way.manual")}
                sub={t("onboard.way.manualSub")}
              />
            </View>
            <Text
              variant="title"
              style={{ fontSize: 30, lineHeight: 36, marginTop: 6 }}
            >
              {t("onboard.title2")}
            </Text>
            <Text variant="body" color="textSoft">
              {t("onboard.body2")}
            </Text>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <ArtPanel bg="#FFF1D6">
              <ExpiryArt />
            </ArtPanel>
            <Text variant="title" style={{ fontSize: 30, lineHeight: 36 }}>
              {t("onboard.titleExpiry")}
            </Text>
            <Text variant="body" color="textSoft">
              {t("onboard.bodyExpiry")}
            </Text>
            <Card
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                paddingVertical: 12,
              }}
            >
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 16,
                  backgroundColor: "#E1EFF8",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text variant="h3" style={{ color: "#1D4F73" }}>
                  {t("onboard.expiryExample").charAt(0)}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="h3">{t("onboard.expiryExample")}</Text>
                <Text variant="small" color="textMuted">
                  {t("onboard.expiryReminder")}
                </Text>
              </View>
              <Pill label={t("onboard.expiryLeft")} tone="red" />
            </Card>
          </>
        ) : null}

        {step === 3 ? (
          <>
            <ArtPanel bg="#FFF1D6">
              <PaydayArt day={payday} />
            </ArtPanel>
            <Text variant="title" style={{ fontSize: 30, lineHeight: 36 }}>
              {t("onboard.titlePayday")}
            </Text>
            <Text variant="body" color="textSoft">
              {t("onboard.bodyPayday")}
            </Text>
            <View style={{ alignItems: "center", gap: 12, marginTop: 8 }}>
              <Stepper
                value={payday}
                min={1}
                max={31}
                onChange={setPayday}
                decreaseLabel="−"
                increaseLabel="+"
              />
              <Text variant="h2">
                {t("settings.paydayValue", { n: payday })}
              </Text>
            </View>
          </>
        ) : null}

        {step === 4 ? (
          <>
            <ArtPanel height={230}>
              <NameArt hello={language === "ms" ? "Hai!" : "Hello!"} />
            </ArtPanel>
            <Text variant="title" style={{ fontSize: 30, lineHeight: 36 }}>
              {t("onboard.titleName")}
            </Text>
            <Text variant="body" color="textSoft">
              {t("onboard.bodyName")}
            </Text>
            <Text variant="label" color="textMuted" style={{ marginTop: 4 }}>
              {t("onboard.nameLabel")}
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={t("onboard.namePlaceholder")}
              placeholderTextColor={theme.textMuted}
              maxLength={30}
              autoCapitalize="words"
              returnKeyType="next"
              onSubmitEditing={() => setStep(step + 1)}
              accessibilityLabel={t("onboard.nameLabel")}
              style={{
                minHeight: 56,
                paddingHorizontal: 16,
                borderRadius: 20,
                backgroundColor: theme.surface,
                borderWidth: 2,
                borderColor: theme.primary,
                color: theme.text,
                fontFamily: fontFor(700),
                fontSize: 17,
              }}
            />
            <Text variant="small" color="textMuted">
              {t("onboard.namePreview")}
            </Text>
            <Text variant="h2">
              {cleanName
                ? `${t(greetingKey(new Date().getHours()))}, ${cleanName}`
                : t(greetingKey(new Date().getHours()))}
            </Text>
          </>
        ) : null}

        {step === LAST ? (
          <>
            <View style={{ alignItems: "center" }}>
              <LottieView
                source={require("../../assets/animations/dance.json")}
                autoPlay={motion}
                loop
                progress={motion ? undefined : 0}
                style={{ width: 330, height: 330 }}
              />
            </View>
            <Text variant="title" style={{ fontSize: 30, lineHeight: 36 }}>
              {cleanName
                ? t("onboard.titleDoneName", { name: cleanName })
                : t("onboard.titleDone")}
            </Text>
            <Text variant="body" color="textSoft">
              {t("onboard.bodyDone")}
            </Text>
          </>
        ) : null}
      </Screen>
      {step === LAST && motion ? <Confetti /> : null}
    </>
  );
}
