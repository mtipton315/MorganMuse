import React, { useState } from "react";
import {
  StyleSheet,
  View,
  Pressable,
  Platform,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";

import { AppText } from "@/components/AppText";
import { AppButton } from "@/components/AppButton";
import { AppCard } from "@/components/AppCard";
import { AppInput } from "@/components/AppInput";
import { SegmentedControl } from "@/components/SegmentedControl";
import { DatePicker } from "@/components/DatePicker";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { useApp } from "@/contexts/AppContext";
import { WorkoutStorage, WorkoutExercise, Workout } from "@/lib/storage";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type AddWorkoutRouteProp = RouteProp<RootStackParamList, "AddWorkout">;
type WorkoutType = "walking" | "running" | "strength" | "yoga" | "cycling" | "other";
type Intensity = "light" | "moderate" | "hard";

interface ExerciseEntry {
  id: string;
  name: string;
  reps: string;
  weight: string;
}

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

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

export default function AddWorkoutScreen() {
  const { theme } = useTheme();
  const { profile } = useApp();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<AddWorkoutRouteProp>();

  const copyFromWorkout = route.params?.copyFrom as Workout | undefined;

  const [workoutName, setWorkoutName] = useState(copyFromWorkout?.name || "");
  const [workoutType, setWorkoutType] = useState<WorkoutType>(copyFromWorkout?.type || "strength");
  const [duration, setDuration] = useState(copyFromWorkout?.duration?.toString() || "");
  const [intensity, setIntensity] = useState<Intensity>(copyFromWorkout?.intensity || "moderate");
  const [customCalories, setCustomCalories] = useState("");
  const [workoutDate, setWorkoutDate] = useState(new Date());
  const [exercises, setExercises] = useState<ExerciseEntry[]>(
    copyFromWorkout?.exercises?.map((e) => ({
      id: generateId(),
      name: e.name,
      reps: e.reps.toString(),
      weight: e.weight.toString(),
    })) || []
  );
  const [saving, setSaving] = useState(false);

  const calculateCalories = () => {
    const durationMin = parseInt(duration) || 0;
    if (durationMin === 0) return 0;

    const weightKg = profile?.weightUnit === "kg"
      ? profile.weight
      : (profile?.weight || 70) * 0.453592;

    const met = MET_VALUES[workoutType][intensity];
    return Math.round((met * weightKg * durationMin) / 60);
  };

  const addExercise = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setExercises([
      ...exercises,
      { id: generateId(), name: "", reps: "", weight: "" },
    ]);
  };

  const duplicateExercise = (index: number) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    const exercise = exercises[index];
    const newExercise = {
      ...exercise,
      id: generateId(),
    };
    const newExercises = [...exercises];
    newExercises.splice(index + 1, 0, newExercise);
    setExercises(newExercises);
  };

  const updateExercise = (index: number, field: keyof ExerciseEntry, value: string) => {
    const updated = [...exercises];
    updated[index] = { ...updated[index], [field]: value };
    setExercises(updated);
  };

  const removeExercise = (index: number) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    setExercises(exercises.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);

    try {
      const durationMin = parseInt(duration) || 0;
      const calories = customCalories
        ? parseInt(customCalories)
        : calculateCalories();

      const workoutExercises: WorkoutExercise[] = exercises
        .filter((e) => e.name.trim())
        .map((e) => ({
          id: e.id,
          name: e.name.trim(),
          sets: 1,
          reps: parseInt(e.reps) || 0,
          weight: parseFloat(e.weight) || 0,
          weightUnit: (profile?.weightUnit === "kg" ? "kg" : "lb") as "lb" | "kg",
        }));

      await WorkoutStorage.add({
        name: workoutName.trim() || undefined,
        type: workoutType,
        duration: durationMin,
        intensity,
        caloriesBurned: calories,
        date: workoutDate.toISOString().split("T")[0],
        exercises: workoutExercises.length > 0 ? workoutExercises : undefined,
      });

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      navigation.goBack();
    } catch (error) {
      console.error("Error saving workout:", error);
    } finally {
      setSaving(false);
    }
  };

  const estimatedCalories = calculateCalories();
  const isValid = workoutType === "strength" ? exercises.some((e) => e.name.trim()) : parseInt(duration) > 0;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <KeyboardAwareScrollViewCompat
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: headerHeight + Spacing.lg,
            paddingBottom: insets.bottom + Spacing.xl,
          },
        ]}
      >
        <AppText type="titleLarge" style={styles.title}>
          {copyFromWorkout ? "Copy Workout" : "Add Workout"}
        </AppText>

        <AppCard style={styles.card}>
          <AppInput
            label="Workout Name (Optional)"
            placeholder="e.g., Leg Day, Morning Cardio"
            value={workoutName}
            onChangeText={setWorkoutName}
            containerStyle={styles.inputContainer}
          />

          <View style={styles.dateRow}>
            <AppText type="bodyMedium">Date</AppText>
            <DatePicker
              value={workoutDate}
              onChange={setWorkoutDate}
              maximumDate={new Date()}
            />
          </View>
        </AppCard>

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
                  if (Platform.OS !== "web") {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }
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

        {workoutType === "strength" ? (
          <AppCard style={styles.exercisesCard}>
            <View style={styles.exercisesHeader}>
              <AppText type="sectionTitle">Exercises</AppText>
              <Pressable onPress={addExercise} style={[styles.addExerciseBtn, { backgroundColor: theme.primary + "15" }]}>
                <Feather name="plus" size={18} color={theme.primary} />
                <AppText type="bodyMedium" style={{ color: theme.primary, marginLeft: Spacing.xs }}>
                  Add
                </AppText>
              </Pressable>
            </View>

            {exercises.length === 0 ? (
              <View style={styles.emptyExercises}>
                <AppText type="body" color="secondary">
                  Tap "Add" to log your exercises
                </AppText>
              </View>
            ) : (
              exercises.map((exercise, index) => (
                <View
                  key={exercise.id}
                  style={[
                    styles.exerciseRow,
                    { borderBottomColor: theme.divider },
                  ]}
                >
                  <View style={styles.exerciseInputs}>
                    <AppInput
                      placeholder="Exercise name"
                      value={exercise.name}
                      onChangeText={(v) => updateExercise(index, "name", v)}
                      containerStyle={styles.exerciseNameInput}
                    />
                    <View style={styles.exerciseNumbers}>
                      <AppInput
                        placeholder="Reps"
                        value={exercise.reps}
                        onChangeText={(v) => updateExercise(index, "reps", v)}
                        keyboardType="number-pad"
                        containerStyle={styles.exerciseNumInput}
                      />
                      <AppInput
                        placeholder={`Weight (${profile?.weightUnit || "lb"})`}
                        value={exercise.weight}
                        onChangeText={(v) => updateExercise(index, "weight", v)}
                        keyboardType="decimal-pad"
                        containerStyle={styles.exerciseNumInput}
                      />
                    </View>
                  </View>
                  <View style={styles.exerciseActions}>
                    <Pressable
                      onPress={() => duplicateExercise(index)}
                      style={[styles.exerciseActionBtn, { backgroundColor: theme.primary + "15" }]}
                    >
                      <Feather name="copy" size={16} color={theme.primary} />
                    </Pressable>
                    <Pressable
                      onPress={() => removeExercise(index)}
                      style={[styles.exerciseActionBtn, { backgroundColor: "#E53E3E15" }]}
                    >
                      <Feather name="trash-2" size={16} color="#E53E3E" />
                    </Pressable>
                  </View>
                </View>
              ))
            )}
          </AppCard>
        ) : null}

        <AppCard style={styles.detailsCard}>
          <AppText type="sectionTitle" style={styles.sectionTitle}>
            Details
          </AppText>

          <AppInput
            label="Duration (minutes)"
            placeholder="Enter duration"
            value={duration}
            onChangeText={setDuration}
            keyboardType="number-pad"
            containerStyle={styles.inputContainer}
          />

          <AppText
            type="caption"
            color="secondary"
            style={styles.intensityLabel}
          >
            Intensity
          </AppText>
          <SegmentedControl
            options={[
              { value: "light", label: "Light" },
              { value: "moderate", label: "Moderate" },
              { value: "hard", label: "Hard" },
            ]}
            value={intensity}
            onChange={(value) => setIntensity(value as Intensity)}
          />

          {parseInt(duration) > 0 ? (
            <View style={styles.caloriesSection}>
              <AppText type="body" color="secondary">
                Estimated Calories: {estimatedCalories} cal
              </AppText>
              <AppInput
                label="Custom Calories (Optional)"
                placeholder="Override estimate"
                value={customCalories}
                onChangeText={setCustomCalories}
                keyboardType="number-pad"
                containerStyle={styles.customCaloriesInput}
              />
            </View>
          ) : null}
        </AppCard>

        <AppButton
          onPress={handleSave}
          disabled={!isValid || saving}
          style={styles.saveButton}
        >
          {saving ? "Saving..." : "Save Workout"}
        </AppButton>
      </KeyboardAwareScrollViewCompat>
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
    marginBottom: Spacing.xl,
  },
  card: {
    marginBottom: Spacing.lg,
  },
  inputContainer: {
    marginBottom: Spacing.md,
  },
  dateRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
    width: "30%",
    aspectRatio: 1,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  exercisesCard: {
    marginBottom: Spacing.lg,
  },
  exercisesHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  addExerciseBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  emptyExercises: {
    paddingVertical: Spacing.xl,
    alignItems: "center",
  },
  exerciseRow: {
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  exerciseInputs: {
    marginBottom: Spacing.sm,
  },
  exerciseNameInput: {
    marginBottom: Spacing.sm,
  },
  exerciseNumbers: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  exerciseNumInput: {
    flex: 1,
  },
  exerciseActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: Spacing.sm,
  },
  exerciseActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  detailsCard: {
    marginBottom: Spacing.lg,
  },
  intensityLabel: {
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  caloriesSection: {
    marginTop: Spacing.lg,
    paddingTop: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.1)",
  },
  customCaloriesInput: {
    marginTop: Spacing.sm,
  },
  saveButton: {
    marginBottom: Spacing.xl,
  },
});
