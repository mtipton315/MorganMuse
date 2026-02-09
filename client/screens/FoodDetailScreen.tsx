import React, { useState, useEffect } from "react";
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
import { useNavigation, useRoute } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Typography } from "@/constants/theme";
import {
  FoodItem,
  FavoritesStorage,
  MyFoodsStorage,
  RecentsStorage,
} from "@/lib/storage";
import { useDate, getDefaultMealType } from "@/contexts/DateContext";

export default function FoodDetailScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { selectedDateStr } = useDate();

  const food = route.params?.food as FoodItem | undefined;
  const [isFavorite, setIsFavorite] = useState(false);

  useEffect(() => {
    if (!food?.id) return;
    const checkFavorite = async () => {
      const fav = await FavoritesStorage.isFavorite("food", food.id);
      setIsFavorite(fav);
    };
    checkFavorite();
  }, [food?.id]);

  if (!food) {
    navigation.goBack();
    return null;
  }

  const handleLogFood = async () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    await RecentsStorage.addOrUpdate("food", food.id, food);
    navigation.navigate("LogFood", {
      food: {
        name: food.name,
        servingLabel: food.servingLabel,
        gramsPerServing: food.gramsPerServing,
        calories: food.calories,
        protein: food.protein,
        carbs: food.carbs,
        fat: food.fat,
        confidence: (food.confidence as any) || "common",
      },
    });
  };

  const handleEditFood = () => {
    navigation.navigate("CreateCustomFood", { food });
  };

  const handleToggleFavorite = async () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    const newState = await FavoritesStorage.toggle("food", food.id);
    setIsFavorite(newState);
  };

  const handleDeleteFood = () => {
    Alert.alert(
      "Delete Food",
      `Are you sure you want to delete "${food.name}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await MyFoodsStorage.delete(food.id);
            await FavoritesStorage.remove("food", food.id);
            navigation.goBack();
          },
        },
      ]
    );
  };

  const isCustomFood = food.source === "custom";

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
              <Text style={[styles.foodName, { color: theme.textPrimary }]}>
                {food.name}
              </Text>
              {food.brand ? (
                <Text style={[styles.brand, { color: theme.textSecondary }]}>
                  {food.brand}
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

          <View style={styles.servingRow}>
            <Text style={[styles.servingLabel, { color: theme.textSecondary }]}>
              Serving Size
            </Text>
            <Text style={[styles.servingValue, { color: theme.textPrimary }]}>
              {food.servingLabel}
              {food.gramsPerServing ? ` (${food.gramsPerServing}g)` : ""}
            </Text>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
            Nutrition Facts
          </Text>

          <View style={styles.caloriesRow}>
            <Text style={[styles.caloriesLabel, { color: theme.textPrimary }]}>
              Calories
            </Text>
            <Text style={[styles.caloriesValue, { color: theme.primary }]}>
              {Math.round(food.calories)}
            </Text>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.divider }]} />

          <View style={styles.macrosGrid}>
            <View style={styles.macroItem}>
              <Text style={[styles.macroValue, { color: theme.textPrimary }]}>
                {Math.round(food.protein)}g
              </Text>
              <Text style={[styles.macroLabel, { color: theme.textSecondary }]}>
                Protein
              </Text>
            </View>
            <View style={styles.macroItem}>
              <Text style={[styles.macroValue, { color: theme.textPrimary }]}>
                {Math.round(food.carbs)}g
              </Text>
              <Text style={[styles.macroLabel, { color: theme.textSecondary }]}>
                Carbs
              </Text>
            </View>
            <View style={styles.macroItem}>
              <Text style={[styles.macroValue, { color: theme.textPrimary }]}>
                {Math.round(food.fat)}g
              </Text>
              <Text style={[styles.macroLabel, { color: theme.textSecondary }]}>
                Fat
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.sourceInfo}>
          <Text style={[styles.sourceLabel, { color: theme.textSecondary }]}>
            Source: {food.source.toUpperCase()}
          </Text>
        </View>

        <View style={styles.actions}>
          <Pressable
            style={[styles.primaryButton, { backgroundColor: theme.primary }]}
            onPress={handleLogFood}
          >
            <Feather name="plus" size={20} color={theme.buttonText} />
            <Text style={[styles.primaryButtonText, { color: theme.buttonText }]}>
              Log This Food
            </Text>
          </Pressable>

          {isCustomFood ? (
            <>
              <Pressable
                style={[styles.secondaryButton, { borderColor: theme.primary }]}
                onPress={handleEditFood}
              >
                <Feather name="edit-2" size={18} color={theme.primary} />
                <Text style={[styles.secondaryButtonText, { color: theme.primary }]}>
                  Edit Food
                </Text>
              </Pressable>

              <Pressable
                style={[styles.deleteButton, { borderColor: "#E53E3E" }]}
                onPress={handleDeleteFood}
              >
                <Feather name="trash-2" size={18} color="#E53E3E" />
                <Text style={[styles.deleteButtonText, { color: "#E53E3E" }]}>
                  Delete Food
                </Text>
              </Pressable>
            </>
          ) : null}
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
  foodName: {
    ...Typography.h3,
  },
  brand: {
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
  servingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  servingLabel: {
    ...Typography.body,
  },
  servingValue: {
    ...Typography.bodyMedium,
  },
  sectionTitle: {
    ...Typography.sectionTitle,
    marginBottom: Spacing.md,
  },
  caloriesRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  caloriesLabel: {
    ...Typography.bodyMedium,
  },
  caloriesValue: {
    ...Typography.h2,
  },
  macrosGrid: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingTop: Spacing.md,
  },
  macroItem: {
    alignItems: "center",
    gap: Spacing.xs,
  },
  macroValue: {
    ...Typography.h4,
  },
  macroLabel: {
    ...Typography.caption,
  },
  sourceInfo: {
    alignItems: "center",
  },
  sourceLabel: {
    ...Typography.caption,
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
