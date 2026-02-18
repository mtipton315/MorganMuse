import React, { useState } from "react";
import { StyleSheet, View, ScrollView, Pressable, Platform } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import DateTimePicker from "@react-native-community/datetimepicker";

import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppButton } from "@/components/AppButton";
import { useTheme } from "@/hooks/useTheme";
import { useApp } from "@/contexts/AppContext";
import { Spacing, BorderRadius } from "@/constants/theme";
import { ChallengeStorage, ChallengeMode } from "@/lib/storage";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function ChallengeOnboardingScreen() {
  const { theme } = useTheme();
  const { profile, updateSettings } = useApp();
  const navigation = useNavigation<NavigationProp>();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<ChallengeMode>("hard");
  const [startDate, setStartDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(Platform.OS === "web");

  const handleStart = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const config = {
      mode,
      startDate: startDate.toISOString().split("T")[0],
      userName: profile?.displayName,
      isActive: true,
      graceDaysUsed: 0,
      createdAt: new Date().toISOString(),
    };
    await ChallengeStorage.saveConfig(config);
    await updateSettings({ challengeEnabled: true });
    navigation.goBack();
  };

  const formatDate = (d: Date) => {
    return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  };

  const renderWelcome = () => (
    <View style={styles.stepContainer}>
      <View style={[styles.iconCircle, { backgroundColor: theme.primary + "15" }]}>
        <Feather name="award" size={48} color={theme.primary} />
      </View>
      <AppText type="h2" style={styles.stepTitle}>75 Challenge</AppText>
      <AppText type="body" color="secondary" style={styles.stepDescription}>
        Transform your habits in 75 days with daily tasks that build discipline and consistency. Choose between Hard mode for the ultimate test, or Soft mode for a more flexible approach.
      </AppText>
      <AppButton onPress={() => setStep(1)} style={styles.nextButton} testID="button-challenge-next">
        Get Started
      </AppButton>
    </View>
  );

  const renderModeSelect = () => (
    <View style={styles.stepContainer}>
      <AppText type="h3" style={styles.stepTitle}>Choose Your Challenge</AppText>

      <Pressable onPress={() => { setMode("hard"); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }} testID="select-mode-hard">
        <AppCard style={StyleSheet.flatten([styles.modeCard, mode === "hard" ? { borderColor: theme.primary, borderWidth: 2 } : { borderColor: theme.divider, borderWidth: 2 }])}>
          <View style={styles.modeHeader}>
            <View style={[styles.modeIcon, { backgroundColor: "#E53E3E20" }]}>
              <Feather name="zap" size={24} color="#E53E3E" />
            </View>
            <View style={styles.modeInfo}>
              <AppText type="sectionTitle">75 Hard</AppText>
              <AppText type="caption" color="secondary">No excuses, no shortcuts</AppText>
            </View>
            {mode === "hard" ? <Feather name="check-circle" size={24} color={theme.primary} /> : <Feather name="circle" size={24} color={theme.divider} />}
          </View>
          <View style={[styles.taskPreview, { borderTopColor: theme.divider }]}>
            <AppText type="caption" color="secondary">Daily: 2 workouts (1 outdoor) + strict diet + gallon of water + 10 pages reading + progress photo</AppText>
          </View>
        </AppCard>
      </Pressable>

      <Pressable onPress={() => { setMode("soft"); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }} testID="select-mode-soft">
        <AppCard style={StyleSheet.flatten([styles.modeCard, mode === "soft" ? { borderColor: theme.primary, borderWidth: 2 } : { borderColor: theme.divider, borderWidth: 2 }])}>
          <View style={styles.modeHeader}>
            <View style={[styles.modeIcon, { backgroundColor: "#38A16920" }]}>
              <Feather name="heart" size={24} color="#38A169" />
            </View>
            <View style={styles.modeInfo}>
              <AppText type="sectionTitle">75 Soft</AppText>
              <AppText type="caption" color="secondary">Challenging but flexible</AppText>
            </View>
            {mode === "soft" ? <Feather name="check-circle" size={24} color={theme.primary} /> : <Feather name="circle" size={24} color={theme.divider} />}
          </View>
          <View style={[styles.taskPreview, { borderTopColor: theme.divider }]}>
            <AppText type="caption" color="secondary">Daily: 45 min movement + eat well + mindful activity + 7-8 hrs sleep. 3 grace days + 1 rest day/week</AppText>
          </View>
        </AppCard>
      </Pressable>

      <AppButton onPress={() => setStep(2)} style={styles.nextButton} testID="button-challenge-mode-next">
        Continue
      </AppButton>
    </View>
  );

  const renderDateSelect = () => (
    <View style={styles.stepContainer}>
      <AppText type="h3" style={styles.stepTitle}>When do you start?</AppText>
      <AppText type="body" color="secondary" style={styles.stepDescription}>
        Pick your Day 1. Defaults to today.
      </AppText>

      {Platform.OS !== "web" ? (
        <Pressable
          style={[styles.dateButton, { backgroundColor: theme.backgroundSecondary, borderColor: theme.divider }]}
          onPress={() => setShowDatePicker(true)}
          testID="button-pick-start-date"
        >
          <Feather name="calendar" size={20} color={theme.primary} />
          <AppText type="bodyMedium" style={{ marginLeft: Spacing.sm }}>{formatDate(startDate)}</AppText>
        </Pressable>
      ) : null}

      {showDatePicker ? (
        <DateTimePicker
          value={startDate}
          mode="date"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={(_, date) => {
            if (Platform.OS !== "ios") setShowDatePicker(false);
            if (date) setStartDate(date);
          }}
          maximumDate={new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)}
          testID="date-picker-challenge-start"
        />
      ) : null}

      <View style={styles.summaryCard}>
        <AppCard>
          <View style={styles.summaryRow}>
            <AppText type="body" color="secondary">Challenge</AppText>
            <AppText type="bodyMedium">75 {mode === "hard" ? "Hard" : "Soft"}</AppText>
          </View>
          <View style={[styles.summaryRow, { borderTopWidth: 1, borderTopColor: theme.divider, marginTop: Spacing.sm, paddingTop: Spacing.sm }]}>
            <AppText type="body" color="secondary">Start Date</AppText>
            <AppText type="bodyMedium">{formatDate(startDate)}</AppText>
          </View>
          <View style={[styles.summaryRow, { borderTopWidth: 1, borderTopColor: theme.divider, marginTop: Spacing.sm, paddingTop: Spacing.sm }]}>
            <AppText type="body" color="secondary">End Date</AppText>
            <AppText type="bodyMedium">{formatDate(new Date(startDate.getTime() + 74 * 24 * 60 * 60 * 1000))}</AppText>
          </View>
        </AppCard>
      </View>

      <AppButton onPress={handleStart} style={styles.nextButton} testID="button-start-challenge">
        Start Challenge
      </AppButton>
    </View>
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={[styles.content, { paddingTop: headerHeight + Spacing.md, paddingBottom: insets.bottom + Spacing["3xl"] }]}
    >
      {step === 0 ? renderWelcome() : null}
      {step === 1 ? renderModeSelect() : null}
      {step === 2 ? renderDateSelect() : null}

      {step > 0 ? (
        <Pressable onPress={() => setStep(step - 1)} style={styles.backButton}>
          <Feather name="arrow-left" size={18} color={theme.textSecondary} />
          <AppText type="body" color="secondary" style={{ marginLeft: Spacing.xs }}>Back</AppText>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: Spacing.screenPadding },
  stepContainer: { alignItems: "center", paddingTop: Spacing.xl },
  iconCircle: { width: 96, height: 96, borderRadius: 48, alignItems: "center", justifyContent: "center", marginBottom: Spacing.xl },
  stepTitle: { textAlign: "center", marginBottom: Spacing.md },
  stepDescription: { textAlign: "center", marginBottom: Spacing["2xl"], paddingHorizontal: Spacing.lg },
  nextButton: { width: "100%", marginTop: Spacing.xl },
  modeCard: { marginBottom: Spacing.lg, width: "100%" },
  modeHeader: { flexDirection: "row", alignItems: "center" },
  modeIcon: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  modeInfo: { flex: 1, marginLeft: Spacing.md },
  taskPreview: { marginTop: Spacing.sm, paddingTop: Spacing.sm, borderTopWidth: 1 },
  dateButton: { flexDirection: "row", alignItems: "center", padding: Spacing.lg, borderRadius: BorderRadius.md, borderWidth: 1, width: "100%", marginBottom: Spacing.xl },
  summaryCard: { width: "100%", marginTop: Spacing.md },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  backButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: Spacing.xl, padding: Spacing.md },
});
