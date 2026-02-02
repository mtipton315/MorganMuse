import React, { useState } from "react";
import { StyleSheet, View, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";

import { AppText } from "@/components/AppText";
import { AppButton } from "@/components/AppButton";
import { AppCard } from "@/components/AppCard";
import { AppInput } from "@/components/AppInput";
import { SegmentedControl } from "@/components/SegmentedControl";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { useApp } from "@/contexts/AppContext";
import { WorkoutStorage } from "@/lib/storage";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type WorkoutType = "walking" | "running" | "strength" | "yoga" | "cycling" | "other";
type Intensity = "light" | "moderate" | "hard";

const workoutTypes: { type: WorkoutType; label: string; icon: keyof typeof Feather.glyphMap }[] = [
  { type: "walking", label: "Walking", icon: "navigation" },
  { type: "running", label: "Running", icon: "zap" },
  { type: "strength", label: "Strength", icon: "target" },
  { type: "yoga", label: "Yoga", icon: "sun" },
  { type: "cycling", label: "Cycling", icon: "repeat" },
  { type: "other", label: "Other", icon: "activity" },
];

const MET_VALUES: Record<WorkoutType, Record<Intensity, number>> = {
  walking: { light: 2.5, moderate: 3.5, hard: 5.0 },
  running: { light: 6.0, moderate: 9.0, hard: 12.0 },
  strength: { light: 3.5, moderate: 5.0, hard: 6.0 },
  yoga: { light: 2.5, moderate: 3.0, hard: 4.0 },
  cycling: { light: 4.0, moderate: 6.0, hard: 10.0 },
  other: { light: 3.0, moderate: 5.0, hard: 7.0 },
};

export default function AddWorkoutScreen() {
  const { theme } = useTheme();
  const { profile } = useApp();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<NavigationProp>();

  const [workoutType, setWorkoutType] = useState<WorkoutType>("walking");
  const [duration, setDuration] = useState("");
  const [intensity, setIntensity] = useState<Intensity>("moderate");
  const [customCalories, setCustomCalories] = useState("");

  const calculateCalories = () => {
    const durationMin = parseInt(duration) || 0;
    if (durationMin === 0) return 0;

    const weightKg = profile?.weightUnit === "kg"
      ? profile.weight
      : (profile?.weight || 70) * 0.453592;

    const met = MET_VALUES[workoutType][intensity];
    return Math.round((met * weightKg * durationMin) / 60);
  };

  const handleSave = async () => {
    const durationMin = parseInt(duration) || 0;
    if (durationMin === 0) return;

    const calories = customCalories
      ? parseInt(customCalories)
      : calculateCalories();

    await WorkoutStorage.add({
      type: workoutType,
      duration: durationMin,
      intensity,
      caloriesBurned: calories,
      date: new Date().toISOString().split("T")[0],
    });

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    navigation.goBack();
  };

  const estimatedCalories = calculateCalories();
  const isValid = parseInt(duration) > 0;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <KeyboardAwareScrollViewCompat
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingTop: headerHeight + Spacing.lg },
        ]}
      >
        <AppText type="titleLarge" style={styles.title}>
          Add Workout
        </AppText>

        <AppCard style={styles.typeCard}>
          <AppText type="sectionTitle" style={styles.sectionTitle}>
            Type
          </AppText>
          <View style={styles.typeGrid}>
            {workoutTypes.map((item) => (
              <Pressable
                key={item.type}
                onPress={() => {
                  setWorkoutType(item.type);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                style={[
                  styles.typeButton,
                  {
                    backgroundColor:
                      workoutType === item.type
                        ? theme.primary
                        : theme.card,
                    borderColor:
                      workoutType === item.type
                        ? theme.primary
                        : theme.divider,
                  },
                ]}
              >
                <Feather
                  name={item.icon}
                  size={24}
                  color={
                    workoutType === item.type
                      ? theme.buttonText
                      : theme.textPrimary
                  }
                />
                <AppText
                  type="caption"
                  style={{
                    color:
                      workoutType === item.type
                        ? theme.buttonText
                        : theme.textPrimary,
                    marginTop: Spacing.xs,
                  }}
                >
                  {item.label}
                </AppText>
              </Pressable>
            ))}
          </View>
        </AppCard>

        <AppCard style={styles.durationCard}>
          <AppText type="sectionTitle" style={styles.sectionTitle}>
            Duration (minutes)
          </AppText>
          <AppInput
            placeholder="e.g., 30"
            value={duration}
            onChangeText={setDuration}
            keyboardType="number-pad"
          />
        </AppCard>

        <AppCard style={styles.intensityCard}>
          <AppText type="sectionTitle" style={styles.sectionTitle}>
            Intensity
          </AppText>
          <SegmentedControl
            options={[
              { label: "Light", value: "light" },
              { label: "Moderate", value: "moderate" },
              { label: "Hard", value: "hard" },
            ]}
            value={intensity}
            onChange={setIntensity}
          />
        </AppCard>

        <AppCard style={styles.caloriesCard}>
          <View style={styles.caloriesHeader}>
            <AppText type="sectionTitle">Calories Burned</AppText>
            {estimatedCalories > 0 ? (
              <AppText type="caption" color="secondary">
                Estimated: {estimatedCalories}
              </AppText>
            ) : null}
          </View>
          <AppInput
            placeholder={estimatedCalories > 0 ? estimatedCalories.toString() : "0"}
            value={customCalories}
            onChangeText={setCustomCalories}
            keyboardType="number-pad"
          />
          <AppText type="caption" color="secondary" style={styles.caloriesHint}>
            Leave empty to use estimated value
          </AppText>
        </AppCard>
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
          disabled={!isValid}
          style={styles.saveButton}
        >
          Save Workout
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
    paddingBottom: 100,
  },
  title: {
    marginBottom: Spacing.xl,
  },
  typeCard: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  typeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  typeButton: {
    width: "31%",
    aspectRatio: 1,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  durationCard: {
    marginBottom: Spacing.lg,
  },
  intensityCard: {
    marginBottom: Spacing.lg,
  },
  caloriesCard: {
    marginBottom: Spacing.lg,
  },
  caloriesHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  caloriesHint: {
    marginTop: Spacing.sm,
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
