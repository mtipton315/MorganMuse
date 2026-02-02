import React, { useState, useCallback } from "react";
import {
  StyleSheet,
  View,
  FlatList,
  SectionList,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";

import { AppText } from "@/components/AppText";
import { AppButton } from "@/components/AppButton";
import { AppCard } from "@/components/AppCard";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { WorkoutStorage, Workout } from "@/lib/storage";
import { Spacing } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const workoutIcons: Record<string, keyof typeof Feather.glyphMap> = {
  walking: "navigation",
  running: "zap",
  strength: "target",
  yoga: "sun",
  cycling: "repeat",
  other: "activity",
};

const workoutLabels: Record<string, string> = {
  walking: "Walking",
  running: "Running",
  strength: "Strength",
  yoga: "Yoga",
  cycling: "Cycling",
  other: "Other",
};

interface WorkoutSection {
  title: string;
  data: Workout[];
}

export default function MoveScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const navigation = useNavigation<NavigationProp>();

  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [refreshing, setRefreshing] = useState(false);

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
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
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

  const renderWorkout = ({ item }: { item: Workout }) => (
    <AppCard style={styles.workoutCard}>
      <View style={styles.workoutHeader}>
        <View
          style={[
            styles.workoutIcon,
            { backgroundColor: theme.primary + "15" },
          ]}
        >
          <Feather
            name={workoutIcons[item.type] || "activity"}
            size={20}
            color={theme.primary}
          />
        </View>
        <View style={styles.workoutInfo}>
          <AppText type="bodyMedium">
            {workoutLabels[item.type] || "Workout"}
          </AppText>
          <AppText type="caption" color="secondary">
            {item.duration} min - {item.intensity}
          </AppText>
        </View>
        <View style={styles.workoutCalories}>
          <AppText type="bodyMedium">{item.caloriesBurned}</AppText>
          <AppText type="micro" color="secondary">
            cal
          </AppText>
        </View>
      </View>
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

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View
        style={[
          styles.header,
          { paddingTop: headerHeight + Spacing.md },
        ]}
      >
        <AppButton
          icon="plus"
          onPress={() => navigation.navigate("AddWorkout")}
          style={styles.addButton}
        >
          Add Workout
        </AppButton>
      </View>

      {workouts.length === 0 ? (
        <View style={[styles.emptyContainer, { paddingBottom: tabBarHeight }]}>
          <EmptyState
            icon="activity"
            title="No workouts logged"
            message="Start tracking your workouts to see your fitness journey"
            actionLabel="Add Workout"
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
        />
      )}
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
  },
});
