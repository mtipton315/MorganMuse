import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useFocusEffect, useNavigation, useRoute } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Typography } from "@/constants/theme";
import {
  MealsStorage,
  MealItemsStorage,
  FavoritesStorage,
  FoodStorage,
  RecentsStorage,
  Meal,
  MealItem,
} from "@/lib/storage";
import { useDiary, getDefaultMealType } from "@/contexts/DiaryContext";

export default function MealDetailScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { selectedDate } = useDiary();
  const selectedMealType = getDefaultMealType();

  const mealId = route.params?.mealId as string;

  const [meal, setMeal] = useState<Meal | null>(null);
  const [items, setItems] = useState<MealItem[]>([]);
  const [servings, setServings] = useState(1);
  const [isFavorite, setIsFavorite] = useState(false);

  const loadMeal = useCallback(async () => {
    const m = await MealsStorage.getById(mealId);
    if (m) {
      setMeal(m);
      setServings(m.defaultServings);
      const mealItems = await MealItemsStorage.getByMealId(mealId);
      setItems(mealItems);
      const fav = await FavoritesStorage.isFavorite("meal", mealId);
      setIsFavorite(fav);
    }
  }, [mealId]);

  useFocusEffect(
    useCallback(() => {
      loadMeal();
    }, [loadMeal])
  );

  useEffect(() => {
    if (meal) {
      navigation.setOptions({ title: meal.name });
    }
  }, [meal, navigation]);

  const totals = items.reduce(
    (acc, item) => ({
      calories: acc.calories + item.caloriesSnapshot * item.quantity * servings,
      protein: acc.protein + item.proteinSnapshot * item.quantity * servings,
      carbs: acc.carbs + item.carbsSnapshot * item.quantity * servings,
      fat: acc.fat + item.fatSnapshot * item.quantity * servings,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const handleLogMeal = async () => {
    if (!meal || items.length === 0) return;

    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    const now = new Date();
    const timeStr = now.toTimeString().slice(0, 5);

    for (const item of items) {
      await FoodStorage.addFoodLog({
        foodId: item.foodId,
        foodName: item.foodNameSnapshot,
        foodSource: item.foodSource,
        quantity: item.quantity * servings,
        unit: "serving",
        mealType: selectedMealType,
        calories: item.caloriesSnapshot * item.quantity * servings,
        protein: item.proteinSnapshot * item.quantity * servings,
        carbs: item.carbsSnapshot * item.quantity * servings,
        fat: item.fatSnapshot * item.quantity * servings,
        date: selectedDate.toISOString().split("T")[0],
        time: timeStr,
      });
    }

    await RecentsStorage.addOrUpdate("meal", mealId);

    Alert.alert("Logged!", `${meal.name} has been logged to your diary.`);
    navigation.goBack();
  };

  const handleEditMeal = () => {
    navigation.navigate("EditMeal", { mealId });
  };

  const handleToggleFavorite = async () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    const newState = await FavoritesStorage.toggle("meal", mealId);
    setIsFavorite(newState);
  };

  const handleDeleteMeal = () => {
    Alert.alert(
      "Delete Meal",
      `Are you sure you want to delete "${meal?.name}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await MealsStorage.delete(mealId);
            await FavoritesStorage.remove("meal", mealId);
            navigation.goBack();
          },
        },
      ]
    );
  };

  const adjustServings = (delta: number) => {
    const newServings = Math.max(0.5, servings + delta);
    setServings(Math.round(newServings * 2) / 2);
  };

  if (!meal) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.loading}>
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Loading...
          </Text>
        </View>
      </View>
    );
  }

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
      >
        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <View style={styles.header}>
            <View style={styles.titleSection}>
              <Text style={[styles.mealName, { color: theme.textPrimary }]}>
                {meal.name}
              </Text>
              {meal.notes ? (
                <Text style={[styles.notes, { color: theme.textSecondary }]}>
                  {meal.notes}
                </Text>
              ) : null}
            </View>
            <Pressable
              style={[
                styles.favoriteButton,
                { backgroundColor: isFavorite ? theme.primary + "20" : theme.backgroundSecondary },
              ]}
              onPress={handleToggleFavorite}
            >
              <Feather
                name="heart"
                size={20}
                color={isFavorite ? theme.primary : theme.textSecondary}
              />
            </Pressable>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.divider }]} />

          <View style={styles.servingsRow}>
            <Text style={[styles.servingsLabel, { color: theme.textSecondary }]}>
              Servings
            </Text>
            <View style={styles.servingsControl}>
              <Pressable
                style={[styles.servingButton, { backgroundColor: theme.backgroundSecondary }]}
                onPress={() => adjustServings(-0.5)}
              >
                <Feather name="minus" size={18} color={theme.textPrimary} />
              </Pressable>
              <Text style={[styles.servingsValue, { color: theme.textPrimary }]}>
                {servings}
              </Text>
              <Pressable
                style={[styles.servingButton, { backgroundColor: theme.backgroundSecondary }]}
                onPress={() => adjustServings(0.5)}
              >
                <Feather name="plus" size={18} color={theme.textPrimary} />
              </Pressable>
            </View>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
            Total Nutrition
          </Text>

          <View style={styles.totalsGrid}>
            <View style={styles.totalItem}>
              <Text style={[styles.totalValue, { color: theme.primary }]}>
                {Math.round(totals.calories)}
              </Text>
              <Text style={[styles.totalLabel, { color: theme.textSecondary }]}>
                Calories
              </Text>
            </View>
            <View style={styles.totalItem}>
              <Text style={[styles.totalValue, { color: theme.textPrimary }]}>
                {Math.round(totals.protein)}g
              </Text>
              <Text style={[styles.totalLabel, { color: theme.textSecondary }]}>
                Protein
              </Text>
            </View>
            <View style={styles.totalItem}>
              <Text style={[styles.totalValue, { color: theme.textPrimary }]}>
                {Math.round(totals.carbs)}g
              </Text>
              <Text style={[styles.totalLabel, { color: theme.textSecondary }]}>
                Carbs
              </Text>
            </View>
            <View style={styles.totalItem}>
              <Text style={[styles.totalValue, { color: theme.textPrimary }]}>
                {Math.round(totals.fat)}g
              </Text>
              <Text style={[styles.totalLabel, { color: theme.textSecondary }]}>
                Fat
              </Text>
            </View>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
            Items ({items.length})
          </Text>

          {items.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <View style={styles.itemInfo}>
                <Text
                  style={[styles.itemName, { color: theme.textPrimary }]}
                  numberOfLines={1}
                >
                  {item.foodNameSnapshot}
                </Text>
                <Text style={[styles.itemQty, { color: theme.textSecondary }]}>
                  {item.quantity} {item.unitLabel}
                </Text>
              </View>
              <Text style={[styles.itemCal, { color: theme.textSecondary }]}>
                {Math.round(item.caloriesSnapshot * item.quantity * servings)} cal
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.actions}>
          <Pressable
            style={[styles.primaryButton, { backgroundColor: theme.primary }]}
            onPress={handleLogMeal}
          >
            <Feather name="plus" size={20} color={theme.buttonText} />
            <Text style={[styles.primaryButtonText, { color: theme.buttonText }]}>
              Log Meal
            </Text>
          </Pressable>

          <Pressable
            style={[styles.secondaryButton, { borderColor: theme.primary }]}
            onPress={handleEditMeal}
          >
            <Feather name="edit-2" size={18} color={theme.primary} />
            <Text style={[styles.secondaryButtonText, { color: theme.primary }]}>
              Edit Meal
            </Text>
          </Pressable>

          <Pressable
            style={[styles.deleteButton, { borderColor: "#E53E3E" }]}
            onPress={handleDeleteMeal}
          >
            <Feather name="trash-2" size={18} color="#E53E3E" />
            <Text style={[styles.deleteButtonText, { color: "#E53E3E" }]}>
              Delete Meal
            </Text>
          </Pressable>
        </View>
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
    gap: Spacing.lg,
  },
  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    ...Typography.body,
  },
  card: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  titleSection: {
    flex: 1,
    gap: Spacing.xs,
    marginRight: Spacing.md,
  },
  mealName: {
    ...Typography.h3,
  },
  notes: {
    ...Typography.body,
  },
  favoriteButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  divider: {
    height: 1,
    marginVertical: Spacing.md,
  },
  servingsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  servingsLabel: {
    ...Typography.body,
  },
  servingsControl: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  servingButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  servingsValue: {
    ...Typography.h4,
    minWidth: 40,
    textAlign: "center",
  },
  sectionTitle: {
    ...Typography.sectionTitle,
    marginBottom: Spacing.md,
  },
  totalsGrid: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  totalItem: {
    alignItems: "center",
    gap: Spacing.xs,
  },
  totalValue: {
    ...Typography.h4,
  },
  totalLabel: {
    ...Typography.caption,
  },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  itemInfo: {
    flex: 1,
    gap: 2,
  },
  itemName: {
    ...Typography.body,
  },
  itemQty: {
    ...Typography.caption,
  },
  itemCal: {
    ...Typography.bodyMedium,
  },
  actions: {
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  primaryButton: {
    flexDirection: "row",
    height: 48,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
    gap: Spacing.sm,
  },
  primaryButtonText: {
    ...Typography.button,
  },
  secondaryButton: {
    flexDirection: "row",
    height: 48,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
    gap: Spacing.sm,
    borderWidth: 1,
  },
  secondaryButtonText: {
    ...Typography.button,
  },
  deleteButton: {
    flexDirection: "row",
    height: 48,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
    gap: Spacing.sm,
    borderWidth: 1,
  },
  deleteButtonText: {
    ...Typography.button,
  },
});
