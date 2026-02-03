import React, { useState, useMemo } from "react";
import {
  StyleSheet,
  View,
  Pressable,
  Platform,
  Switch,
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
import { ExercisePicker } from "@/components/ExercisePicker";
import { useTheme } from "@/hooks/useTheme";
import { useApp } from "@/contexts/AppContext";
import { useDate } from "@/contexts/DateContext";
import { WorkoutStorage, Workout, WorkoutExercise } from "@/lib/storage";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import {
  ExerciseData,
  EXERCISE_MET_DATA,
  getMetValue,
  calculateCalories,
  lbsToKg,
  DEFAULT_WEIGHT_LB,
  Intensity,
  CATEGORY_LABELS,
} from "@/constants/exercises";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type AddWorkoutRouteProp = RouteProp<RootStackParamList, "AddWorkout">;

function mapIntensityToOld(intensity: Intensity): "light" | "moderate" | "hard" {
  return intensity === "medium" ? "moderate" : intensity;
}

function mapOldIntensityToNew(intensity: "light" | "moderate" | "hard"): Intensity {
  return intensity === "moderate" ? "medium" : intensity;
}

export default function AddWorkoutScreen() {
  const { theme } = useTheme();
  const { profile } = useApp();
  const { selectedDate: contextDate } = useDate();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<AddWorkoutRouteProp>();

  const copyFromWorkout = route.params?.copyFrom as Workout | undefined;

  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<ExerciseData | null>(() => {
    if (copyFromWorkout?.exerciseId) {
      return EXERCISE_MET_DATA.find((e) => e.id === copyFromWorkout.exerciseId) || null;
    }
    return null;
  });
  const [duration, setDuration] = useState(copyFromWorkout?.duration?.toString() || "30");
  const [intensity, setIntensity] = useState<Intensity>(
    copyFromWorkout ? mapOldIntensityToNew(copyFromWorkout.intensity) : "medium"
  );
  const [manualCaloriesEnabled, setManualCaloriesEnabled] = useState(false);
  const [manualCalories, setManualCalories] = useState("");
  const [workoutDate, setWorkoutDate] = useState(contextDate);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [exercises, setExercises] = useState<WorkoutExercise[]>(
    copyFromWorkout?.exercises || []
  );

  const isStrengthWorkout = selectedExercise?.category === "strength";

  const addExercise = () => {
    const newExercise: WorkoutExercise = {
      id: Date.now().toString(),
      name: "",
      sets: 3,
      reps: 10,
      weight: 0,
      weightUnit: profile?.weightUnit === "kg" ? "kg" : "lb",
    };
    setExercises([...exercises, newExercise]);
  };

  const updateExercise = (id: string, updates: Partial<WorkoutExercise>) => {
    setExercises(exercises.map((ex) => (ex.id === id ? { ...ex, ...updates } : ex)));
  };

  const removeExercise = (id: string) => {
    setExercises(exercises.filter((ex) => ex.id !== id));
  };

  const duplicateExercise = (exercise: WorkoutExercise) => {
    const duplicated: WorkoutExercise = {
      ...exercise,
      id: Date.now().toString(),
    };
    setExercises([...exercises, duplicated]);
  };

  const userWeightKg = useMemo(() => {
    if (!profile?.weight) {
      return lbsToKg(DEFAULT_WEIGHT_LB);
    }
    return profile.weightUnit === "kg" ? profile.weight : lbsToKg(profile.weight);
  }, [profile?.weight, profile?.weightUnit]);

  const hasUserWeight = !!profile?.weight;

  const estimatedCalories = useMemo(() => {
    if (!selectedExercise) return 0;
    const durationMin = parseInt(duration) || 0;
    if (durationMin === 0) return 0;

    const met = getMetValue(selectedExercise, intensity);
    return calculateCalories(met, userWeightKg, durationMin);
  }, [selectedExercise, duration, intensity, userWeightKg]);

  const displayCalories = manualCaloriesEnabled && manualCalories
    ? parseInt(manualCalories) || 0
    : estimatedCalories;

  const handleSelectExercise = (exercise: ExerciseData) => {
    setSelectedExercise(exercise);
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleSave = async () => {
    if (!selectedExercise || saving) return;
    setSaving(true);

    try {
      const durationMin = parseInt(duration) || 0;
      const met = getMetValue(selectedExercise, intensity);
      const calories = manualCaloriesEnabled && manualCalories
        ? parseInt(manualCalories)
        : calculateCalories(met, userWeightKg, durationMin);

      await WorkoutStorage.add({
        name: selectedExercise.name,
        type: selectedExercise.category === "strength" ? "strength" : "other",
        exerciseId: selectedExercise.id,
        exerciseName: selectedExercise.name,
        category: selectedExercise.category,
        duration: durationMin,
        intensity: mapIntensityToOld(intensity),
        metUsed: met,
        caloriesBurned: calories,
        manualCalories: manualCaloriesEnabled,
        date: workoutDate.toISOString().split("T")[0],
        notes: notes.trim() || undefined,
        exercises: isStrengthWorkout && exercises.length > 0 ? exercises : undefined,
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

  const isValid = selectedExercise && parseInt(duration) > 0;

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
          {copyFromWorkout ? "Copy Workout" : "Log Workout"}
        </AppText>

        {!hasUserWeight ? (
          <AppCard style={StyleSheet.flatten([styles.banner, { backgroundColor: theme.primary + "15" }])}>
            <Feather name="alert-circle" size={18} color={theme.primary} />
            <AppText type="caption" style={styles.bannerText}>
              Add your weight in Settings for more accurate calorie estimates. Using default 160 lb.
            </AppText>
          </AppCard>
        ) : null}

        <AppCard style={styles.card}>
          <AppText type="sectionTitle" style={styles.sectionTitle}>
            Exercise
          </AppText>
          <Pressable
            style={[styles.exerciseSelector, { borderColor: theme.divider }]}
            onPress={() => setShowExercisePicker(true)}
          >
            {selectedExercise ? (
              <View style={styles.selectedExercise}>
                <AppText type="bodyMedium">{selectedExercise.name}</AppText>
                <AppText type="caption" color="secondary">
                  {CATEGORY_LABELS[selectedExercise.category]}
                </AppText>
              </View>
            ) : (
              <AppText type="body" color="secondary">
                Tap to select an exercise
              </AppText>
            )}
            <Feather name="chevron-right" size={20} color={theme.textSecondary} />
          </Pressable>
        </AppCard>

        <AppCard style={styles.card}>
          <View style={styles.dateRow}>
            <AppText type="bodyMedium">Date</AppText>
            <DatePicker
              value={workoutDate}
              onChange={setWorkoutDate}
              maximumDate={new Date()}
            />
          </View>
        </AppCard>

        <AppCard style={styles.card}>
          <AppInput
            label="Duration (minutes)"
            placeholder="30"
            value={duration}
            onChangeText={setDuration}
            keyboardType="number-pad"
            containerStyle={styles.inputContainer}
          />

          <AppText type="caption" color="secondary" style={styles.intensityLabel}>
            Intensity
          </AppText>
          <SegmentedControl
            options={[
              { value: "light", label: "Light" },
              { value: "medium", label: "Medium" },
              { value: "hard", label: "Hard" },
            ]}
            value={intensity}
            onChange={(value) => setIntensity(value as Intensity)}
          />
        </AppCard>

        {selectedExercise && parseInt(duration) > 0 ? (
          <AppCard style={styles.caloriesCard}>
            <View style={styles.caloriesRow}>
              <View>
                <AppText type="caption" color="secondary">
                  Estimated Calories
                </AppText>
                <AppText type="titleLarge" style={{ color: theme.primary }}>
                  {manualCaloriesEnabled && manualCalories
                    ? parseInt(manualCalories) || 0
                    : estimatedCalories}{" "}
                  <AppText type="body" color="secondary">cal</AppText>
                </AppText>
              </View>
              <View
                style={[
                  styles.metBadge,
                  { backgroundColor: theme.primary + "15" },
                ]}
              >
                <AppText type="caption" style={{ color: theme.primary }}>
                  MET {getMetValue(selectedExercise, intensity).toFixed(1)}
                </AppText>
              </View>
            </View>

            <View style={[styles.manualRow, { borderTopColor: theme.divider }]}>
              <View style={styles.manualLabel}>
                <AppText type="bodyMedium">Manual Override</AppText>
                <AppText type="caption" color="secondary">
                  Enter your own calorie value
                </AppText>
              </View>
              <Switch
                value={manualCaloriesEnabled}
                onValueChange={setManualCaloriesEnabled}
                trackColor={{ false: theme.divider, true: theme.primary + "60" }}
                thumbColor={manualCaloriesEnabled ? theme.primary : theme.card}
              />
            </View>

            {manualCaloriesEnabled ? (
              <AppInput
                placeholder="Enter calories"
                value={manualCalories}
                onChangeText={setManualCalories}
                keyboardType="number-pad"
                containerStyle={styles.manualInput}
              />
            ) : null}
          </AppCard>
        ) : null}

        {isStrengthWorkout ? (
          <AppCard style={styles.card}>
            <View style={styles.exercisesHeader}>
              <AppText type="sectionTitle">Exercises</AppText>
              <Pressable
                style={[styles.addExerciseBtn, { backgroundColor: theme.primary + "15" }]}
                onPress={addExercise}
              >
                <Feather name="plus" size={18} color={theme.primary} />
                <AppText type="caption" style={{ color: theme.primary, marginLeft: Spacing.xs }}>
                  Add Exercise
                </AppText>
              </Pressable>
            </View>

            {exercises.length === 0 ? (
              <View style={styles.emptyExercises}>
                <AppText type="caption" color="secondary">
                  Tap "Add Exercise" to track individual moves like squats, deadlifts, etc.
                </AppText>
              </View>
            ) : (
              exercises.map((exercise, index) => (
                <View
                  key={exercise.id}
                  style={[styles.exerciseRow, { borderTopColor: theme.divider }]}
                >
                  <View style={styles.exerciseRowHeader}>
                    <AppText type="caption" color="secondary">
                      Exercise {index + 1}
                    </AppText>
                    <View style={styles.exerciseActions}>
                      <Pressable
                        onPress={() => duplicateExercise(exercise)}
                        style={styles.exerciseActionBtn}
                      >
                        <Feather name="copy" size={16} color={theme.textSecondary} />
                      </Pressable>
                      <Pressable
                        onPress={() => removeExercise(exercise.id)}
                        style={styles.exerciseActionBtn}
                      >
                        <Feather name="trash-2" size={16} color="#E53E3E" />
                      </Pressable>
                    </View>
                  </View>
                  <AppInput
                    placeholder="Exercise name (e.g., Squats)"
                    value={exercise.name}
                    onChangeText={(text) => updateExercise(exercise.id, { name: text })}
                    containerStyle={styles.exerciseInput}
                  />
                  <View style={styles.exerciseDetails}>
                    <View style={styles.exerciseField}>
                      <AppText type="caption" color="secondary">Sets</AppText>
                      <AppInput
                        placeholder="3"
                        value={exercise.sets.toString()}
                        onChangeText={(text) =>
                          updateExercise(exercise.id, { sets: parseInt(text) || 0 })
                        }
                        keyboardType="number-pad"
                      />
                    </View>
                    <View style={styles.exerciseField}>
                      <AppText type="caption" color="secondary">Reps</AppText>
                      <AppInput
                        placeholder="10"
                        value={exercise.reps.toString()}
                        onChangeText={(text) =>
                          updateExercise(exercise.id, { reps: parseInt(text) || 0 })
                        }
                        keyboardType="number-pad"
                      />
                    </View>
                    <View style={styles.exerciseField}>
                      <AppText type="caption" color="secondary">
                        Weight ({exercise.weightUnit})
                      </AppText>
                      <AppInput
                        placeholder="0"
                        value={exercise.weight.toString()}
                        onChangeText={(text) =>
                          updateExercise(exercise.id, { weight: parseFloat(text) || 0 })
                        }
                        keyboardType="decimal-pad"
                      />
                    </View>
                  </View>
                </View>
              ))
            )}
          </AppCard>
        ) : null}

        <AppCard style={styles.card}>
          <AppInput
            label="Notes (optional)"
            placeholder="How did it feel?"
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
          />
        </AppCard>

        <AppButton
          onPress={handleSave}
          disabled={!isValid || saving}
          style={styles.saveButton}
        >
          {saving ? "Saving..." : "Save Workout"}
        </AppButton>
      </KeyboardAwareScrollViewCompat>

      <ExercisePicker
        visible={showExercisePicker}
        onClose={() => setShowExercisePicker(false)}
        onSelect={handleSelectExercise}
        selectedId={selectedExercise?.id}
      />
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
    marginBottom: Spacing.lg,
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  bannerText: {
    flex: 1,
    marginLeft: Spacing.sm,
  },
  card: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  exerciseSelector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.md,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
  },
  selectedExercise: {
    flex: 1,
  },
  inputContainer: {
    marginBottom: Spacing.md,
  },
  dateRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  intensityLabel: {
    marginBottom: Spacing.sm,
  },
  caloriesCard: {
    marginBottom: Spacing.lg,
  },
  caloriesRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  metBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  manualRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
  },
  manualLabel: {
    flex: 1,
  },
  manualInput: {
    marginTop: Spacing.md,
  },
  saveButton: {
    marginBottom: Spacing.xl,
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
    borderRadius: BorderRadius.md,
  },
  emptyExercises: {
    paddingVertical: Spacing.lg,
    alignItems: "center",
  },
  exerciseRow: {
    paddingTop: Spacing.md,
    marginTop: Spacing.md,
    borderTopWidth: 1,
  },
  exerciseRowHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  exerciseActions: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  exerciseActionBtn: {
    padding: Spacing.xs,
  },
  exerciseInput: {
    marginBottom: Spacing.sm,
  },
  exerciseDetails: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  exerciseField: {
    flex: 1,
  },
});
