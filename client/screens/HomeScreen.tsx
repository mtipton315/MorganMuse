import React, { useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  View,
  ScrollView,
  RefreshControl,
  Pressable,
  Modal,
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
import { AppCard } from "@/components/AppCard";
import { MacroProgressRow } from "@/components/MacroProgressRow";
import { QuickActionPill } from "@/components/QuickActionPill";
import { IconButton } from "@/components/IconButton";
import { EmptyState } from "@/components/EmptyState";
import { AddWaterModal } from "@/components/AddWaterModal";
import { EditWaterModal } from "@/components/EditWaterModal";
import { DateNavigator } from "@/components/DateNavigator";
import { useTheme } from "@/hooks/useTheme";
import { useApp } from "@/contexts/AppContext";
import { useDate } from "@/contexts/DateContext";
import { FoodStorage, FastStorage, CycleStorage, WaterStorage, FoodLog } from "@/lib/storage";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function HomeScreen() {
  const { theme } = useTheme();
  const { profile, macroTargets, settings } = useApp();
  const { selectedDateStr, formatDateLabel, isToday } = useDate();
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
    character: string;
    synopsis: string;
    helpLine: string;
    isEstimated: boolean;
  } | null>(null);
  const [selectedFood, setSelectedFood] = useState<FoodLog | null>(null);
  const [showActionModal, setShowActionModal] = useState(false);
  const [waterTotal, setWaterTotal] = useState(0);
  const [showWaterModal, setShowWaterModal] = useState(false);
  const [showEditWaterModal, setShowEditWaterModal] = useState(false);

  const loadData = async () => {
    try {
      const [totals, recent, fast, cycle, water] = await Promise.all([
        FoodStorage.getTotalsByDate(selectedDateStr),
        FoodStorage.getLogsByDate(selectedDateStr),
        FastStorage.getActive(),
        settings.cycleTrackingEnabled
          ? CycleStorage.getCurrentCycleDay()
          : null,
        settings.waterTrackingEnabled
          ? WaterStorage.getTotalByDate(selectedDateStr)
          : 0,
      ]);
      setTodayTotals(totals);
      setRecentFoods(recent);
      setActiveFast(fast);
      setCycleInfo(cycle);
      setWaterTotal(water);
    } catch (error) {
      console.error("Error loading home data:", error);
    }
  };

  const handleAddWater = async (amountOz: number) => {
    await WaterStorage.add(amountOz);
    setWaterTotal((prev) => prev + amountOz);
  };

  const handleEditWater = async (newTotal: number) => {
    await WaterStorage.setTotal(newTotal);
    setWaterTotal(newTotal);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [settings.cycleTrackingEnabled, settings.waterTrackingEnabled, selectedDateStr])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleFoodPress = (food: FoodLog) => {
    setSelectedFood(food);
    setShowActionModal(true);
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleDeleteFood = async () => {
    if (!selectedFood) return;
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
    await FoodStorage.deleteFoodLog(selectedFood.id);
    setShowActionModal(false);
    setSelectedFood(null);
    await loadData();
  };

  const handleQuickAction = (action: string) => {
    const getDefaultMealType = (): "breakfast" | "lunch" | "dinner" | "snack" => {
      const hour = new Date().getHours();
      if (hour < 11) return "breakfast";
      if (hour < 15) return "lunch";
      if (hour < 20) return "dinner";
      return "snack";
    };
    
    switch (action) {
      case "addFood":
        navigation.navigate("FoodSearch", {
          mealType: getDefaultMealType(),
          date: new Date().toISOString().split("T")[0],
        });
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
        <View style={styles.headerTop}>
          <AppText type="titleLarge">Dashboard</AppText>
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
        <DateNavigator />
      </View>

      <AppCard style={styles.macroCard}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>
          {formatDateLabel()}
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

      {settings.waterTrackingEnabled ? (
        <AppCard style={styles.waterCard}>
          <View style={styles.waterRow}>
            <Pressable
              style={styles.waterInfo}
              onPress={() => setShowEditWaterModal(true)}
            >
              <AppText type="caption" color="secondary">
                Water today
              </AppText>
              <View style={styles.waterValueRow}>
                <AppText type="h2">{waterTotal}</AppText>
                <AppText type="body" color="secondary" style={styles.waterUnit}>
                  oz
                </AppText>
                {settings.waterGoalOz ? (
                  <AppText type="caption" color="secondary">
                    {" / "}
                    {settings.waterGoalOz} oz
                  </AppText>
                ) : null}
              </View>
              {settings.waterGoalOz ? (
                <View style={[styles.waterProgress, { backgroundColor: theme.divider }]}>
                  <View
                    style={[
                      styles.waterProgressFill,
                      {
                        backgroundColor: theme.primary,
                        width: `${Math.min((waterTotal / settings.waterGoalOz) * 100, 100)}%`,
                      },
                    ]}
                  />
                </View>
              ) : null}
              <AppText type="caption" color="link" style={styles.editHint}>
                Tap to edit
              </AppText>
            </Pressable>
            <Pressable
              onPress={() => setShowWaterModal(true)}
              style={[styles.waterAddButton, { backgroundColor: theme.primary + "15" }]}
            >
              <Feather name="plus-circle" size={24} color={theme.primary} />
            </Pressable>
          </View>
        </AppCard>
      ) : null}

      {activeFast ? (
        <AppCard
          style={styles.contextCard}
          onPress={() => navigation.navigate("Main", { screen: "MoreTab" } as any)}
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
            Cycle Day {cycleInfo.day}
          </AppText>
          <AppText type="body" style={styles.cyclePhase}>
            {cycleInfo.phase} ({cycleInfo.character})
          </AppText>
          <AppText type="caption" color="secondary" style={styles.cycleInsight}>
            {cycleInfo.synopsis}
          </AppText>
          {settings.cycleTipsEnabled ? (
            <AppText type="caption" color="secondary" style={styles.cycleTip}>
              {cycleInfo.helpLine}
            </AppText>
          ) : null}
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
              <Pressable
                key={food.id}
                style={[
                  styles.recentItem,
                  {
                    borderBottomColor: theme.divider,
                    borderBottomWidth:
                      index < Math.min(recentFoods.length, 5) - 1 ? 1 : 0,
                  },
                ]}
                onPress={() => handleFoodPress(food)}
              >
                <View style={styles.recentItemContent}>
                  <AppText type="bodyMedium">{food.foodName}</AppText>
                  <AppText type="caption" color="secondary">
                    {food.quantity} {food.unit} - {food.mealType}
                  </AppText>
                </View>
                <View style={styles.recentItemRight}>
                  <AppText type="body">{food.calories} cal</AppText>
                  <Feather name="chevron-right" size={16} color={theme.textSecondary} />
                </View>
              </Pressable>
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
              {selectedFood?.foodName || "Food Entry"}
            </AppText>
            {selectedFood ? (
              <AppText
                type="body"
                color="secondary"
                style={styles.actionSubtitle}
              >
                {selectedFood.quantity} {selectedFood.unit} - {selectedFood.calories} cal
              </AppText>
            ) : null}
            <Pressable
              style={[styles.actionItem, { borderBottomColor: theme.divider }]}
              onPress={handleDeleteFood}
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

      <AddWaterModal
        visible={showWaterModal}
        onClose={() => setShowWaterModal(false)}
        onAdd={handleAddWater}
      />

      <EditWaterModal
        visible={showEditWaterModal}
        currentTotal={waterTotal}
        onClose={() => setShowEditWaterModal(false)}
        onSave={handleEditWater}
      />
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
    marginBottom: Spacing.lg,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.xs,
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
  cyclePhase: {
    marginTop: Spacing.xs,
  },
  cycleInsight: {
    marginTop: Spacing.xs,
  },
  cycleTip: {
    marginTop: Spacing.xs,
    fontStyle: "italic",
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
  recentItemRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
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
    marginBottom: Spacing.xs,
  },
  actionSubtitle: {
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
  waterCard: {
    marginBottom: Spacing.lg,
  },
  waterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  waterInfo: {
    flex: 1,
  },
  waterValueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    marginTop: Spacing.xs,
  },
  waterUnit: {
    marginLeft: Spacing.xs,
  },
  waterProgress: {
    height: 4,
    borderRadius: 2,
    marginTop: Spacing.sm,
    overflow: "hidden",
  },
  waterProgressFill: {
    height: "100%",
    borderRadius: 2,
  },
  waterAddButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: Spacing.md,
  },
  editHint: {
    marginTop: Spacing.xs,
  },
});
