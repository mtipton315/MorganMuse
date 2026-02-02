import React, { useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  View,
  ScrollView,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { MacroProgressRow } from "@/components/MacroProgressRow";
import { QuickActionPill } from "@/components/QuickActionPill";
import { IconButton } from "@/components/IconButton";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { useApp } from "@/contexts/AppContext";
import { FoodStorage, FastStorage, CycleStorage, FoodLog } from "@/lib/storage";
import { Spacing } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function HomeScreen() {
  const { theme } = useTheme();
  const { profile, macroTargets, settings } = useApp();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const navigation = useNavigation<NavigationProp>();

  const [refreshing, setRefreshing] = useState(false);
  const [todayTotals, setTodayTotals] = useState({
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
  });
  const [recentFoods, setRecentFoods] = useState<FoodLog[]>([]);
  const [activeFast, setActiveFast] = useState<any>(null);
  const [cycleInfo, setCycleInfo] = useState<{
    day: number;
    phase: string;
    insight: string;
  } | null>(null);

  const loadData = async () => {
    try {
      const [totals, recent, fast, cycle] = await Promise.all([
        FoodStorage.getTodayTotals(),
        FoodStorage.getRecentFoods(15),
        FastStorage.getActive(),
        settings.cycleTrackingEnabled
          ? CycleStorage.getCurrentCycleDay()
          : null,
      ]);
      setTodayTotals(totals);
      setRecentFoods(recent);
      setActiveFast(fast);
      setCycleInfo(cycle);
    } catch (error) {
      console.error("Error loading home data:", error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [settings.cycleTrackingEnabled])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleQuickAction = (action: string) => {
    switch (action) {
      case "addFood":
        navigation.navigate("LogFood", {});
        break;
      case "scanLabel":
        navigation.navigate("ScanLabel");
        break;
      case "addMeal":
        navigation.navigate("LogMeal");
        break;
      case "copyYesterday":
        handleCopyYesterday();
        break;
      case "addWorkout":
        navigation.navigate("AddWorkout");
        break;
    }
  };

  const handleCopyYesterday = async () => {
    await FoodStorage.copyYesterday();
    await loadData();
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: headerHeight + Spacing.lg,
          paddingBottom: tabBarHeight + Spacing.xl,
        },
      ]}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={theme.primary}
        />
      }
    >
      <View style={styles.header}>
        <View>
          <AppText type="titleLarge">
            Hello, {profile?.displayName || "there"}
          </AppText>
          <AppText type="body" color="secondary">
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              month: "short",
              day: "numeric",
            })}
          </AppText>
        </View>
        <View style={styles.headerButtons}>
          <IconButton
            icon="camera"
            onPress={() => navigation.navigate("ScanLabel")}
            backgroundColor={theme.secondary + "12"}
            color={theme.secondary}
          />
          <IconButton
            icon="mic"
            onPress={() => navigation.navigate("VoiceDraft")}
            backgroundColor={theme.primary + "12"}
            color={theme.primary}
          />
        </View>
      </View>

      <AppCard style={styles.macroCard}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>
          Today
        </AppText>
        <MacroProgressRow
          label="Protein"
          consumed={todayTotals.protein}
          target={macroTargets?.protein || 150}
          color={theme.primary}
        />
        <MacroProgressRow
          label="Carbs"
          consumed={todayTotals.carbs}
          target={macroTargets?.carbs || 200}
          color={theme.secondary}
        />
        <MacroProgressRow
          label="Fat"
          consumed={todayTotals.fat}
          target={macroTargets?.fat || 70}
          color={theme.warning}
        />
        <MacroProgressRow
          label="Calories"
          consumed={todayTotals.calories}
          target={macroTargets?.calories || 2000}
          unit=""
          color={theme.primary}
        />
      </AppCard>

      {activeFast ? (
        <AppCard
          style={styles.contextCard}
          onPress={() => navigation.navigate("Main", { screen: "FastTab" })}
        >
          <View style={styles.contextHeader}>
            <AppText type="sectionTitle">Fast in Progress</AppText>
            <AppText type="caption" color="link">
              View
            </AppText>
          </View>
          <AppText type="body" color="secondary">
            Started{" "}
            {new Date(activeFast.startTime).toLocaleTimeString([], {
              hour: "numeric",
              minute: "2-digit",
            })}
          </AppText>
        </AppCard>
      ) : settings.cycleTrackingEnabled && cycleInfo ? (
        <AppCard
          style={styles.contextCard}
          onPress={() => navigation.navigate("CycleOverview")}
        >
          <View style={styles.contextHeader}>
            <AppText type="sectionTitle">Cycle</AppText>
            <AppText type="caption" color="link">
              View
            </AppText>
          </View>
          <AppText type="bodyMedium">
            Day {cycleInfo.day} - {cycleInfo.phase}
          </AppText>
          <AppText type="caption" color="secondary" style={styles.cycleInsight}>
            {cycleInfo.insight}
          </AppText>
        </AppCard>
      ) : null}

      <View style={styles.quickActionsSection}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>
          Quick Actions
        </AppText>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickActions}
        >
          <QuickActionPill
            icon="plus-circle"
            label="Add Food"
            onPress={() => handleQuickAction("addFood")}
          />
          <QuickActionPill
            icon="camera"
            label="Scan Label"
            onPress={() => handleQuickAction("scanLabel")}
          />
          <QuickActionPill
            icon="layers"
            label="Add Meal"
            onPress={() => handleQuickAction("addMeal")}
          />
          <QuickActionPill
            icon="copy"
            label="Copy Yesterday"
            onPress={() => handleQuickAction("copyYesterday")}
          />
          <QuickActionPill
            icon="activity"
            label="Add Workout"
            onPress={() => handleQuickAction("addWorkout")}
          />
        </ScrollView>
      </View>

      <View style={styles.recentsSection}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>
          Recents
        </AppText>
        {recentFoods.length > 0 ? (
          <AppCard noPadding>
            {recentFoods.slice(0, 5).map((food, index) => (
              <View
                key={food.id}
                style={[
                  styles.recentItem,
                  {
                    borderBottomColor: theme.divider,
                    borderBottomWidth:
                      index < Math.min(recentFoods.length, 5) - 1 ? 1 : 0,
                  },
                ]}
              >
                <View style={styles.recentItemContent}>
                  <AppText type="bodyMedium">{food.foodName}</AppText>
                  <AppText type="caption" color="secondary">
                    {food.quantity} {food.unit} - {food.mealType}
                  </AppText>
                </View>
                <AppText type="body">{food.calories} cal</AppText>
              </View>
            ))}
          </AppCard>
        ) : (
          <EmptyState
            icon="coffee"
            title="No recent foods"
            message="Start logging your meals to see them here"
            actionLabel="Add Food"
            onAction={() => handleQuickAction("addFood")}
          />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.screenPadding,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.xl,
  },
  headerButtons: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  macroCard: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  contextCard: {
    marginBottom: Spacing.lg,
  },
  contextHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  cycleInsight: {
    marginTop: Spacing.xs,
  },
  quickActionsSection: {
    marginBottom: Spacing.xl,
  },
  quickActions: {
    paddingRight: Spacing.lg,
  },
  recentsSection: {
    marginBottom: Spacing.xl,
  },
  recentItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.lg,
  },
  recentItemContent: {
    flex: 1,
  },
});
