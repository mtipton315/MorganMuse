import React, { useState, useCallback } from "react";
import { StyleSheet, View, ScrollView, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppButton } from "@/components/AppButton";
import { AppInput } from "@/components/AppInput";
import { DatePicker } from "@/components/DatePicker";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import {
  WeightGoalStorage,
  MeasurementStorage,
  WeightGoal,
} from "@/lib/storage";
import { Spacing, BorderRadius } from "@/constants/theme";

export default function WeightGoalScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation();

  const [currentWeight, setCurrentWeight] = useState<number | null>(null);
  const [goalWeight, setGoalWeight] = useState("");
  const [targetDate, setTargetDate] = useState(
    new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
  );
  const [startDate, setStartDate] = useState(new Date());
  const [startWeight, setStartWeight] = useState("");
  const [saving, setSaving] = useState(false);
  const [hasExistingGoal, setHasExistingGoal] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [existingGoal, weightHistory] = await Promise.all([
        WeightGoalStorage.get(),
        MeasurementStorage.getByType("weight"),
      ]);

      if (weightHistory.length > 0) {
        const sorted = weightHistory.sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        );
        setCurrentWeight(sorted[0].value);

        if (!existingGoal) {
          const oldest = weightHistory.sort(
            (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
          )[0];
          setStartWeight(oldest.value.toString());
          setStartDate(new Date(oldest.date));
        }
      }

      if (existingGoal) {
        setHasExistingGoal(true);
        setGoalWeight(existingGoal.goalWeight.toString());
        setTargetDate(new Date(existingGoal.targetDate));
        setStartDate(new Date(existingGoal.startDate));
        if (existingGoal.startWeight) {
          setStartWeight(existingGoal.startWeight.toString());
        }
      }
    } catch (error) {
      console.error("Error loading weight goal:", error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const goalWeightNum = parseFloat(goalWeight) || 0;
  const startWeightNum = parseFloat(startWeight) || currentWeight || 0;
  const poundsToGo = currentWeight ? currentWeight - goalWeightNum : 0;
  const totalToLose = startWeightNum - goalWeightNum;

  const weeksUntilGoal = Math.max(
    1,
    Math.ceil(
      (targetDate.getTime() - Date.now()) / (7 * 24 * 60 * 60 * 1000)
    )
  );

  const poundsPerWeek = poundsToGo > 0 ? poundsToGo / weeksUntilGoal : 0;

  const progressPercent =
    totalToLose > 0
      ? Math.min(100, Math.max(0, ((totalToLose - poundsToGo) / totalToLose) * 100))
      : 0;

  const isValid = goalWeightNum > 0 && targetDate > new Date();

  const handleSave = async () => {
    if (!isValid || saving) return;
    setSaving(true);

    try {
      const goal: WeightGoal = {
        goalWeight: goalWeightNum,
        targetDate: targetDate.toISOString().split("T")[0],
        startDate: startDate.toISOString().split("T")[0],
        startWeight: startWeightNum,
        unit: "lb",
      };

      await WeightGoalStorage.save(goal);

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      navigation.goBack();
    } catch (error) {
      console.error("Error saving weight goal:", error);
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <KeyboardAwareScrollViewCompat
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: headerHeight + Spacing.lg,
            paddingBottom: insets.bottom + Spacing.xl + 80,
          },
        ]}
      >
        <AppText type="titleLarge" style={styles.title}>
          Weight Goal
        </AppText>
        <AppText type="body" color="secondary" style={styles.subtitle}>
          Set your target weight and track your progress
        </AppText>

        {currentWeight !== null ? (
          <AppCard style={styles.currentCard}>
            <AppText type="caption" color="secondary">
              Current Weight
            </AppText>
            <AppText type="titleLarge">{currentWeight} lb</AppText>
          </AppCard>
        ) : (
          <AppCard style={styles.currentCard}>
            <View style={styles.noWeightRow}>
              <Feather name="alert-circle" size={18} color={theme.warning} />
              <AppText type="body" color="secondary" style={styles.noWeightText}>
                No weight logged yet. Add your first weight in Measurements to
                track progress.
              </AppText>
            </View>
          </AppCard>
        )}

        <AppCard style={styles.formCard}>
          <AppText type="sectionTitle" style={styles.sectionTitle}>
            Your Goal
          </AppText>

          <AppInput
            label="Goal Weight (lb)"
            placeholder="e.g., 150"
            value={goalWeight}
            onChangeText={setGoalWeight}
            keyboardType="decimal-pad"
            containerStyle={styles.input}
          />

          <DatePicker
            label="Target Date"
            value={targetDate}
            onChange={setTargetDate}
            minimumDate={new Date()}
            containerStyle={styles.input}
          />

          <View style={styles.divider} />

          <AppText type="sectionTitle" style={styles.sectionTitle}>
            Starting Point
          </AppText>

          <AppInput
            label="Starting Weight (lb)"
            placeholder="e.g., 180"
            value={startWeight}
            onChangeText={setStartWeight}
            keyboardType="decimal-pad"
            containerStyle={styles.input}
          />

          <DatePicker
            label="Start Date"
            value={startDate}
            onChange={setStartDate}
            maximumDate={new Date()}
            containerStyle={styles.input}
          />
        </AppCard>

        {goalWeightNum > 0 && currentWeight !== null ? (
          <AppCard style={styles.summaryCard}>
            <AppText type="sectionTitle" style={styles.sectionTitle}>
              Progress Summary
            </AppText>

            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: theme.primary,
                    width: `${progressPercent}%`,
                  },
                ]}
              />
            </View>
            <AppText type="caption" color="secondary" style={styles.progressText}>
              {progressPercent.toFixed(0)}% of the way there
            </AppText>

            <View style={styles.statRow}>
              <View style={styles.statItem}>
                <AppText type="caption" color="secondary">
                  Pounds to Go
                </AppText>
                <AppText
                  type="bodyMedium"
                  style={{
                    color: poundsToGo > 0 ? theme.text : theme.success,
                  }}
                >
                  {poundsToGo > 0 ? poundsToGo.toFixed(1) : "Goal reached!"}
                </AppText>
              </View>

              <View style={styles.statItem}>
                <AppText type="caption" color="secondary">
                  Weeks Until Goal
                </AppText>
                <AppText type="bodyMedium">{weeksUntilGoal}</AppText>
              </View>
            </View>

            {poundsToGo > 0 ? (
              <View
                style={[
                  styles.weeklyTarget,
                  { backgroundColor: theme.primary + "15" },
                ]}
              >
                <Feather name="target" size={20} color={theme.primary} />
                <View style={styles.weeklyTargetText}>
                  <AppText type="bodyMedium">
                    {poundsPerWeek.toFixed(1)} lb per week
                  </AppText>
                  <AppText type="caption" color="secondary">
                    Average weekly loss needed to reach your goal by{" "}
                    {formatDate(targetDate)}
                  </AppText>
                </View>
              </View>
            ) : null}

            {poundsPerWeek > 2 ? (
              <View
                style={[
                  styles.warningBox,
                  { backgroundColor: theme.warning + "15" },
                ]}
              >
                <Feather name="alert-triangle" size={18} color={theme.warning} />
                <AppText type="caption" style={styles.warningText}>
                  Losing more than 2 lb per week may not be sustainable. Consider
                  extending your target date.
                </AppText>
              </View>
            ) : null}
          </AppCard>
        ) : null}
      </KeyboardAwareScrollViewCompat>

      <View
        style={[
          styles.footer,
          {
            paddingBottom: insets.bottom + Spacing.lg,
            backgroundColor: theme.background,
          },
        ]}
      >
        <AppButton
          onPress={handleSave}
          disabled={!isValid || saving}
          style={styles.saveButton}
        >
          {saving ? "Saving..." : hasExistingGoal ? "Update Goal" : "Set Goal"}
        </AppButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.screenPadding,
  },
  title: {
    marginBottom: Spacing.xs,
  },
  subtitle: {
    marginBottom: Spacing.xl,
  },
  currentCard: {
    marginBottom: Spacing.lg,
    alignItems: "center",
  },
  noWeightRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  noWeightText: {
    flex: 1,
    marginLeft: Spacing.sm,
    lineHeight: 22,
  },
  formCard: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  input: {
    marginBottom: Spacing.md,
  },
  divider: {
    height: 1,
    marginVertical: Spacing.lg,
  },
  summaryCard: {
    marginBottom: Spacing.lg,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(128,128,128,0.2)",
    overflow: "hidden",
    marginBottom: Spacing.sm,
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  progressText: {
    marginBottom: Spacing.lg,
  },
  statRow: {
    flexDirection: "row",
    marginBottom: Spacing.lg,
  },
  statItem: {
    flex: 1,
  },
  weeklyTarget: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
  },
  weeklyTargetText: {
    flex: 1,
    marginLeft: Spacing.sm,
  },
  warningBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  warningText: {
    flex: 1,
    marginLeft: Spacing.sm,
    lineHeight: 20,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: Spacing.md,
  },
  saveButton: {
    width: "100%",
  },
});
