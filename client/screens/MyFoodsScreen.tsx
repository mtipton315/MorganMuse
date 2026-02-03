import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Typography } from "@/constants/theme";
import { MyFoodsStorage, FoodItem, FoodSource } from "@/lib/storage";
import { commonFoods } from "@/data/commonFoods";

const SOURCE_FILTERS: { label: string; value: FoodSource | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Custom", value: "custom" },
  { label: "Core", value: "core" },
  { label: "USDA", value: "usda" },
];

export default function MyFoodsScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<any>();

  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState<FoodSource | "all">("all");
  const [refreshing, setRefreshing] = useState(false);

  const loadFoods = useCallback(async () => {
    const customFoods = await MyFoodsStorage.getAll();
    const coreFoods: FoodItem[] = commonFoods.map((f, index) => ({
      id: `core_${index}`,
      name: f.name,
      brand: undefined,
      servingLabel: f.defaultServingLabel,
      gramsPerServing: f.gramsPerServing,
      calories: f.calories,
      protein: f.protein,
      carbs: f.carbs,
      fat: f.fat,
      source: "core" as FoodSource,
      createdAt: new Date().toISOString(),
    }));
    setFoods([...customFoods, ...coreFoods]);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadFoods();
    }, [loadFoods])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadFoods();
    setRefreshing(false);
  };

  const filteredFoods = foods.filter((f) => {
    const matchesQuery =
      !searchQuery ||
      f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (f.brand && f.brand.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesSource = sourceFilter === "all" || f.source === sourceFilter;
    return matchesQuery && matchesSource;
  });

  const handleAddFood = () => {
    navigation.navigate("CreateCustomFood");
  };

  const handleFoodPress = (food: FoodItem) => {
    navigation.navigate("FoodDetail", { food });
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
        <View style={styles.searchContainer}>
          <View
            style={[
              styles.searchBar,
              { backgroundColor: theme.card, borderColor: theme.divider },
            ]}
          >
            <Feather name="search" size={20} color={theme.textSecondary} />
            <TextInput
              style={[styles.searchInput, { color: theme.textPrimary }]}
              placeholder="Search foods..."
              placeholderTextColor={theme.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 ? (
              <Pressable onPress={() => setSearchQuery("")}>
                <Feather name="x" size={20} color={theme.textSecondary} />
              </Pressable>
            ) : null}
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterRow}
          contentContainerStyle={styles.filterContent}
        >
          {SOURCE_FILTERS.map((filter) => (
            <Pressable
              key={filter.value}
              style={[
                styles.filterChip,
                {
                  backgroundColor:
                    sourceFilter === filter.value
                      ? theme.primary
                      : theme.card,
                  borderColor:
                    sourceFilter === filter.value
                      ? theme.primary
                      : theme.divider,
                },
              ]}
              onPress={() => setSourceFilter(filter.value)}
            >
              <Text
                style={[
                  styles.filterLabel,
                  {
                    color:
                      sourceFilter === filter.value
                        ? theme.buttonText
                        : theme.textPrimary,
                  },
                ]}
              >
                {filter.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {filteredFoods.length === 0 ? (
          <View style={styles.emptyState}>
            <Feather name="inbox" size={48} color={theme.textSecondary} />
            <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
              No saved foods yet
            </Text>
            <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
              Save foods you use often so logging is fast.
            </Text>
            <Pressable
              style={[styles.ctaButton, { backgroundColor: theme.primary }]}
              onPress={handleAddFood}
            >
              <Text style={[styles.ctaText, { color: theme.buttonText }]}>
                Add a Custom Food
              </Text>
            </Pressable>
            <Pressable
              style={[styles.secondaryCta, { borderColor: theme.primary }]}
              onPress={() => navigation.navigate("FoodSearch")}
            >
              <Text style={[styles.secondaryCtaText, { color: theme.primary }]}>
                Search foods to save
              </Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.list}>
            {filteredFoods.map((food) => (
              <Pressable
                key={food.id}
                style={[styles.foodRow, { backgroundColor: theme.card }]}
                onPress={() => handleFoodPress(food)}
              >
                <View style={styles.foodInfo}>
                  <Text
                    style={[styles.foodName, { color: theme.textPrimary }]}
                    numberOfLines={1}
                  >
                    {food.name}
                  </Text>
                  {food.brand ? (
                    <Text
                      style={[styles.foodBrand, { color: theme.textSecondary }]}
                      numberOfLines={1}
                    >
                      {food.brand}
                    </Text>
                  ) : null}
                </View>
                <View style={styles.macroInfo}>
                  <Text style={[styles.calories, { color: theme.primary }]}>
                    {Math.round(food.calories)} cal
                  </Text>
                  <Text style={[styles.macros, { color: theme.textSecondary }]}>
                    P {Math.round(food.protein)}g C {Math.round(food.carbs)}g F{" "}
                    {Math.round(food.fat)}g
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
  searchContainer: {
    marginBottom: Spacing.md,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    height: 48,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...Typography.body,
  },
  filterRow: {
    marginBottom: Spacing.lg,
  },
  filterContent: {
    gap: Spacing.sm,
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
  foodRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.md,
  },
  foodInfo: {
    flex: 1,
    gap: 2,
  },
  foodName: {
    ...Typography.bodyMedium,
  },
  foodBrand: {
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
});
