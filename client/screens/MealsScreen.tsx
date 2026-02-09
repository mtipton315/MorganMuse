import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Typography } from "@/constants/theme";
import { MealsStorage, MealItemsStorage, Meal, MealItem } from "@/lib/storage";

interface MealWithTotals extends Meal {
  itemCount: number;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
}

export default function MealsScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<any>();

  const [meals, setMeals] = useState<MealWithTotals[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadMeals = useCallback(async () => {
    const allMeals = await MealsStorage.getAll();
    const mealsWithTotals: MealWithTotals[] = await Promise.all(
      allMeals.map(async (meal) => {
        const items = await MealItemsStorage.getByMealId(meal.id);
        const totals = items.reduce(
          (acc, item) => ({
            calories: acc.calories + item.caloriesSnapshot * item.quantity,
            protein: acc.protein + item.proteinSnapshot * item.quantity,
            carbs: acc.carbs + item.carbsSnapshot * item.quantity,
            fat: acc.fat + item.fatSnapshot * item.quantity,
          }),
          { calories: 0, protein: 0, carbs: 0, fat: 0 }
        );
        return {
          ...meal,
          itemCount: items.length,
          totalCalories: totals.calories / meal.defaultServings,
          totalProtein: totals.protein / meal.defaultServings,
          totalCarbs: totals.carbs / meal.defaultServings,
          totalFat: totals.fat / meal.defaultServings,
        };
      })
    );
    setMeals(mealsWithTotals);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadMeals();
    }, [loadMeals])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMeals();
    setRefreshing(false);
  };

  const handleCreateMeal = () => {
    navigation.navigate("EditMeal", { isNew: true });
  };

  const handleMealPress = (meal: MealWithTotals) => {
    navigation.navigate("MealDetail", { mealId: meal.id });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: headerHeight + Spacing.lg,
            paddingBottom: insets.bottom + Spacing.xl,
          },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
          />
        }
      >
        <View style={styles.actionButtons}>
          <Pressable
            style={[styles.addButton, { backgroundColor: theme.primary }]}
            onPress={handleCreateMeal}
            testID="button-add-meal"
          >
            <Feather name="plus" size={20} color={theme.buttonText} />
            <Text style={[styles.addButtonText, { color: theme.buttonText }]}>
              Add Meal
            </Text>
          </Pressable>
          <Pressable
            style={[styles.voiceButton, { borderColor: theme.primary }]}
            onPress={() => navigation.navigate("VoiceDraft")}
            testID="button-voice-log"
          >
            <Feather name="mic" size={20} color={theme.primary} />
            <Text style={[styles.voiceButtonText, { color: theme.primary }]}>
              Voice Log
            </Text>
          </Pressable>
        </View>

        {meals.length === 0 ? (
          <View style={styles.emptyState}>
            <Feather name="layers" size={48} color={theme.textSecondary} />
            <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
              No meals yet
            </Text>
            <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
              Save your go-to recipes so you can log them in one tap.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {meals.map((meal) => (
              <Pressable
                key={meal.id}
                style={[styles.mealRow, { backgroundColor: theme.card }]}
                onPress={() => handleMealPress(meal)}
                testID={`card-meal-${meal.id}`}
              >
                <View style={styles.mealInfo}>
                  <Text
                    style={[styles.mealName, { color: theme.textPrimary }]}
                    numberOfLines={1}
                  >
                    {meal.name}
                  </Text>
                  <Text
                    style={[styles.itemCount, { color: theme.textSecondary }]}
                  >
                    {meal.itemCount} item{meal.itemCount !== 1 ? "s" : ""}
                  </Text>
                </View>
                <View style={styles.macroInfo}>
                  <Text style={[styles.calories, { color: theme.primary }]}>
                    {Math.round(meal.totalCalories)} cal
                  </Text>
                  <Text style={[styles.macros, { color: theme.textSecondary }]}>
                    P {Math.round(meal.totalProtein)}g C{" "}
                    {Math.round(meal.totalCarbs)}g F {Math.round(meal.totalFat)}g
                  </Text>
                </View>
                <Feather
                  name="chevron-right"
                  size={20}
                  color={theme.textSecondary}
                />
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
  },
  list: {
    gap: Spacing.sm,
  },
  mealRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.md,
  },
  mealInfo: {
    flex: 1,
    gap: 2,
  },
  mealName: {
    ...Typography.bodyMedium,
  },
  itemCount: {
    ...Typography.caption,
  },
  macroInfo: {
    alignItems: "flex-end",
    gap: 2,
  },
  calories: {
    ...Typography.bodyMedium,
  },
  macros: {
    ...Typography.micro,
  },
  emptyState: {
    alignItems: "center",
    paddingTop: Spacing["4xl"],
    gap: Spacing.md,
  },
  emptyTitle: {
    ...Typography.sectionTitle,
    marginTop: Spacing.md,
  },
  emptyBody: {
    ...Typography.body,
    textAlign: "center",
    paddingHorizontal: Spacing.xl,
  },
  ctaButton: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.lg,
  },
  ctaText: {
    ...Typography.button,
  },
  secondaryCta: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginTop: Spacing.sm,
  },
  secondaryCtaText: {
    ...Typography.button,
  },
  actionButtons: {
    flexDirection: "row" as const,
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  addButton: {
    flex: 1,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  addButtonText: {
    ...Typography.button,
  },
  voiceButton: {
    flex: 1,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
  },
  voiceButtonText: {
    ...Typography.button,
  },
});
