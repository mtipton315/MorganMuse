import React, { useState, useCallback } from "react";
import {
  StyleSheet,
  View,
  FlatList,
  Pressable,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useQuery } from "@tanstack/react-query";

import { AppText } from "@/components/AppText";
import { AppInput } from "@/components/AppInput";
import { AppCard } from "@/components/AppCard";
import { AppButton } from "@/components/AppButton";
import { Badge } from "@/components/Badge";
import { useTheme } from "@/hooks/useTheme";
import { FoodStorage, MealsStorage, MealItemsStorage, Meal, MealItem } from "@/lib/storage";
import { getApiUrl } from "@/lib/query-client";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList, "FoodSearch">;
type FoodSearchRouteProp = RouteProp<RootStackParamList, "FoodSearch">;

type MealType = "breakfast" | "lunch" | "dinner" | "snack";

interface FoodItem {
  id: string;
  name: string;
  brand?: string;
  servingLabel: string;
  gramsPerServing: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  source: "recent" | "core" | "community" | "usda" | "openfoodfacts";
  confidence: "label" | "community" | "api" | "common" | "manual";
}

const CORE_FOODS: FoodItem[] = [
  {
    id: "core_chicken_breast",
    name: "Chicken Breast (grilled)",
    servingLabel: "100 g",
    gramsPerServing: 100,
    calories: 165,
    protein: 31,
    carbs: 0,
    fat: 3.6,
    source: "core",
    confidence: "common",
  },
  {
    id: "core_brown_rice",
    name: "Brown Rice (cooked)",
    servingLabel: "1 cup (195g)",
    gramsPerServing: 195,
    calories: 216,
    protein: 5,
    carbs: 45,
    fat: 1.8,
    source: "core",
    confidence: "common",
  },
  {
    id: "core_egg",
    name: "Egg (large, whole)",
    servingLabel: "1 large (50g)",
    gramsPerServing: 50,
    calories: 72,
    protein: 6,
    carbs: 0.4,
    fat: 5,
    source: "core",
    confidence: "common",
  },
  {
    id: "core_banana",
    name: "Banana",
    servingLabel: "1 medium (118g)",
    gramsPerServing: 118,
    calories: 105,
    protein: 1.3,
    carbs: 27,
    fat: 0.4,
    source: "core",
    confidence: "common",
  },
  {
    id: "core_oatmeal",
    name: "Oatmeal (cooked)",
    servingLabel: "1 cup (234g)",
    gramsPerServing: 234,
    calories: 158,
    protein: 6,
    carbs: 27,
    fat: 3.2,
    source: "core",
    confidence: "common",
  },
  {
    id: "core_greek_yogurt",
    name: "Greek Yogurt (plain, nonfat)",
    servingLabel: "1 cup (245g)",
    gramsPerServing: 245,
    calories: 100,
    protein: 17,
    carbs: 6,
    fat: 0.7,
    source: "core",
    confidence: "common",
  },
  {
    id: "core_salmon",
    name: "Salmon (baked)",
    servingLabel: "3 oz (85g)",
    gramsPerServing: 85,
    calories: 175,
    protein: 19,
    carbs: 0,
    fat: 11,
    source: "core",
    confidence: "common",
  },
  {
    id: "core_broccoli",
    name: "Broccoli (steamed)",
    servingLabel: "1 cup (156g)",
    gramsPerServing: 156,
    calories: 55,
    protein: 3.7,
    carbs: 11,
    fat: 0.6,
    source: "core",
    confidence: "common",
  },
];

export default function FoodSearchScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<FoodSearchRouteProp>();

  const { mealType = "lunch", date, returnTo, prefillQuery, mealId, draftItemId } = route.params || {};
  const selectedDate = date || new Date().toISOString().split("T")[0];

  const [searchQuery, setSearchQuery] = useState(prefillQuery || "");
  const [recentFoods, setRecentFoods] = useState<FoodItem[]>([]);
  const [meals, setMeals] = useState<Array<Meal & { totalCalories: number; totalProtein: number; totalCarbs: number; totalFat: number; itemCount: number }>>([]);

  React.useEffect(() => {
    loadRecentFoods();
    loadMeals();
  }, []);

  const loadMeals = async () => {
    const allMeals = await MealsStorage.getAll();
    const mealsWithTotals = await Promise.all(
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
          totalCalories: Math.round(totals.calories / meal.defaultServings),
          totalProtein: Math.round(totals.protein / meal.defaultServings),
          totalCarbs: Math.round(totals.carbs / meal.defaultServings),
          totalFat: Math.round(totals.fat / meal.defaultServings),
          itemCount: items.length,
        };
      })
    );
    setMeals(mealsWithTotals);
  };

  const loadRecentFoods = async () => {
    const logs = await FoodStorage.getRecentFoods(10);
    const recent: FoodItem[] = logs.map((log) => ({
      id: `recent_${log.id}`,
      name: log.foodName,
      servingLabel: `${log.quantity} ${log.unit}`,
      gramsPerServing: 100,
      calories: log.calories,
      protein: log.protein,
      carbs: log.carbs,
      fat: log.fat,
      source: "recent" as const,
      confidence: "manual" as const,
    }));
    setRecentFoods(recent);
  };

  const { data: usdaResults = [], isLoading: isSearching, error: searchError, refetch } = useQuery({
    queryKey: ["/api/search/usda", searchQuery],
    queryFn: async () => {
      if (!searchQuery.trim() || searchQuery.length < 2) return [];
      const url = new URL("/api/search/usda", getApiUrl());
      url.searchParams.set("q", searchQuery.trim());
      const response = await fetch(url.toString());
      if (!response.ok) {
        throw new Error("Server returned an error");
      }
      const data = await response.json();
      return data.map((item: any) => ({
        ...item,
        source: "usda",
        confidence: "api",
      }));
    },
    enabled: searchQuery.length >= 2,
    staleTime: 60000,
    retry: 1,
  });

  const getDisplayedFoods = useCallback((): FoodItem[] => {
    if (searchQuery.length >= 2) {
      const filteredCore = CORE_FOODS.filter((food) =>
        food.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
      return [...filteredCore, ...usdaResults];
    }

    if (recentFoods.length > 0) {
      return [...recentFoods, ...CORE_FOODS];
    }

    return CORE_FOODS;
  }, [searchQuery, recentFoods, usdaResults]);

  const getFilteredMeals = useCallback(() => {
    if (searchQuery.length >= 2) {
      return meals.filter((meal) =>
        meal.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    return meals;
  }, [searchQuery, meals]);

  const handleSelectFood = (food: FoodItem) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    if ((returnTo === "DraftParser" || returnTo === "VoiceDraft") && draftItemId) {
      const { setPendingFoodSelection } = require("@/screens/DraftParserScreen");
      setPendingFoodSelection(food, draftItemId);
      navigation.goBack();
      return;
    } else if (returnTo === "EditMeal" && mealId) {
      navigation.navigate("EditMeal", {
        mealId,
        selectedFood: food,
      });
    } else {
      navigation.replace("LogFood", {
        food: {
          name: food.name,
          servingLabel: food.servingLabel,
          gramsPerServing: food.gramsPerServing,
          calories: food.calories,
          protein: food.protein,
          carbs: food.carbs,
          fat: food.fat,
          confidence: food.confidence,
        },
        mealType,
        date: selectedDate,
      });
    }
  };

  const handleSelectMeal = (meal: typeof meals[0]) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    navigation.replace("MealDetail", { mealId: meal.id });
  };

  const renderFoodItem = ({ item }: { item: FoodItem }) => (
    <Pressable
      onPress={() => handleSelectFood(item)}
      style={({ pressed }) => [
        styles.foodItem,
        { backgroundColor: pressed ? theme.divider : theme.card },
      ]}
    >
      <View style={styles.foodInfo}>
        <View style={styles.foodHeader}>
          <AppText type="bodyMedium" style={styles.foodName} numberOfLines={1}>
            {item.name}
          </AppText>
          {item.brand ? (
            <AppText type="caption" color="secondary" numberOfLines={1}>
              {item.brand}
            </AppText>
          ) : null}
        </View>
        <View style={styles.foodMeta}>
          <AppText type="caption" color="secondary">
            {item.servingLabel}
          </AppText>
          <Badge
            variant={item.confidence}
            style={styles.badge}
          />
        </View>
      </View>
      <View style={styles.foodMacros}>
        <AppText type="bodyMedium">{item.calories}</AppText>
        <AppText type="caption" color="secondary">
          cal
        </AppText>
      </View>
      <Feather name="chevron-right" size={20} color={theme.textSecondary} />
    </Pressable>
  );

  const renderSectionHeader = (title: string) => (
    <View style={styles.sectionHeader}>
      <AppText type="caption" color="secondary" style={styles.sectionTitle}>
        {title.toUpperCase()}
      </AppText>
    </View>
  );

  const foods = getDisplayedFoods();
  const filteredMeals = getFilteredMeals();
  const showRecentsHeader =
    !searchQuery && recentFoods.length > 0 && foods.length > 0;
  const showCoreHeader = !searchQuery && recentFoods.length > 0;

  const renderMealsSection = () => {
    if (filteredMeals.length === 0) return null;
    return (
      <View style={styles.mealsSection}>
        {renderSectionHeader("Meals")}
        {filteredMeals.map((meal) => (
          <Pressable
            key={meal.id}
            onPress={() => handleSelectMeal(meal)}
            style={({ pressed }) => [
              styles.foodItem,
              { backgroundColor: pressed ? theme.divider : theme.card },
            ]}
          >
            <View style={styles.foodInfo}>
              <View style={styles.foodHeader}>
                <AppText type="bodyMedium" style={styles.foodName} numberOfLines={1}>
                  {meal.name}
                </AppText>
                <View style={[styles.mealBadge, { backgroundColor: theme.primary + "20" }]}>
                  <AppText type="caption" style={{ color: theme.primary, fontSize: 10 }}>
                    Meal
                  </AppText>
                </View>
              </View>
              <View style={styles.foodMeta}>
                <AppText type="caption" color="secondary">
                  {meal.itemCount} item{meal.itemCount !== 1 ? "s" : ""} · P: {meal.totalProtein}g · C: {meal.totalCarbs}g · F: {meal.totalFat}g
                </AppText>
              </View>
            </View>
            <View style={styles.foodMacros}>
              <AppText type="bodyMedium">{meal.totalCalories}</AppText>
              <AppText type="caption" color="secondary">
                cal
              </AppText>
            </View>
            <Feather name="chevron-right" size={20} color={theme.textSecondary} />
          </Pressable>
        ))}
        <View style={[styles.separator, { backgroundColor: theme.divider, marginVertical: Spacing.md }]} />
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View
        style={[
          styles.searchContainer,
          {
            paddingTop: headerHeight + Spacing.md,
            backgroundColor: theme.background,
          },
        ]}
      >
        <View style={styles.searchInputWrapper}>
          <Feather
            name="search"
            size={20}
            color={theme.textSecondary}
            style={styles.searchIcon}
          />
          <AppInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search foods..."
            containerStyle={styles.searchInputContainer}
            style={styles.searchInput}
            autoFocus
          />
          {searchQuery.length > 0 ? (
            <Pressable
              onPress={() => setSearchQuery("")}
              style={styles.clearButton}
            >
              <Feather name="x" size={18} color={theme.textSecondary} />
            </Pressable>
          ) : null}
        </View>
        <AppText type="caption" color="secondary" style={styles.mealLabel}>
          Adding to: {mealType.charAt(0).toUpperCase() + mealType.slice(1)}
        </AppText>
      </View>

      {isSearching ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <AppText
            type="body"
            color="secondary"
            style={styles.loadingText}
          >
            Searching...
          </AppText>
        </View>
      ) : searchError && searchQuery.length >= 2 ? (
        <View style={styles.errorContainer}>
          <Feather name="wifi-off" size={48} color={theme.textSecondary} />
          <AppText
            type="body"
            color="secondary"
            style={styles.errorText}
          >
            Unable to connect. Check your connection and try again.
          </AppText>
          <AppButton
            onPress={() => refetch()}
            style={styles.retryButton}
          >
            Retry
          </AppButton>
        </View>
      ) : (
        <FlatList
          data={foods}
          keyExtractor={(item) => item.id}
          renderItem={renderFoodItem}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: insets.bottom + Spacing.xl },
          ]}
          ListHeaderComponent={
            <>
              {renderMealsSection()}
              {showRecentsHeader ? renderSectionHeader("Recent") : renderSectionHeader("Foods")}
            </>
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Feather name="search" size={48} color={theme.textSecondary} />
              <AppText
                type="body"
                color="secondary"
                style={styles.emptyText}
              >
                {searchQuery.length >= 2
                  ? "No foods found. Try a different search."
                  : "Start typing to search for foods"}
              </AppText>
            </View>
          }
          ItemSeparatorComponent={() => (
            <View style={[styles.separator, { backgroundColor: theme.divider }]} />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    paddingHorizontal: Spacing.screenPadding,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.05)",
  },
  searchInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
  },
  searchIcon: {
    position: "absolute",
    left: 12,
    zIndex: 1,
  },
  searchInputContainer: {
    flex: 1,
    marginBottom: 0,
  },
  searchInput: {
    paddingLeft: 40,
    paddingRight: 40,
  },
  clearButton: {
    position: "absolute",
    right: 12,
    padding: 4,
  },
  mealLabel: {
    marginTop: Spacing.sm,
  },
  listContent: {
    paddingHorizontal: Spacing.screenPadding,
  },
  sectionHeader: {
    paddingVertical: Spacing.md,
    marginTop: Spacing.sm,
  },
  sectionTitle: {
    fontWeight: "600",
    letterSpacing: 0.5,
  },
  foodItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    marginVertical: 2,
  },
  foodInfo: {
    flex: 1,
    marginRight: Spacing.md,
  },
  foodHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 2,
  },
  foodName: {
    flex: 1,
  },
  foodMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  badge: {
    marginLeft: Spacing.xs,
  },
  foodMacros: {
    alignItems: "flex-end",
    marginRight: Spacing.sm,
  },
  separator: {
    height: 1,
    marginLeft: Spacing.md,
  },
  mealsSection: {
    marginBottom: Spacing.sm,
  },
  mealBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
    marginLeft: Spacing.sm,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: 100,
  },
  loadingText: {
    marginTop: Spacing.md,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 100,
    paddingHorizontal: Spacing.xl,
  },
  emptyText: {
    marginTop: Spacing.lg,
    textAlign: "center",
  },
  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: 100,
    paddingHorizontal: Spacing.xl,
  },
  errorText: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.lg,
    textAlign: "center",
  },
  retryButton: {
    paddingHorizontal: Spacing["2xl"],
  },
});
