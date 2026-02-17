import React, { useState, useEffect, useCallback } from "react";
import { StyleSheet, View, ScrollView, Pressable, Modal } from "react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppButton } from "@/components/AppButton";
import { useTheme } from "@/hooks/useTheme";
import { useApp } from "@/contexts/AppContext";
import { Spacing, BorderRadius } from "@/constants/theme";
import {
  ChallengeStorage,
  ChallengeConfig,
  ChallengeDayLog,
  ChallengeTask,
  HARD_TASKS,
  SOFT_TASKS,
  WaterStorage,
} from "@/lib/storage";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

function getToday(): string {
  return new Date().toISOString().split("T")[0];
}

export default function ChallengeScreen() {
  const { theme } = useTheme();
  const { settings, updateSettings } = useApp();
  const navigation = useNavigation<NavigationProp>();
  const tabBarHeight = useBottomTabBarHeight();
  const [config, setConfig] = useState<ChallengeConfig | null>(null);
  const [dayLogs, setDayLogs] = useState<ChallengeDayLog[]>([]);
  const [tasks, setTasks] = useState<ChallengeTask[]>([]);
  const [saved, setSaved] = useState(false);
  const [showComplete, setShowComplete] = useState(false);
  const [showGracePrompt, setShowGracePrompt] = useState(false);
  const [showResetPrompt, setShowResetPrompt] = useState(false);
  const [loading, setLoading] = useState(true);

  const today = getToday();

  const loadData = useCallback(async () => {
    const cfg = await ChallengeStorage.getConfig();
    setConfig(cfg);
    if (!cfg || !cfg.isActive) {
      setLoading(false);
      return;
    }
    const logs = await ChallengeStorage.getDayLogs();
    setDayLogs(logs);
    const existingLog = logs.find((l) => l.date === today);
    if (existingLog) {
      setTasks(existingLog.tasks);
      setSaved(true);
    } else {
      const taskDefs = cfg.mode === "hard" ? HARD_TASKS : SOFT_TASKS;
      let todayTasks = taskDefs.map((t) => ({ ...t, checked: false }));
      if (cfg.mode === "soft" && ChallengeStorage.isWeeklyPhotoDue(cfg.startDate, today)) {
        todayTasks.push({ key: "weekly_photo", label: "Weekly photo due!", checked: false });
      }
      setTasks(todayTasks);
      setSaved(false);
    }
    setLoading(false);
  }, [today]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  if (loading) {
    return <View style={[styles.container, { backgroundColor: theme.background }]} />;
  }

  if (!config || !config.isActive) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background, justifyContent: "center", alignItems: "center", padding: Spacing.xl }]}>
        <Feather name="award" size={48} color={theme.textSecondary} />
        <AppText type="sectionTitle" style={{ marginTop: Spacing.lg, textAlign: "center" }}>No Active Challenge</AppText>
        <AppText type="body" color="secondary" style={{ marginTop: Spacing.sm, textAlign: "center" }}>
          Start a 75 Hard or Soft challenge from the More tab.
        </AppText>
      </View>
    );
  }

  const dayNumber = ChallengeStorage.getDayNumber(config.startDate, today);
  const clampedDay = Math.min(Math.max(dayNumber, 1), 75);
  const completedDays = ChallengeStorage.getCompletedDays(dayLogs);
  const progress = Math.round((completedDays / 75) * 100);
  const streak = ChallengeStorage.getCurrentStreak(dayLogs);
  const restDaysThisWeek = config.mode === "soft" ? ChallengeStorage.getRestDaysThisWeek(dayLogs, config.startDate, today) : 0;
  const graceDaysRemaining = config.mode === "soft" ? 3 - config.graceDaysUsed : 0;

  const allChecked = tasks.every((t) => t.checked);

  const toggleTask = (key: string) => {
    if (saved) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setTasks((prev) => prev.map((t) => t.key === key ? { ...t, checked: !t.checked } : t));
  };

  const handleSaveDay = async () => {
    if (!config) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const isComplete = tasks.every((t) => t.checked);

    if (!isComplete && config.mode === "hard") {
      setShowResetPrompt(true);
      return;
    }

    if (!isComplete && config.mode === "soft") {
      if (graceDaysRemaining > 0) {
        setShowGracePrompt(true);
      } else {
        setShowResetPrompt(true);
      }
      return;
    }

    await saveDayLog(false, false);

    if (dayNumber >= 75) {
      const updatedConfig = { ...config, isActive: false, completedAt: new Date().toISOString() };
      await ChallengeStorage.saveConfig(updatedConfig);
      setShowComplete(true);
    }
  };

  const saveDayLog = async (isGraceDay: boolean, isRestDay: boolean) => {
    if (!config) return;
    const log: ChallengeDayLog = {
      id: `challenge_${today}_${Date.now()}`,
      date: today,
      dayNumber: clampedDay,
      tasks,
      isComplete: tasks.every((t) => t.checked),
      isGraceDay,
      isRestDay,
      savedAt: new Date().toISOString(),
    };
    await ChallengeStorage.saveDayLog(log);

    if (isGraceDay) {
      const updatedConfig = { ...config, graceDaysUsed: config.graceDaysUsed + 1 };
      await ChallengeStorage.saveConfig(updatedConfig);
      setConfig(updatedConfig);
    }

    setSaved(true);
    await loadData();
  };

  const handleUseGraceDay = async () => {
    setShowGracePrompt(false);
    await saveDayLog(true, false);
  };

  const handleReset = async () => {
    setShowResetPrompt(false);
    if (!config) return;
    const resetConfig = {
      ...config,
      startDate: today,
      graceDaysUsed: 0,
    };
    await ChallengeStorage.saveConfig(resetConfig);
    const logs = await ChallengeStorage.getDayLogs();
    for (const log of logs) {
      // Keep photos but clear day logs
    }
    await AsyncStorage.removeItem("@macromuse_challenge_days");
    setConfig(resetConfig);
    setDayLogs([]);
    setSaved(false);
    const taskDefs = config.mode === "hard" ? HARD_TASKS : SOFT_TASKS;
    setTasks(taskDefs.map((t) => ({ ...t, checked: false })));
  };

  const handleCompleteClose = async () => {
    setShowComplete(false);
    await updateSettings({ challengeEnabled: false });
  };

  const getMotivationalMessage = () => {
    if (progress >= 90) return `Almost there! Only ${75 - completedDays} days left!`;
    if (progress >= 75) return `You're ${progress}% done! Keep pushing!`;
    if (progress >= 50) return `Halfway there! ${75 - completedDays} days to go!`;
    if (progress >= 25) return `Great progress! You're ${progress}% done!`;
    return `You've got this! Day ${clampedDay} of 75!`;
  };

  const todayFormatted = new Date(today + "T12:00:00").toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + 80 }]}
    >
      <AppCard style={styles.headerCard}>
        <View style={styles.headerTop}>
          <View>
            <AppText type="caption" color="secondary">
              75 {config.mode === "hard" ? "Hard" : "Soft"}
            </AppText>
            <AppText type="h2">Day {clampedDay}</AppText>
            <AppText type="caption" color="secondary">of 75</AppText>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              onPress={() => navigation.navigate("ChallengeCalendar" as any)}
              style={[styles.headerIconBtn, { backgroundColor: theme.backgroundSecondary }]}
              testID="button-challenge-calendar"
            >
              <Feather name="calendar" size={20} color={theme.primary} />
            </Pressable>
            <Pressable
              onPress={() => navigation.navigate("ChallengeSettings" as any)}
              style={[styles.headerIconBtn, { backgroundColor: theme.backgroundSecondary, marginLeft: Spacing.sm }]}
              testID="button-challenge-settings"
            >
              <Feather name="settings" size={20} color={theme.primary} />
            </Pressable>
          </View>
        </View>

        <View style={[styles.progressBarBg, { backgroundColor: theme.backgroundSecondary }]}>
          <View
            style={[
              styles.progressBarFill,
              { width: `${Math.min(progress, 100)}%`, backgroundColor: theme.primary },
            ]}
          />
        </View>
        <AppText type="caption" color="secondary" style={styles.progressLabel}>
          {progress}% complete
        </AppText>
      </AppCard>

      <AppText type="sectionTitle" style={styles.sectionTitle}>
        {todayFormatted}
      </AppText>

      <AppCard style={styles.checklistCard}>
        {tasks.map((task) => (
          <Pressable
            key={task.key}
            style={[styles.taskRow, { borderBottomColor: theme.divider }]}
            onPress={() => toggleTask(task.key)}
            disabled={saved}
            testID={`task-${task.key}`}
          >
            <View
              style={[
                styles.checkbox,
                {
                  borderColor: task.checked ? theme.primary : theme.textSecondary,
                  backgroundColor: task.checked ? theme.primary : "transparent",
                },
              ]}
            >
              {task.checked ? <Feather name="check" size={16} color="#FFFFFF" /> : null}
            </View>
            <AppText
              type="body"
              style={task.checked ? { textDecorationLine: "line-through", color: theme.textSecondary } : undefined}
            >
              {task.label}
            </AppText>
          </Pressable>
        ))}

        {config.mode === "soft" && restDaysThisWeek < 1 && !saved ? (
          <Pressable
            style={[styles.restDayRow, { borderTopColor: theme.divider }]}
            onPress={async () => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              await saveDayLog(false, true);
            }}
            testID="button-use-rest-day"
          >
            <Feather name="coffee" size={18} color={theme.textSecondary} />
            <AppText type="caption" color="secondary" style={{ marginLeft: Spacing.sm }}>
              Use rest day (1 per week)
            </AppText>
          </Pressable>
        ) : null}
      </AppCard>

      {!saved ? (
        <AppButton
          onPress={handleSaveDay}
          style={styles.saveButton}
          size="large"
          testID="button-save-day"
        >
          Save Day
        </AppButton>
      ) : (
        <AppCard style={StyleSheet.flatten([styles.savedCard, { backgroundColor: theme.primary + "10" }])}>
          <Feather name="check-circle" size={24} color={theme.primary} />
          <AppText type="bodyMedium" style={{ marginLeft: Spacing.sm, color: theme.primary }}>
            Day saved!
          </AppText>
        </AppCard>
      )}

      <AppText type="sectionTitle" style={styles.sectionTitle}>
        Stats
      </AppText>
      <AppCard>
        <View style={styles.statsGrid}>
          <View style={styles.statItem}>
            <AppText type="h3">{streak}</AppText>
            <AppText type="caption" color="secondary">Current Streak</AppText>
          </View>
          <View style={styles.statItem}>
            <AppText type="h3">{completedDays}</AppText>
            <AppText type="caption" color="secondary">Days Complete</AppText>
          </View>
          {config.mode === "soft" ? (
            <>
              <View style={styles.statItem}>
                <AppText type="h3">{graceDaysRemaining}</AppText>
                <AppText type="caption" color="secondary">Grace Days Left</AppText>
              </View>
              <View style={styles.statItem}>
                <AppText type="h3">{1 - restDaysThisWeek}</AppText>
                <AppText type="caption" color="secondary">Rest Days Left</AppText>
              </View>
            </>
          ) : null}
        </View>
        <View style={[styles.motivationalBanner, { backgroundColor: theme.backgroundSecondary }]}>
          <AppText type="bodyMedium" style={{ textAlign: "center" }}>
            {getMotivationalMessage()}
          </AppText>
        </View>
      </AppCard>

      <Modal visible={showGracePrompt} transparent animationType="fade" onRequestClose={() => setShowGracePrompt(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowGracePrompt(false)}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            <AppText type="sectionTitle" style={{ marginBottom: Spacing.md }}>
              Incomplete Day
            </AppText>
            <AppText type="body" color="secondary" style={{ marginBottom: Spacing.xl }}>
              You didn't check off everything today. Use a grace day? ({graceDaysRemaining} remaining)
            </AppText>
            <AppButton onPress={handleUseGraceDay} style={{ marginBottom: Spacing.sm }} testID="button-use-grace-day">
              Use Grace Day
            </AppButton>
            <AppButton variant="ghost" onPress={() => setShowGracePrompt(false)}>
              Go Back
            </AppButton>
          </View>
        </Pressable>
      </Modal>

      <Modal visible={showResetPrompt} transparent animationType="fade" onRequestClose={() => setShowResetPrompt(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowResetPrompt(false)}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            <Feather name="refresh-cw" size={32} color="#E53E3E" style={{ alignSelf: "center", marginBottom: Spacing.md }} />
            <AppText type="sectionTitle" style={{ marginBottom: Spacing.md, textAlign: "center" }}>
              {config.mode === "hard" ? "Challenge Reset" : "Out of Grace Days"}
            </AppText>
            <AppText type="body" color="secondary" style={{ marginBottom: Spacing.xl, textAlign: "center" }}>
              {config.mode === "hard"
                ? "You missed a task. Your challenge has been reset to Day 1. Keep going!"
                : "You've used all your grace days. Your challenge will reset to Day 1."}
            </AppText>
            <AppButton onPress={handleReset} style={{ marginBottom: Spacing.sm }} testID="button-confirm-reset">
              Reset to Day 1
            </AppButton>
            <AppButton variant="ghost" onPress={() => setShowResetPrompt(false)}>
              Cancel
            </AppButton>
          </View>
        </Pressable>
      </Modal>

      <Modal visible={showComplete} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            <View style={[styles.celebrationIcon, { backgroundColor: theme.primary + "15" }]}>
              <Feather name="award" size={48} color={theme.primary} />
            </View>
            <AppText type="h2" style={{ textAlign: "center", marginBottom: Spacing.sm }}>
              Congratulations!
            </AppText>
            <AppText type="body" color="secondary" style={{ textAlign: "center", marginBottom: Spacing.md }}>
              You completed 75 {config.mode === "hard" ? "Hard" : "Soft"}!
            </AppText>
            <View style={[styles.completionStats, { backgroundColor: theme.backgroundSecondary }]}>
              <View style={styles.completionStatRow}>
                <AppText type="body" color="secondary">Days Completed</AppText>
                <AppText type="bodyMedium">{completedDays}</AppText>
              </View>
              <View style={styles.completionStatRow}>
                <AppText type="body" color="secondary">Longest Streak</AppText>
                <AppText type="bodyMedium">{streak}</AppText>
              </View>
            </View>
            <AppButton onPress={handleCompleteClose} style={{ marginTop: Spacing.xl }} testID="button-challenge-done">
              Done
            </AppButton>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

import AsyncStorage from "@react-native-async-storage/async-storage";

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: Spacing.screenPadding, paddingTop: Spacing.lg },
  headerCard: { marginBottom: Spacing.lg },
  headerTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: Spacing.lg },
  headerActions: { flexDirection: "row" },
  headerIconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  progressBarBg: { height: 8, borderRadius: 4, overflow: "hidden" },
  progressBarFill: { height: "100%", borderRadius: 4 },
  progressLabel: { marginTop: Spacing.xs },
  sectionTitle: { marginBottom: Spacing.sm, marginTop: Spacing.md },
  checklistCard: { marginBottom: Spacing.lg },
  taskRow: { flexDirection: "row", alignItems: "center", paddingVertical: Spacing.md, borderBottomWidth: 1 },
  checkbox: { width: 28, height: 28, borderRadius: 8, borderWidth: 2, alignItems: "center", justifyContent: "center", marginRight: Spacing.md },
  restDayRow: { flexDirection: "row", alignItems: "center", paddingTop: Spacing.md, borderTopWidth: 1 },
  saveButton: { marginBottom: Spacing.lg },
  savedCard: { flexDirection: "row", alignItems: "center", justifyContent: "center", padding: Spacing.lg, borderRadius: BorderRadius.md, marginBottom: Spacing.lg },
  statsGrid: { flexDirection: "row", flexWrap: "wrap" },
  statItem: { width: "50%", alignItems: "center", paddingVertical: Spacing.md },
  motivationalBanner: { padding: Spacing.md, borderRadius: BorderRadius.sm, marginTop: Spacing.sm },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", padding: Spacing.xl },
  modalContent: { borderRadius: BorderRadius.lg, padding: Spacing.xl },
  celebrationIcon: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center", alignSelf: "center", marginBottom: Spacing.lg },
  completionStats: { borderRadius: BorderRadius.md, padding: Spacing.lg },
  completionStatRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: Spacing.xs },
});
