import React, { useState, useCallback } from "react";
import {
  StyleSheet,
  View,
  ScrollView,
  Pressable,
  Modal,
  Platform,
  ActionSheetIOS,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import DateTimePicker from "@react-native-community/datetimepicker";

import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { useTheme } from "@/hooks/useTheme";
import { useApp } from "@/contexts/AppContext";
import { useDiary } from "@/contexts/DiaryContext";
import { FoodStorage, WorkoutStorage, FoodLog } from "@/lib/storage";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

type MealType = "breakfast" | "lunch" | "dinner" | "snack";

const MEAL_SECTIONS: { type: MealType; label: string }[] = [
  { type: "breakfast", label: "Breakfast" },
  { type: "lunch", label: "Lunch" },
  { type: "dinner", label: "Dinner" },
  { type: "snack", label: "Snacks" },
];

export default function DiaryScreen() {
  const { theme } = useTheme();
  const { macroTargets } = useApp();
  const { selectedDate, setSelectedDate } = useDiary();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const navigation = useNavigation<NavigationProp>();

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [foodLogs, setFoodLogs] = useState<FoodLog[]>([]);
  const [exerciseCalories, setExerciseCalories] = useState(0);
  const [selectedFood, setSelectedFood] = useState<FoodLog | null>(null);
  const [showActionModal, setShowActionModal] = useState(false);

  const loadData = async () => {
    try {
      const dateStr = selectedDate.toISOString().split("T")[0];
      const logs = await FoodStorage.getLogsByDate(dateStr);
      setFoodLogs(logs);

      const workouts = await WorkoutStorage.getAll();
      const dayWorkouts = workouts.filter((w) => w.date === dateStr);
      const exerciseCals = dayWorkouts.reduce((sum, w) => sum + w.caloriesBurned, 0);
      setExerciseCalories(exerciseCals);
    } catch (error) {
      console.error("Error loading diary data:", error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [selectedDate])
  );

  const isToday = () => {
    const today = new Date();
    return (
      selectedDate.getDate() === today.getDate() &&
      selectedDate.getMonth() === today.getMonth() &&
      selectedDate.getFullYear() === today.getFullYear()
    );
  };

  const formatDateLabel = () => {
    if (isToday()) return "Today";
    return selectedDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  const goToPreviousDay = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() - 1);
    setSelectedDate(newDate);
  };

  const goToNextDay = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + 1);
    setSelectedDate(newDate);
  };

  const handleDateChange = (event: any, date?: Date) => {
    setShowDatePicker(false);
    if (date) {
      setSelectedDate(date);
    }
  };

  const getFoodCalories = () => {
    return foodLogs.reduce((sum, log) => sum + log.calories, 0);
  };

  const getCaloriesRemaining = () => {
    const goal = macroTargets?.calories || 0;
    const food = getFoodCalories();
    return goal - food + exerciseCalories;
  };

  const getMealFoods = (mealType: MealType) => {
    return foodLogs.filter((log) => log.mealType === mealType);
  };

  const handleAddFood = (mealType: MealType) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    const dateStr = selectedDate.toISOString().split("T")[0];

    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ["Search Foods", "Scan Label", "Create Custom Food", "Cancel"],
          cancelButtonIndex: 3,
        },
        (buttonIndex) => {
          if (buttonIndex === 0) {
            navigation.navigate("FoodSearch", { mealType, date: dateStr });
          } else if (buttonIndex === 1) {
            navigation.navigate("ScanLabel", { mealType, date: dateStr });
          } else if (buttonIndex === 2) {
            navigation.navigate("CreateCustomFood", {});
          }
        }
      );
    } else {
      Alert.alert(
        "Add Food",
        "Choose an option",
        [
          {
            text: "Search Foods",
            onPress: () => navigation.navigate("FoodSearch", { mealType, date: dateStr }),
          },
          {
            text: "Scan Label",
            onPress: () => navigation.navigate("ScanLabel", { mealType, date: dateStr }),
          },
          {
            text: "Create Custom Food",
            onPress: () => navigation.navigate("CreateCustomFood", {}),
          },
          { text: "Cancel", style: "cancel" },
        ]
      );
    }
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
    await FoodStorage.deleteLog(selectedFood.id);
    setShowActionModal(false);
    setSelectedFood(null);
    await loadData();
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View
        style={[
          styles.dateHeader,
          {
            paddingTop: headerHeight + Spacing.sm,
            backgroundColor: theme.background,
            borderBottomColor: theme.divider,
          },
        ]}
      >
        <Pressable onPress={goToPreviousDay} style={styles.dateNavButton}>
          <Feather name="chevron-left" size={24} color={theme.primary} />
        </Pressable>
        <Pressable
          onPress={() => setShowDatePicker(true)}
          style={styles.dateLabelContainer}
        >
          <AppText type="h3">{formatDateLabel()}</AppText>
          <Feather
            name="chevron-down"
            size={18}
            color={theme.textSecondary}
            style={styles.dateDropdownIcon}
          />
        </Pressable>
        <Pressable onPress={goToNextDay} style={styles.dateNavButton}>
          <Feather name="chevron-right" size={24} color={theme.primary} />
        </Pressable>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: tabBarHeight + 80 },
        ]}
      >
        <AppCard style={styles.summaryCard}>
          <AppText type="sectionTitle" style={styles.summaryTitle}>
            Calories Remaining
          </AppText>
          {macroTargets?.calories ? (
            <>
              <View style={styles.mathRow}>
                <View style={styles.mathItem}>
                  <AppText type="h2" style={{ color: theme.primary }}>
                    {macroTargets.calories}
                  </AppText>
                  <AppText type="caption" color="secondary">
                    Goal
                  </AppText>
                </View>
                <AppText type="h3" color="secondary">
                  -
                </AppText>
                <View style={styles.mathItem}>
                  <AppText type="h2">{getFoodCalories()}</AppText>
                  <AppText type="caption" color="secondary">
                    Food
                  </AppText>
                </View>
                <AppText type="h3" color="secondary">
                  +
                </AppText>
                <View style={styles.mathItem}>
                  <AppText type="h2">{exerciseCalories}</AppText>
                  <AppText type="caption" color="secondary">
                    Exercise
                  </AppText>
                </View>
                <AppText type="h3" color="secondary">
                  =
                </AppText>
                <View style={styles.mathItem}>
                  <AppText
                    type="h2"
                    style={{
                      color:
                        getCaloriesRemaining() >= 0
                          ? theme.success
                          : "#E53E3E",
                    }}
                  >
                    {getCaloriesRemaining()}
                  </AppText>
                  <AppText type="caption" color="secondary">
                    Remaining
                  </AppText>
                </View>
              </View>
            </>
          ) : (
            <View style={styles.noGoalContainer}>
              <View style={styles.mathRow}>
                <View style={styles.mathItem}>
                  <AppText type="h2">{getFoodCalories()}</AppText>
                  <AppText type="caption" color="secondary">
                    Food
                  </AppText>
                </View>
                <AppText type="h3" color="secondary">
                  /
                </AppText>
                <View style={styles.mathItem}>
                  <AppText type="h2">{exerciseCalories}</AppText>
                  <AppText type="caption" color="secondary">
                    Exercise
                  </AppText>
                </View>
              </View>
              <Pressable
                onPress={() => navigation.navigate("EditMacros")}
                style={styles.setGoalLink}
              >
                <AppText type="body" color="link">
                  Set calorie target
                </AppText>
              </Pressable>
            </View>
          )}
        </AppCard>

        {MEAL_SECTIONS.map((section) => {
          const mealFoods = getMealFoods(section.type);
          const mealCalories = mealFoods.reduce((sum, f) => sum + f.calories, 0);

          return (
            <AppCard key={section.type} style={styles.mealCard} noPadding>
              <View style={styles.mealHeader}>
                <AppText type="sectionTitle">{section.label}</AppText>
                <Pressable onPress={() => handleAddFood(section.type)}>
                  <AppText type="body" color="link">
                    Add Food
                  </AppText>
                </Pressable>
              </View>
              {mealFoods.length > 0 ? (
                <>
                  {mealFoods.map((food, index) => (
                    <Pressable
                      key={food.id}
                      style={[
                        styles.foodRow,
                        {
                          borderBottomColor: theme.divider,
                          borderBottomWidth:
                            index < mealFoods.length - 1 ? 1 : 0,
                        },
                      ]}
                      onPress={() => handleFoodPress(food)}
                    >
                      <View style={styles.foodInfo}>
                        <AppText type="body">{food.foodName}</AppText>
                        <AppText type="caption" color="secondary">
                          {food.quantity} {food.unit} | P: {food.protein}g C:{" "}
                          {food.carbs}g F: {food.fat}g
                        </AppText>
                      </View>
                      <AppText type="bodyMedium">{food.calories}</AppText>
                    </Pressable>
                  ))}
                  <View
                    style={[
                      styles.mealTotal,
                      { borderTopColor: theme.divider },
                    ]}
                  >
                    <AppText type="caption" color="secondary">
                      Total
                    </AppText>
                    <AppText type="bodyMedium">{mealCalories} cal</AppText>
                  </View>
                </>
              ) : (
                <View style={styles.emptyMeal}>
                  <AppText type="caption" color="secondary">
                    No foods logged
                  </AppText>
                </View>
              )}
            </AppCard>
          );
        })}
      </ScrollView>

      {showDatePicker ? (
        <Modal transparent animationType="fade" visible={showDatePicker}>
          <Pressable
            style={styles.datePickerOverlay}
            onPress={() => setShowDatePicker(false)}
          >
            <View
              style={[styles.datePickerContainer, { backgroundColor: theme.card }]}
            >
              <DateTimePicker
                value={selectedDate}
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={handleDateChange}
                textColor={theme.text}
              />
              {Platform.OS === "ios" ? (
                <Pressable
                  onPress={() => setShowDatePicker(false)}
                  style={[styles.datePickerDone, { backgroundColor: theme.primary }]}
                >
                  <AppText type="bodyMedium" style={{ color: theme.buttonText }}>
                    Done
                  </AppText>
                </Pressable>
              ) : null}
            </View>
          </Pressable>
        </Modal>
      ) : null}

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
                {selectedFood.quantity} {selectedFood.unit} -{" "}
                {selectedFood.calories} cal
              </AppText>
            ) : null}
            <Pressable
              style={[styles.actionItem, { borderBottomColor: theme.divider }]}
              onPress={handleDeleteFood}
            >
              <Feather name="trash-2" size={20} color="#E53E3E" />
              <AppText
                type="body"
                style={[styles.actionText, { color: "#E53E3E" }]}
              >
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  dateHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
  },
  dateNavButton: {
    padding: Spacing.sm,
  },
  dateLabelContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  dateDropdownIcon: {
    marginLeft: Spacing.xs,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: Spacing.lg,
  },
  summaryCard: {
    marginBottom: Spacing.lg,
  },
  summaryTitle: {
    marginBottom: Spacing.md,
    textAlign: "center",
  },
  mathRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
  },
  mathItem: {
    alignItems: "center",
  },
  noGoalContainer: {
    alignItems: "center",
  },
  setGoalLink: {
    marginTop: Spacing.md,
  },
  mealCard: {
    marginBottom: Spacing.md,
  },
  mealHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  foodRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  foodInfo: {
    flex: 1,
    marginRight: Spacing.md,
  },
  mealTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
  },
  emptyMeal: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
  },
  datePickerOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  datePickerContainer: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    width: "90%",
    maxWidth: 400,
  },
  datePickerDone: {
    marginTop: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: "center",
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
});
