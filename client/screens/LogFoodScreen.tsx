import React, { useState, useEffect } from "react";
import { StyleSheet, View, ScrollView, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute, RouteProp, CommonActions } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";

import { AppText } from "@/components/AppText";
import { AppButton } from "@/components/AppButton";
import { AppCard } from "@/components/AppCard";
import { AppInput } from "@/components/AppInput";
import { SegmentedControl } from "@/components/SegmentedControl";
import { Badge } from "@/components/Badge";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { FoodStorage } from "@/lib/storage";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList, "LogFood">;
type LogFoodRouteProp = RouteProp<RootStackParamList, "LogFood">;

type MealType = "breakfast" | "lunch" | "dinner" | "snack";
type Unit = "serving" | "grams" | "ounces";

const QUICK_QUANTITIES = [0.5, 1, 1.5, 2];

export default function LogFoodScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<LogFoodRouteProp>();
  
  const food = route.params?.food;
  const passedMealType = route.params?.mealType;
  const passedDate = route.params?.date;
  const editLogId = route.params?.editLogId;
  const editQuantity = route.params?.editQuantity;
  const editUnit = route.params?.editUnit;
  const isEditing = !!editLogId;

  const [quantity, setQuantity] = useState(editQuantity ? String(editQuantity) : "1");
  const [unit, setUnit] = useState<Unit>((editUnit as Unit) || "serving");
  const [mealType, setMealType] = useState<MealType>(passedMealType || "lunch");

  useEffect(() => {
    if (!food) {
      navigation.replace("FoodSearch", {
        mealType: passedMealType,
        date: passedDate,
      });
    }
  }, [food, navigation, passedMealType, passedDate]);

  if (!food) {
    return null;
  }

  const calculateMacros = () => {
    const qty = parseFloat(quantity) || 0;
    let multiplier = qty;

    if (unit === "grams" && food.gramsPerServing) {
      multiplier = qty / food.gramsPerServing;
    } else if (unit === "ounces" && food.gramsPerServing) {
      multiplier = (qty * 28.35) / food.gramsPerServing;
    }

    return {
      calories: Math.round(food.calories * multiplier),
      protein: Math.round(food.protein * multiplier * 10) / 10,
      carbs: Math.round(food.carbs * multiplier * 10) / 10,
      fat: Math.round(food.fat * multiplier * 10) / 10,
    };
  };

  const handleSave = async () => {
    const macros = calculateMacros();
    const qty = parseFloat(quantity) || 0;
    const logDate = passedDate || new Date().toISOString().split("T")[0];

    if (isEditing && editLogId) {
      await FoodStorage.updateFoodLog(editLogId, {
        quantity: qty,
        unit,
        mealType,
        calories: macros.calories,
        protein: macros.protein,
        carbs: macros.carbs,
        fat: macros.fat,
      });
    } else {
      await FoodStorage.addFoodLog({
        foodId: Date.now().toString(),
        foodName: food.name,
        quantity: qty,
        unit,
        mealType,
        calories: macros.calories,
        protein: macros.protein,
        carbs: macros.carbs,
        fat: macros.fat,
        date: logDate,
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      });
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [
          {
            name: "Main",
            state: {
              routes: [{ name: "DiaryTab" }],
            },
          },
        ],
      })
    );
  };

  const macros = calculateMacros();
  const isValid = parseFloat(quantity) > 0;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <KeyboardAwareScrollViewCompat
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingTop: headerHeight + Spacing.lg },
        ]}
      >
        <View style={styles.header}>
          <AppText type="titleLarge">{food.name}</AppText>
          <View style={styles.servingRow}>
            <AppText type="body" color="secondary">
              {food.servingLabel}
            </AppText>
            <Badge variant={food.confidence} style={styles.badge} />
          </View>
        </View>

        <AppCard style={styles.quantityCard}>
          <AppText type="sectionTitle" style={styles.sectionTitle}>
            Quantity
          </AppText>

          <View style={styles.quantityRow}>
            <Pressable
              onPress={() => {
                const current = parseFloat(quantity) || 0;
                if (current > 0.5) {
                  setQuantity((current - 0.5).toString());
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }
              }}
              style={[styles.stepperButton, { backgroundColor: theme.divider }]}
            >
              <Feather name="minus" size={20} color={theme.textPrimary} />
            </Pressable>

            <AppInput
              value={quantity}
              onChangeText={setQuantity}
              keyboardType="decimal-pad"
              containerStyle={styles.quantityInputContainer}
              style={styles.quantityInput}
            />

            <Pressable
              onPress={() => {
                const current = parseFloat(quantity) || 0;
                setQuantity((current + 0.5).toString());
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              style={[styles.stepperButton, { backgroundColor: theme.primary }]}
            >
              <Feather name="plus" size={20} color={theme.buttonText} />
            </Pressable>
          </View>

          <View style={styles.quickQuantities}>
            {QUICK_QUANTITIES.map((qty) => (
              <Pressable
                key={qty}
                onPress={() => {
                  setQuantity(qty.toString());
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                style={[
                  styles.quickQtyPill,
                  {
                    backgroundColor:
                      parseFloat(quantity) === qty
                        ? theme.primary
                        : theme.divider,
                  },
                ]}
              >
                <AppText
                  type="caption"
                  style={{
                    color:
                      parseFloat(quantity) === qty
                        ? theme.buttonText
                        : theme.textPrimary,
                    fontWeight: parseFloat(quantity) === qty ? "600" : "400",
                  }}
                >
                  {qty}
                </AppText>
              </Pressable>
            ))}
          </View>

          <AppText type="caption" color="secondary" style={styles.unitLabel}>
            Unit
          </AppText>
          <SegmentedControl
            options={[
              { label: "Serving", value: "serving" },
              { label: "Grams", value: "grams" },
              { label: "Ounces", value: "ounces" },
            ]}
            value={unit}
            onChange={setUnit}
          />
        </AppCard>

        <AppCard style={styles.mealCard}>
          <AppText type="sectionTitle" style={styles.sectionTitle}>
            Meal
          </AppText>
          <SegmentedControl
            options={[
              { label: "Breakfast", value: "breakfast" },
              { label: "Lunch", value: "lunch" },
              { label: "Dinner", value: "dinner" },
              { label: "Snack", value: "snack" },
            ]}
            value={mealType}
            onChange={setMealType}
          />
        </AppCard>

        <AppCard style={styles.summaryCard}>
          <AppText type="sectionTitle" style={styles.sectionTitle}>
            Nutrition
          </AppText>
          <View style={styles.macroRow}>
            <View style={styles.macroItem}>
              <AppText type="h4">{macros.calories}</AppText>
              <AppText type="caption" color="secondary">
                Calories
              </AppText>
            </View>
            <View style={styles.macroItem}>
              <AppText type="h4">{macros.protein}g</AppText>
              <AppText type="caption" color="secondary">
                Protein
              </AppText>
            </View>
            <View style={styles.macroItem}>
              <AppText type="h4">{macros.carbs}g</AppText>
              <AppText type="caption" color="secondary">
                Carbs
              </AppText>
            </View>
            <View style={styles.macroItem}>
              <AppText type="h4">{macros.fat}g</AppText>
              <AppText type="caption" color="secondary">
                Fat
              </AppText>
            </View>
          </View>
        </AppCard>
      </KeyboardAwareScrollViewCompat>

      <View
        style={[
          styles.footer,
          {
            paddingBottom: insets.bottom + Spacing.lg,
            backgroundColor: theme.background,
          },
        ]}
      >
        <AppButton
          onPress={handleSave}
          disabled={!isValid}
          style={styles.saveButton}
        >
          {isEditing ? "Update Food" : "Log Food"}
        </AppButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.screenPadding,
    paddingBottom: 100,
  },
  header: {
    marginBottom: Spacing.xl,
  },
  servingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.xs,
  },
  badge: {
    marginLeft: Spacing.sm,
  },
  quantityCard: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  quantityRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  stepperButton: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  quantityInputContainer: {
    flex: 1,
    marginHorizontal: Spacing.md,
  },
  quantityInput: {
    textAlign: "center",
    fontSize: 24,
    fontWeight: "600",
  },
  quickQuantities: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  quickQtyPill: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  unitLabel: {
    marginBottom: Spacing.sm,
  },
  mealCard: {
    marginBottom: Spacing.lg,
  },
  summaryCard: {
    marginBottom: Spacing.lg,
  },
  macroRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  macroItem: {
    alignItems: "center",
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: "transparent",
  },
  saveButton: {
    width: "100%",
  },
  backButton: {
    marginTop: Spacing.xl,
  },
});
