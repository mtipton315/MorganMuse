import React, { useState, useCallback, useMemo } from "react";
import {
  StyleSheet,
  View,
  SectionList,
  RefreshControl,
  Modal,
  Pressable,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { AppButton } from "@/components/AppButton";
import { AppCard } from "@/components/AppCard";
import { AppInput } from "@/components/AppInput";
import { EmptyState } from "@/components/EmptyState";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { useDate } from "@/contexts/DateContext";
import { DateNavigator } from "@/components/DateNavigator";
import { AdSlot } from "@/components/AdSlot";
import { WorkoutStorage, Workout } from "@/lib/storage";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { CATEGORY_LABELS } from "@/constants/exercises";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const categoryIcons: Record<string, keyof typeof Feather.glyphMap> = {
  cardio: "heart",
  strength: "target",
  studio: "users",
  outdoor: "sun",
  sport: "activity",
  recovery: "moon",
};

interface WorkoutSection {
  title: string;
  data: Workout[];
}

interface TodaySummary {
  minutes: number;
  calories: number;
  workouts: number;
}

export default function MoveScreen() {
  const { theme } = useTheme();
  const { selectedDateStr, formatDateLabel } = useDate();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const navigation = useNavigation<NavigationProp>();

  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);
  const [showActionModal, setShowActionModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editDuration, setEditDuration] = useState("");
  const [editCalories, setEditCalories] = useState("");
  const [saving, setSaving] = useState(false);

  const daySummary = useMemo<TodaySummary>(() => {
    const dayWorkouts = workouts.filter((w) => w.date === selectedDateStr);
    return {
      minutes: dayWorkouts.reduce((sum, w) => sum + (w.duration || 0), 0),
      calories: dayWorkouts.reduce((sum, w) => sum + (w.caloriesBurned || 0), 0),
      workouts: dayWorkouts.length,
    };
  }, [workouts, selectedDateStr]);

  const loadData = async () => {
    try {
      const allWorkouts = await WorkoutStorage.getAll();
      setWorkouts(
        allWorkouts.sort(
          (a, b) =>
            new Date(b.date).getTime() - new Date(a.date).getTime()
        )
      );
    } catch (error) {
      console.error("Error loading workouts:", error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [selectedDateStr])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleWorkoutPress = (workout: Workout) => {
    setSelectedWorkout(workout);
    setShowActionModal(true);
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleEdit = () => {
    if (!selectedWorkout) return;
    setEditDuration(selectedWorkout.duration.toString());
    setEditCalories(selectedWorkout.caloriesBurned.toString());
    setShowActionModal(false);
    setShowEditModal(true);
  };

  const handleDelete = async () => {
    if (!selectedWorkout) return;
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
    await WorkoutStorage.delete(selectedWorkout.id);
    setShowActionModal(false);
    setSelectedWorkout(null);
    await loadData();
  };

  const handleSaveEdit = async () => {
    if (!selectedWorkout || saving) return;
    setSaving(true);

    try {
      await WorkoutStorage.update(selectedWorkout.id, {
        duration: parseInt(editDuration) || selectedWorkout.duration,
        caloriesBurned: parseInt(editCalories) || selectedWorkout.caloriesBurned,
      });
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      setShowEditModal(false);
      setSelectedWorkout(null);
      await loadData();
    } catch (error) {
      console.error("Error updating workout:", error);
    } finally {
      setSaving(false);
    }
  };

  const groupWorkoutsByDate = (): WorkoutSection[] => {
    const groups: Record<string, Workout[]> = {};
    
    workouts.forEach((workout) => {
      const dateKey = workout.date;
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(workout);
    });

    return Object.entries(groups)
      .map(([date, data]) => ({
        title: formatDate(date),
        data,
      }))
      .sort(
        (a, b) =>
          new Date(b.data[0].date).getTime() -
          new Date(a.data[0].date).getTime()
      );
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (dateStr === today.toISOString().split("T")[0]) {
      return "Today";
    }
    if (dateStr === yesterday.toISOString().split("T")[0]) {
      return "Yesterday";
    }
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
    });
  };

  const handleCopyWorkout = (workout: Workout) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    navigation.navigate("AddWorkout", { copyFrom: workout });
  };

  const getWorkoutIcon = (workout: Workout): keyof typeof Feather.glyphMap => {
    if (workout.category) {
      return categoryIcons[workout.category] || "activity";
    }
    return "activity";
  };

  const getIntensityLabel = (intensity: string) => {
    switch (intensity) {
      case "light":
        return "Light";
      case "moderate":
        return "Medium";
      case "hard":
        return "Hard";
      default:
        return intensity;
    }
  };

  const renderWorkout = ({ item }: { item: Workout }) => (
    <AppCard style={styles.workoutCard} onPress={() => handleWorkoutPress(item)}>
      <View style={styles.workoutHeader}>
        <View
          style={[
            styles.workoutIcon,
            { backgroundColor: theme.primary + "15" },
          ]}
        >
          <Feather
            name={getWorkoutIcon(item)}
            size={20}
            color={theme.primary}
          />
        </View>
        <View style={styles.workoutInfo}>
          <AppText type="bodyMedium">
            {item.exerciseName || item.name || "Workout"}
          </AppText>
          <AppText type="caption" color="secondary">
            {item.duration > 0 ? `${item.duration} min` : ""}
            {item.duration > 0 && item.intensity ? " - " : ""}
            {item.intensity ? getIntensityLabel(item.intensity) : ""}
          </AppText>
        </View>
        <View style={styles.workoutCalories}>
          <AppText type="bodyMedium">{item.caloriesBurned}</AppText>
          <AppText type="micro" color="secondary">
            cal
          </AppText>
        </View>
        <Feather name="chevron-right" size={20} color={theme.textSecondary} style={styles.chevron} />
      </View>
      {item.exercises && item.exercises.length > 0 ? (
        <View style={[styles.exercisesList, { borderTopColor: theme.divider }]}>
          {item.exercises.slice(0, 3).map((ex, idx) => (
            <View key={ex.id || idx} style={styles.exerciseItem}>
              <AppText type="caption" color="secondary">
                {ex.name}: {ex.reps} reps @ {ex.weight} {ex.weightUnit}
              </AppText>
            </View>
          ))}
          {item.exercises.length > 3 ? (
            <AppText type="caption" color="secondary">
              +{item.exercises.length - 3} more
            </AppText>
          ) : null}
        </View>
      ) : null}
    </AppCard>
  );

  const renderSectionHeader = ({
    section,
  }: {
    section: WorkoutSection;
  }) => (
    <View style={[styles.sectionHeader, { backgroundColor: theme.background }]}>
      <AppText type="sectionTitle">{section.title}</AppText>
    </View>
  );

  const sections = groupWorkoutsByDate();

  const SummaryCards = () => (
    <View style={styles.summaryContainer}>
      <View style={styles.summaryRow}>
        <AppCard style={styles.summaryCard}>
          <View style={[styles.summaryIcon, { backgroundColor: theme.primary + "15" }]}>
            <Feather name="clock" size={18} color={theme.primary} />
          </View>
          <AppText type="titleLarge">{daySummary.minutes}</AppText>
          <AppText type="caption" color="secondary">min moved</AppText>
        </AppCard>

        <AppCard style={styles.summaryCard}>
          <View style={[styles.summaryIcon, { backgroundColor: theme.primary + "15" }]}>
            <Feather name="zap" size={18} color={theme.primary} />
          </View>
          <AppText type="titleLarge">{daySummary.calories}</AppText>
          <AppText type="caption" color="secondary">cal burned</AppText>
        </AppCard>

        <AppCard style={styles.summaryCard}>
          <View style={[styles.summaryIcon, { backgroundColor: theme.primary + "15" }]}>
            <Feather name="activity" size={18} color={theme.primary} />
          </View>
          <AppText type="titleLarge">{daySummary.workouts}</AppText>
          <AppText type="caption" color="secondary">workouts</AppText>
        </AppCard>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View
        style={[
          styles.header,
          { paddingTop: headerHeight + Spacing.md },
        ]}
      >
        <AppText type="titleLarge" style={styles.headerTitle}>Move</AppText>
        <DateNavigator />
        <SummaryCards />
        <AppButton
          icon="plus"
          onPress={() => navigation.navigate("AddWorkout")}
          style={styles.addButton}
        >
          Log Workout
        </AppButton>
      </View>

      {workouts.length === 0 ? (
        <View style={[styles.emptyContainer, { paddingBottom: tabBarHeight }]}>
          <EmptyState
            icon="activity"
            title="No workouts logged"
            message="Start tracking your workouts to see your fitness journey"
            actionLabel="Log Workout"
            onAction={() => navigation.navigate("AddWorkout")}
          />
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          renderItem={renderWorkout}
          renderSectionHeader={renderSectionHeader}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: tabBarHeight + Spacing.xl },
          ]}
          scrollIndicatorInsets={{ bottom: insets.bottom }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.primary}
            />
          }
          stickySectionHeadersEnabled={false}
          ListFooterComponent={<AdSlot position="bottom" />}
        />
      )}

      <Modal
        visible={showActionModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowActionModal(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setShowActionModal(false)}
        >
          <View style={[styles.actionSheet, { backgroundColor: theme.card }]}>
            <AppText type="sectionTitle" style={styles.actionTitle}>
              {selectedWorkout?.exerciseName || selectedWorkout?.name || "Workout"}
            </AppText>
            <Pressable
              style={[styles.actionItem, { borderBottomColor: theme.divider }]}
              onPress={handleEdit}
            >
              <Feather name="edit-2" size={20} color={theme.primary} />
              <AppText type="body" style={styles.actionText}>Edit</AppText>
            </Pressable>
            <Pressable
              style={[styles.actionItem, { borderBottomColor: theme.divider }]}
              onPress={() => {
                if (selectedWorkout) {
                  handleCopyWorkout(selectedWorkout);
                  setShowActionModal(false);
                }
              }}
            >
              <Feather name="copy" size={20} color={theme.primary} />
              <AppText type="body" style={styles.actionText}>Copy Workout</AppText>
            </Pressable>
            <Pressable
              style={[styles.actionItem, { borderBottomColor: theme.divider }]}
              onPress={handleDelete}
            >
              <Feather name="trash-2" size={20} color="#E53E3E" />
              <AppText type="body" style={[styles.actionText, { color: "#E53E3E" }]}>
                Delete
              </AppText>
            </Pressable>
            <Pressable
              style={styles.actionItem}
              onPress={() => setShowActionModal(false)}
            >
              <Feather name="x" size={20} color={theme.textSecondary} />
              <AppText type="body" color="secondary" style={styles.actionText}>
                Cancel
              </AppText>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      <Modal
        visible={showEditModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEditModal(false)}
      >
        <View style={styles.modalOverlay}>
          <KeyboardAwareScrollViewCompat
            style={[styles.editModal, { backgroundColor: theme.card }]}
            contentContainerStyle={styles.editContent}
          >
            <View style={styles.editHeader}>
              <AppText type="sectionTitle">Edit Workout</AppText>
              <Pressable onPress={() => setShowEditModal(false)}>
                <Feather name="x" size={24} color={theme.text} />
              </Pressable>
            </View>

            <AppInput
              label="Duration (minutes)"
              value={editDuration}
              onChangeText={setEditDuration}
              keyboardType="number-pad"
              containerStyle={styles.editInput}
            />

            <AppInput
              label="Calories Burned"
              value={editCalories}
              onChangeText={setEditCalories}
              keyboardType="number-pad"
              containerStyle={styles.editInput}
            />

            <AppButton
              onPress={handleSaveEdit}
              disabled={saving}
              style={styles.saveButton}
            >
              {saving ? "Saving..." : "Save Changes"}
            </AppButton>
          </KeyboardAwareScrollViewCompat>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.screenPadding,
    paddingBottom: Spacing.md,
  },
  headerTitle: {
    marginBottom: Spacing.md,
  },
  summaryContainer: {
    marginBottom: Spacing.md,
  },
  summaryRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  summaryCard: {
    flex: 1,
    alignItems: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
  },
  summaryIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xs,
  },
  addButton: {
    alignSelf: "flex-start",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
  },
  listContent: {
    paddingHorizontal: Spacing.screenPadding,
  },
  sectionHeader: {
    paddingVertical: Spacing.md,
  },
  workoutCard: {
    marginBottom: Spacing.sm,
  },
  workoutHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  workoutIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  workoutInfo: {
    flex: 1,
  },
  workoutCalories: {
    alignItems: "flex-end",
    marginRight: Spacing.sm,
  },
  chevron: {
    marginLeft: Spacing.xs,
  },
  exercisesList: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
  },
  exerciseItem: {
    marginBottom: Spacing.xs,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  actionSheet: {
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    padding: Spacing.xl,
  },
  actionTitle: {
    textAlign: "center",
    marginBottom: Spacing.lg,
  },
  actionItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.lg,
    borderBottomWidth: 1,
  },
  actionText: {
    marginLeft: Spacing.md,
  },
  editModal: {
    marginTop: "auto",
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    maxHeight: "80%",
  },
  editContent: {
    padding: Spacing.xl,
  },
  editHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  editInput: {
    marginBottom: Spacing.lg,
  },
  saveButton: {
    marginTop: Spacing.md,
  },
});
