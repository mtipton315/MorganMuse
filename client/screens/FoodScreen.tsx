import React, { useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  View,
  FlatList,
  Pressable,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";

import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppInput } from "@/components/AppInput";
import { SegmentedControl } from "@/components/SegmentedControl";
import { Badge } from "@/components/Badge";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { MyFoodsStorage, MealsStorage, FavoritesStorage, FoodItem, Meal } from "@/lib/storage";
import { commonFoods, CommonFood } from "@/data/commonFoods";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type TabValue = "myFoods" | "meals" | "favorites" | "common" | "community";

const tabs: { label: string; value: TabValue }[] = [
  { label: "My Foods", value: "myFoods" },
  { label: "Meals", value: "meals" },
  { label: "Common", value: "common" },
];

export default function FoodScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const navigation = useNavigation<NavigationProp>();

  const [activeTab, setActiveTab] = useState<TabValue>("myFoods");
  const [searchQuery, setSearchQuery] = useState("");
  const [myFoods, setMyFoods] = useState<FoodItem[]>([]);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);

  const loadData = async () => {
    try {
      const [foods, savedMeals, favs] = await Promise.all([
        MyFoodsStorage.getAll(),
        MealsStorage.getAll(),
        FavoritesStorage.getAll(),
      ]);
      setMyFoods(foods);
      setMeals(savedMeals);
      setFavorites(favs);
    } catch (error) {
      console.error("Error loading food data:", error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const getFilteredFoods = (): (FoodItem | CommonFood)[] => {
    const query = searchQuery.toLowerCase().trim();
    
    if (activeTab === "myFoods") {
      return query
        ? myFoods.filter((f) => f.name.toLowerCase().includes(query))
        : myFoods;
    }
    
    if (activeTab === "common") {
      return query
        ? commonFoods.filter((f) => f.name.toLowerCase().includes(query))
        : commonFoods.slice(0, 50);
    }
    
    return [];
  };

  const getFilteredMeals = (): Meal[] => {
    const query = searchQuery.toLowerCase().trim();
    return query
      ? meals.filter((m) => m.name.toLowerCase().includes(query))
      : meals;
  };

  const handleFoodPress = (food: FoodItem | CommonFood) => {
    const isMyFood = "id" in food;
    navigation.navigate("LogFood", {
      food: {
        name: food.name,
        servingLabel: isMyFood ? food.servingLabel : food.defaultServingLabel,
        gramsPerServing: food.gramsPerServing,
        calories: food.calories,
        protein: food.protein,
        carbs: food.carbs,
        fat: food.fat,
        confidence: isMyFood ? food.confidence : "common",
      },
    });
  };

  const handleMealPress = (meal: Meal) => {
    navigation.navigate("MealDetail", { mealId: meal.id });
  };

  const renderFoodItem = ({ item }: { item: FoodItem | CommonFood }) => {
    const isMyFood = "id" in item;
    
    return (
      <Pressable
        onPress={() => handleFoodPress(item)}
        style={({ pressed }) => [
          styles.foodItem,
          {
            backgroundColor: pressed ? theme.divider + "50" : "transparent",
            borderBottomColor: theme.divider,
          },
        ]}
      >
        <View style={styles.foodItemContent}>
          <AppText type="bodyMedium">{item.name}</AppText>
          <View style={styles.foodItemMeta}>
            <AppText type="caption" color="secondary">
              {isMyFood ? item.servingLabel : item.defaultServingLabel}
            </AppText>
            {isMyFood ? (
              <Badge variant={item.confidence} style={styles.badge} />
            ) : null}
          </View>
        </View>
        <AppText type="body">{item.calories} cal</AppText>
      </Pressable>
    );
  };

  const renderMealItem = ({ item }: { item: Meal }) => (
    <Pressable
      onPress={() => handleMealPress(item)}
      style={({ pressed }) => [
        styles.foodItem,
        {
          backgroundColor: pressed ? theme.divider + "50" : "transparent",
          borderBottomColor: theme.divider,
        },
      ]}
    >
      <View style={styles.foodItemContent}>
        <AppText type="bodyMedium">{item.name}</AppText>
        <AppText type="caption" color="secondary">
          {item.foods.length} items
        </AppText>
      </View>
      <AppText type="body">{item.totalCalories} cal</AppText>
    </Pressable>
  );

  const renderContent = () => {
    if (activeTab === "meals") {
      const filteredMeals = getFilteredMeals();
      if (filteredMeals.length === 0) {
        return (
          <EmptyState
            icon="layers"
            title="No saved meals"
            message="Create meals to quickly log multiple foods at once"
            actionLabel="Create Meal"
            onAction={() => navigation.navigate("CreateMeal")}
          />
        );
      }
      return (
        <FlatList
          data={filteredMeals}
          keyExtractor={(item) => item.id}
          renderItem={renderMealItem}
          contentContainerStyle={styles.listContent}
        />
      );
    }

    const filteredFoods = getFilteredFoods();
    if (filteredFoods.length === 0) {
      return (
        <EmptyState
          icon="search"
          title={activeTab === "myFoods" ? "No saved foods" : "No results"}
          message={
            activeTab === "myFoods"
              ? "Add foods from nutrition labels or create them manually"
              : "Try a different search term"
          }
          actionLabel={activeTab === "myFoods" ? "Add Food" : undefined}
          onAction={
            activeTab === "myFoods"
              ? () => navigation.navigate("ScanLabel")
              : undefined
          }
        />
      );
    }

    return (
      <FlatList
        data={filteredFoods}
        keyExtractor={(item, index) =>
          "id" in item ? item.id : `common-${index}`
        }
        renderItem={renderFoodItem}
        contentContainerStyle={styles.listContent}
      />
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: headerHeight + Spacing.md,
            backgroundColor: theme.background,
          },
        ]}
      >
        <View style={styles.searchRow}>
          <View
            style={[
              styles.searchContainer,
              {
                backgroundColor: theme.card,
                borderColor: theme.divider,
              },
            ]}
          >
            <Feather
              name="search"
              size={20}
              color={theme.textSecondary}
              style={styles.searchIcon}
            />
            <AppInput
              placeholder="Search foods..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              containerStyle={styles.searchInputContainer}
              style={styles.searchInput}
            />
            {searchQuery.length > 0 ? (
              <Pressable onPress={() => setSearchQuery("")}>
                <Feather name="x" size={20} color={theme.textSecondary} />
              </Pressable>
            ) : null}
          </View>
          <Pressable
            onPress={() => navigation.navigate("ScanLabel")}
            style={[
              styles.scanButton,
              { backgroundColor: theme.primary },
            ]}
            testID="scan-label-button"
          >
            <Feather name="camera" size={22} color={theme.buttonText} />
          </Pressable>
        </View>

        <View style={styles.tabsContainer}>
          {tabs.map((tab) => (
            <Pressable
              key={tab.value}
              onPress={() => setActiveTab(tab.value)}
              style={[
                styles.tab,
                {
                  backgroundColor:
                    activeTab === tab.value ? theme.primary : "transparent",
                  borderColor:
                    activeTab === tab.value ? theme.primary : theme.divider,
                },
              ]}
            >
              <AppText
                type="caption"
                style={{
                  color:
                    activeTab === tab.value
                      ? theme.buttonText
                      : theme.textSecondary,
                  fontWeight: activeTab === tab.value ? "600" : "400",
                }}
              >
                {tab.label}
              </AppText>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={[styles.content, { paddingBottom: tabBarHeight }]}>
        {renderContent()}
      </View>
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
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  searchContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    height: 48,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
  },
  scanButton: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  searchIcon: {
    marginRight: Spacing.sm,
  },
  searchInputContainer: {
    flex: 1,
  },
  searchInput: {
    borderWidth: 0,
    height: 46,
    paddingHorizontal: 0,
  },
  tabsContainer: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  tab: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  content: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.screenPadding,
  },
  foodItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  foodItemContent: {
    flex: 1,
    marginRight: Spacing.md,
  },
  foodItemMeta: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  badge: {
    marginLeft: Spacing.sm,
  },
});
