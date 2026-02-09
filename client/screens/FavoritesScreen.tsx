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
import {
  FavoritesStorage,
  MyFoodsStorage,
  MealsStorage,
  MealItemsStorage,
  Favorite,
  FoodItem,
  Meal,
  FoodSource,
} from "@/lib/storage";
import { commonFoods } from "@/data/commonFoods";

type FilterType = "all" | "foods" | "meals";

interface FavoriteFood extends Favorite {
  food: FoodItem;
}

interface FavoriteMeal extends Favorite {
  meal: Meal;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  itemCount: number;
}

export default function FavoritesScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<any>();

  const [filter, setFilter] = useState<FilterType>("all");
  const [favoriteFoods, setFavoriteFoods] = useState<FavoriteFood[]>([]);
  const [favoriteMeals, setFavoriteMeals] = useState<FavoriteMeal[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadFavorites = useCallback(async () => {
    const allFavorites = await FavoritesStorage.getAll();
    const customFoods = await MyFoodsStorage.getAll();
    const allMeals = await MealsStorage.getAll();

    const coreFoodsMap = new Map(commonFoods.map((f, index) => [`core_${index}`, f]));

    const foods: FavoriteFood[] = [];
    const meals: FavoriteMeal[] = [];

    for (const fav of allFavorites) {
      if (fav.itemType === "food") {
        let food = customFoods.find((f) => f.id === fav.refId);
        if (!food) {
          const coreFood = coreFoodsMap.get(fav.refId);
          if (coreFood) {
            food = {
              id: fav.refId,
              name: coreFood.name,
              brand: undefined,
              servingLabel: coreFood.defaultServingLabel,
              gramsPerServing: coreFood.gramsPerServing,
              calories: coreFood.calories,
              protein: coreFood.protein,
              carbs: coreFood.carbs,
              fat: coreFood.fat,
              source: "core" as FoodSource,
              createdAt: new Date().toISOString(),
            };
          }
        }
        if (food) {
          foods.push({ ...fav, food });
        }
      } else if (fav.itemType === "meal") {
        const meal = allMeals.find((m) => m.id === fav.refId);
        if (meal) {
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
          meals.push({
            ...fav,
            meal,
            totalCalories: totals.calories / meal.defaultServings,
            totalProtein: totals.protein / meal.defaultServings,
            totalCarbs: totals.carbs / meal.defaultServings,
            totalFat: totals.fat / meal.defaultServings,
            itemCount: items.length,
          });
        }
      }
    }

    setFavoriteFoods(foods);
    setFavoriteMeals(meals);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadFavorites();
    }, [loadFavorites])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadFavorites();
    setRefreshing(false);
  };

  const handleFoodPress = (food: FoodItem) => {
    navigation.navigate("FoodDetail", { food });
  };

  const handleMealPress = (mealId: string) => {
    navigation.navigate("MealDetail", { mealId });
  };

  const showFoods = filter === "all" || filter === "foods";
  const showMeals = filter === "all" || filter === "meals";
  const isEmpty = favoriteFoods.length === 0 && favoriteMeals.length === 0;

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
        <Pressable
          style={[styles.addButton, { backgroundColor: theme.primary }]}
          onPress={() => navigation.navigate("MyFoods")}
          testID="button-add-favorites"
        >
          <Feather name="plus" size={20} color={theme.buttonText} />
          <Text style={[styles.addButtonText, { color: theme.buttonText }]}>
            Add Favorites
          </Text>
        </Pressable>

        <View style={styles.filterRow}>
          {(["all", "foods", "meals"] as FilterType[]).map((f) => (
            <Pressable
              key={f}
              style={[
                styles.filterChip,
                {
                  backgroundColor: filter === f ? theme.primary : theme.card,
                  borderColor: filter === f ? theme.primary : theme.divider,
                },
              ]}
              onPress={() => setFilter(f)}
            >
              <Text
                style={[
                  styles.filterLabel,
                  {
                    color: filter === f ? theme.buttonText : theme.textPrimary,
                  },
                ]}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </Pressable>
          ))}
        </View>

        {isEmpty ? (
          <View style={styles.emptyState}>
            <Feather name="heart" size={48} color={theme.textSecondary} />
            <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
              No favorites yet
            </Text>
            <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
              Tap the heart on foods or meals to pin them here.
            </Text>
            <Pressable
              style={[styles.ctaButton, { backgroundColor: theme.primary }]}
              onPress={() => navigation.navigate("MyFoods")}
            >
              <Text style={[styles.ctaText, { color: theme.buttonText }]}>
                Go to My Foods
              </Text>
            </Pressable>
            <Pressable
              style={[styles.secondaryCta, { borderColor: theme.primary }]}
              onPress={() => navigation.navigate("Meals")}
            >
              <Text style={[styles.secondaryCtaText, { color: theme.primary }]}>
                Go to Meals
              </Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.list}>
            {showFoods && favoriteFoods.length > 0 ? (
              <>
                {filter === "all" ? (
                  <Text
                    style={[styles.sectionHeader, { color: theme.textSecondary }]}
                  >
                    Foods
                  </Text>
                ) : null}
                {favoriteFoods.map((fav) => (
                  <Pressable
                    key={fav.id}
                    style={[styles.row, { backgroundColor: theme.card }]}
                    onPress={() => handleFoodPress(fav.food)}
                  >
                    <View style={styles.rowInfo}>
                      <Text
                        style={[styles.rowName, { color: theme.textPrimary }]}
                        numberOfLines={1}
                      >
                        {fav.food.name}
                      </Text>
                      {fav.food.brand ? (
                        <Text
                          style={[
                            styles.rowSubtext,
                            { color: theme.textSecondary },
                          ]}
                          numberOfLines={1}
                        >
                          {fav.food.brand}
                        </Text>
                      ) : null}
                    </View>
                    <View style={styles.macroInfo}>
                      <Text style={[styles.calories, { color: theme.primary }]}>
                        {Math.round(fav.food.calories)} cal
                      </Text>
                      <Text
                        style={[styles.macros, { color: theme.textSecondary }]}
                      >
                        P {Math.round(fav.food.protein)}g C{" "}
                        {Math.round(fav.food.carbs)}g F {Math.round(fav.food.fat)}g
                      </Text>
                    </View>
                    <Feather
                      name="chevron-right"
                      size={20}
                      color={theme.textSecondary}
                    />
                  </Pressable>
                ))}
              </>
            ) : null}

            {showMeals && favoriteMeals.length > 0 ? (
              <>
                {filter === "all" ? (
                  <Text
                    style={[
                      styles.sectionHeader,
                      { color: theme.textSecondary, marginTop: Spacing.lg },
                    ]}
                  >
                    Meals
                  </Text>
                ) : null}
                {favoriteMeals.map((fav) => (
                  <Pressable
                    key={fav.id}
                    style={[styles.row, { backgroundColor: theme.card }]}
                    onPress={() => handleMealPress(fav.meal.id)}
                  >
                    <View style={styles.rowInfo}>
                      <Text
                        style={[styles.rowName, { color: theme.textPrimary }]}
                        numberOfLines={1}
                      >
                        {fav.meal.name}
                      </Text>
                      <Text
                        style={[
                          styles.rowSubtext,
                          { color: theme.textSecondary },
                        ]}
                      >
                        {fav.itemCount} item{fav.itemCount !== 1 ? "s" : ""}
                      </Text>
                    </View>
                    <View style={styles.macroInfo}>
                      <Text style={[styles.calories, { color: theme.primary }]}>
                        {Math.round(fav.totalCalories)} cal
                      </Text>
                      <Text
                        style={[styles.macros, { color: theme.textSecondary }]}
                      >
                        P {Math.round(fav.totalProtein)}g C{" "}
                        {Math.round(fav.totalCarbs)}g F{" "}
                        {Math.round(fav.totalFat)}g
                      </Text>
                    </View>
                    <Feather
                      name="chevron-right"
                      size={20}
                      color={theme.textSecondary}
                    />
                  </Pressable>
                ))}
              </>
            ) : null}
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
  filterRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  filterChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  filterLabel: {
    ...Typography.caption,
    fontWeight: "500",
  },
  list: {
    gap: Spacing.sm,
  },
  sectionHeader: {
    ...Typography.caption,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: Spacing.xs,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.md,
  },
  rowInfo: {
    flex: 1,
    gap: 2,
  },
  rowName: {
    ...Typography.bodyMedium,
  },
  rowSubtext: {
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
  addButton: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
  },
  addButtonText: {
    ...Typography.button,
  },
});
