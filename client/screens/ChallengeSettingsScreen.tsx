import React, { useState, useEffect } from "react";
import { StyleSheet, View, ScrollView, Pressable, Modal } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppButton } from "@/components/AppButton";
import { ListRow } from "@/components/ListRow";
import { useTheme } from "@/hooks/useTheme";
import { useApp } from "@/contexts/AppContext";
import { Spacing, BorderRadius } from "@/constants/theme";
import { ChallengeStorage, ChallengeConfig, ChallengeMode, HARD_TASKS, SOFT_TASKS } from "@/lib/storage";

export default function ChallengeSettingsScreen() {
  const { theme } = useTheme();
  const { updateSettings } = useApp();
  const navigation = useNavigation();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const [config, setConfig] = useState<ChallengeConfig | null>(null);
  const [showSwitchConfirm, setShowSwitchConfirm] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    const cfg = await ChallengeStorage.getConfig();
    setConfig(cfg);
  };

  const handleSwitchMode = async () => {
    if (!config) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    const newMode: ChallengeMode = config.mode === "hard" ? "soft" : "hard";
    const today = new Date().toISOString().split("T")[0];
    const resetConfig: ChallengeConfig = {
      ...config,
      mode: newMode,
      startDate: today,
      graceDaysUsed: 0,
    };
    await ChallengeStorage.saveConfig(resetConfig);
    const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default;
    await AsyncStorage.removeItem("@macromuse_challenge_days");
    setConfig(resetConfig);
    setShowSwitchConfirm(false);
  };

  const handleReset = async () => {
    if (!config) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    const today = new Date().toISOString().split("T")[0];
    const resetConfig: ChallengeConfig = {
      ...config,
      startDate: today,
      graceDaysUsed: 0,
    };
    await ChallengeStorage.saveConfig(resetConfig);
    const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default;
    await AsyncStorage.removeItem("@macromuse_challenge_days");
    setConfig(resetConfig);
    setShowResetConfirm(false);
  };

  const handleEndChallenge = async () => {
    await ChallengeStorage.clearConfig();
    await updateSettings({ challengeEnabled: false });
    navigation.goBack();
  };

  if (!config) {
    return <View style={[styles.container, { backgroundColor: theme.background }]} />;
  }

  const endDateObj = new Date(config.startDate + "T12:00:00");
  endDateObj.setDate(endDateObj.getDate() + 74);

  const rules = config.mode === "hard" ? HARD_TASKS : SOFT_TASKS;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={{ paddingTop: headerHeight + Spacing.lg, paddingHorizontal: Spacing.screenPadding, paddingBottom: insets.bottom + Spacing["3xl"] }}
    >
      <View style={styles.section}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>Challenge Info</AppText>
        <AppCard noPadding>
          <ListRow
            icon="award"
            label="Program"
            subtitle={`75 ${config.mode === "hard" ? "Hard" : "Soft"}`}
          />
          <ListRow
            icon="calendar"
            label="Start Date"
            subtitle={new Date(config.startDate + "T12:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
          />
          <ListRow
            icon="flag"
            label="End Date"
            subtitle={endDateObj.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
          />
          {config.mode === "soft" ? (
            <ListRow
              icon="heart"
              label="Grace Days Used"
              subtitle={`${config.graceDaysUsed} of 3`}
            />
          ) : null}
        </AppCard>
      </View>

      <View style={styles.section}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>Daily Tasks</AppText>
        <AppCard>
          {rules.map((task, idx) => (
            <View key={task.key} style={[styles.ruleRow, idx < rules.length - 1 ? { borderBottomWidth: 1, borderBottomColor: theme.divider } : undefined]}>
              <Feather name="check-square" size={16} color={theme.primary} />
              <AppText type="body" style={{ marginLeft: Spacing.sm, flex: 1 }}>{task.label}</AppText>
            </View>
          ))}
          {config.mode === "soft" ? (
            <>
              <View style={[styles.ruleRow, { borderTopWidth: 1, borderTopColor: theme.divider, marginTop: Spacing.xs }]}>
                <Feather name="coffee" size={16} color={theme.textSecondary} />
                <AppText type="body" color="secondary" style={{ marginLeft: Spacing.sm, flex: 1 }}>1 rest day per week allowed</AppText>
              </View>
              <View style={styles.ruleRow}>
                <Feather name="shield" size={16} color={theme.textSecondary} />
                <AppText type="body" color="secondary" style={{ marginLeft: Spacing.sm, flex: 1 }}>3 grace days total for missed tasks</AppText>
              </View>
              <View style={styles.ruleRow}>
                <Feather name="camera" size={16} color={theme.textSecondary} />
                <AppText type="body" color="secondary" style={{ marginLeft: Spacing.sm, flex: 1 }}>Weekly progress photo</AppText>
              </View>
            </>
          ) : null}
        </AppCard>
      </View>

      <View style={styles.section}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>Actions</AppText>
        <AppCard noPadding>
          <ListRow
            icon="refresh-cw"
            label={`Switch to 75 ${config.mode === "hard" ? "Soft" : "Hard"}`}
            subtitle="This will reset your progress"
            onPress={() => setShowSwitchConfirm(true)}
            testID="button-switch-mode"
          />
          <ListRow
            icon="rotate-ccw"
            label="Reset Challenge"
            subtitle="Start over from Day 1"
            onPress={() => setShowResetConfirm(true)}
            testID="button-reset-challenge"
          />
        </AppCard>
      </View>

      <AppButton
        variant="ghost"
        onPress={handleEndChallenge}
        style={styles.endButton}
        testID="button-end-challenge"
      >
        End Challenge
      </AppButton>

      <Modal visible={showSwitchConfirm} transparent animationType="fade" onRequestClose={() => setShowSwitchConfirm(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowSwitchConfirm(false)}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            <AppText type="sectionTitle" style={{ marginBottom: Spacing.md }}>Switch Program?</AppText>
            <AppText type="body" color="secondary" style={{ marginBottom: Spacing.xl }}>
              Switching to 75 {config.mode === "hard" ? "Soft" : "Hard"} will reset all your progress. This cannot be undone.
            </AppText>
            <AppButton onPress={handleSwitchMode} style={{ marginBottom: Spacing.sm }} testID="button-confirm-switch">
              Switch and Reset
            </AppButton>
            <AppButton variant="ghost" onPress={() => setShowSwitchConfirm(false)}>Cancel</AppButton>
          </View>
        </Pressable>
      </Modal>

      <Modal visible={showResetConfirm} transparent animationType="fade" onRequestClose={() => setShowResetConfirm(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowResetConfirm(false)}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            <Feather name="alert-triangle" size={32} color="#E53E3E" style={{ alignSelf: "center", marginBottom: Spacing.md }} />
            <AppText type="sectionTitle" style={{ marginBottom: Spacing.md, textAlign: "center" }}>Reset Challenge?</AppText>
            <AppText type="body" color="secondary" style={{ marginBottom: Spacing.xl, textAlign: "center" }}>
              This will erase all your progress and start over from Day 1. This cannot be undone.
            </AppText>
            <AppButton onPress={handleReset} style={{ marginBottom: Spacing.sm }} testID="button-confirm-full-reset">
              Reset to Day 1
            </AppButton>
            <AppButton variant="ghost" onPress={() => setShowResetConfirm(false)}>Cancel</AppButton>
          </View>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  section: { marginBottom: Spacing.xl },
  sectionTitle: { marginBottom: Spacing.sm, marginLeft: Spacing.xs },
  ruleRow: { flexDirection: "row", alignItems: "center", paddingVertical: Spacing.sm },
  endButton: { marginTop: Spacing.md },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", padding: Spacing.xl },
  modalContent: { borderRadius: BorderRadius.lg, padding: Spacing.xl },
});
