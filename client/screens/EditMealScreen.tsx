import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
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
  Meal,
  MealItem,
  FoodItem,
} from "@/lib/storage";

export default function EditMealScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();

  const mealId = route.params?.mealId as string | undefined;
  const isNew = route.params?.isNew === true;
  const returnedFood = route.params?.selectedFood as FoodItem | undefined;

  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [defaultServings, setDefaultServings] = useState("1");
  const [items, setItems] = useState<MealItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [mealIdState, setMealIdState] = useState<string | undefined>(mealId);

  const loadMeal = useCallback(async () => {
    if (mealIdState) {
      const meal = await MealsStorage.getById(mealIdState);
      if (meal) {
        setName(meal.name);
        setNotes(meal.notes || "");
        setDefaultServings(meal.defaultServings.toString());
      }
      const mealItems = await MealItemsStorage.getByMealId(mealIdState);
      setItems(mealItems);
    }
  }, [mealIdState]);

  useFocusEffect(
    useCallback(() => {
      loadMeal();
    }, [loadMeal])
  );

  useEffect(() => {
    if (returnedFood && mealIdState) {
      const addItem = async () => {
        const existingItems = await MealItemsStorage.getByMealId(mealIdState);
        const newItem = await MealItemsStorage.add({
          mealId: mealIdState,
          foodSource: returnedFood.source,
          foodId: returnedFood.id,
          foodNameSnapshot: returnedFood.name,
          brandSnapshot: returnedFood.brand,
          servingLabelSnapshot: returnedFood.servingLabel,
          gramsPerServingSnapshot: returnedFood.gramsPerServing,
          caloriesSnapshot: returnedFood.calories,
          proteinSnapshot: returnedFood.protein,
          carbsSnapshot: returnedFood.carbs,
          fatSnapshot: returnedFood.fat,
          quantity: 1,
          unitLabel: "serving",
          sortIndex: existingItems.length,
        });
        setItems((prev) => [...prev, newItem]);
      };
      addItem();
      navigation.setParams({ selectedFood: undefined });
    }
  }, [returnedFood, mealIdState, navigation]);

  useEffect(() => {
    navigation.setOptions({
      title: isNew ? "Create Meal" : "Edit Meal",
    });
  }, [navigation, isNew]);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert("Missing Name", "Please enter a meal name.");
      return;
    }

    setSaving(true);

    try {
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      const mealData = {
        name: name.trim(),
        notes: notes.trim() || undefined,
        defaultServings: parseFloat(defaultServings) || 1,
      };

      if (mealIdState) {
        await MealsStorage.update(mealIdState, mealData);
      } else {
        const newMeal = await MealsStorage.add(mealData);
        setMealIdState(newMeal.id);
      }

      navigation.goBack();
    } catch (error) {
      Alert.alert("Error", "Failed to save meal. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddItem = async () => {
    if (!mealIdState) {
      if (!name.trim()) {
        Alert.alert("Save First", "Please enter a meal name first.");
        return;
      }
      const newMeal = await MealsStorage.add({
        name: name.trim(),
        notes: notes.trim() || undefined,
        defaultServings: parseFloat(defaultServings) || 1,
      });
      setMealIdState(newMeal.id);
      navigation.navigate("FoodSearch", { returnTo: "EditMeal", mealId: newMeal.id });
    } else {
      navigation.navigate("FoodSearch", { returnTo: "EditMeal", mealId: mealIdState });
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    await MealItemsStorage.delete(itemId);
    setItems((prev) => prev.filter((i) => i.id !== itemId));
  };

  const handleUpdateQuantity = async (itemId: string, newQuantity: number) => {
    if (newQuantity <= 0) return;
    await MealItemsStorage.update(itemId, { quantity: newQuantity });
    setItems((prev) =>
      prev.map((i) => (i.id === itemId ? { ...i, quantity: newQuantity } : i))
    );
  };

  const totals = items.reduce(
    (acc, item) => ({
      calories: acc.calories + item.caloriesSnapshot * item.quantity,
      protein: acc.protein + item.proteinSnapshot * item.quantity,
      carbs: acc.carbs + item.carbsSnapshot * item.quantity,
      fat: acc.fat + item.fatSnapshot * item.quantity,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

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
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
            Meal Info
          </Text>
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              Name *
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.backgroundSecondary,
                  borderColor: theme.divider,
                  color: theme.textPrimary,
                },
              ]}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Protein Breakfast"
              placeholderTextColor={theme.textSecondary}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              Notes
            </Text>
            <TextInput
              style={[
                styles.input,
                styles.textArea,
                {
                  backgroundColor: theme.backgroundSecondary,
                  borderColor: theme.divider,
                  color: theme.textPrimary,
                },
              ]}
              value={notes}
              onChangeText={setNotes}
              placeholder="Optional notes..."
              placeholderTextColor={theme.textSecondary}
              multiline
              numberOfLines={3}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              Default Servings
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.backgroundSecondary,
                  borderColor: theme.divider,
                  color: theme.textPrimary,
                  width: 80,
                },
              ]}
              value={defaultServings}
              onChangeText={setDefaultServings}
              keyboardType="numeric"
              placeholder="1"
              placeholderTextColor={theme.textSecondary}
            />
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
              Items ({items.length})
            </Text>
            <Pressable
              style={[styles.addButton, { backgroundColor: theme.primary }]}
              onPress={handleAddItem}
            >
              <Feather name="plus" size={18} color={theme.buttonText} />
              <Text style={[styles.addButtonText, { color: theme.buttonText }]}>
                Add
              </Text>
            </Pressable>
          </View>

          {items.length === 0 ? (
            <View style={styles.emptyItems}>
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                No items yet. Tap Add to search for foods.
              </Text>
            </View>
          ) : (
            items.map((item) => (
              <View
                key={item.id}
                style={[styles.itemRow, { borderBottomColor: theme.divider }]}
              >
                <View style={styles.itemInfo}>
                  <Text
                    style={[styles.itemName, { color: theme.textPrimary }]}
                    numberOfLines={1}
                  >
                    {item.foodNameSnapshot}
                  </Text>
                  <Text style={[styles.itemCal, { color: theme.textSecondary }]}>
                    {Math.round(item.caloriesSnapshot * item.quantity)} cal
                  </Text>
                </View>
                <View style={styles.itemControls}>
                  <Pressable
                    style={[
                      styles.qtyButton,
                      { backgroundColor: theme.backgroundSecondary },
                    ]}
                    onPress={() => handleUpdateQuantity(item.id, item.quantity - 0.5)}
                  >
                    <Feather name="minus" size={16} color={theme.textPrimary} />
                  </Pressable>
                  <Text style={[styles.qtyText, { color: theme.textPrimary }]}>
                    {item.quantity}
                  </Text>
                  <Pressable
                    style={[
                      styles.qtyButton,
                      { backgroundColor: theme.backgroundSecondary },
                    ]}
                    onPress={() => handleUpdateQuantity(item.id, item.quantity + 0.5)}
                  >
                    <Feather name="plus" size={16} color={theme.textPrimary} />
                  </Pressable>
                  <Pressable
                    style={styles.removeButton}
                    onPress={() => handleRemoveItem(item.id)}
                  >
                    <Feather name="x" size={18} color="#E53E3E" />
                  </Pressable>
                </View>
              </View>
            ))
          )}
        </View>

        {items.length > 0 ? (
          <View style={[styles.card, { backgroundColor: theme.card }]}>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
              Total Per Serving
            </Text>
            <View style={styles.totalsRow}>
              <View style={styles.totalItem}>
                <Text style={[styles.totalValue, { color: theme.primary }]}>
                  {Math.round(totals.calories / (parseFloat(defaultServings) || 1))}
                </Text>
                <Text style={[styles.totalLabel, { color: theme.textSecondary }]}>
                  cal
                </Text>
              </View>
              <View style={styles.totalItem}>
                <Text style={[styles.totalValue, { color: theme.textPrimary }]}>
                  {Math.round(totals.protein / (parseFloat(defaultServings) || 1))}g
                </Text>
                <Text style={[styles.totalLabel, { color: theme.textSecondary }]}>
                  protein
                </Text>
              </View>
              <View style={styles.totalItem}>
                <Text style={[styles.totalValue, { color: theme.textPrimary }]}>
                  {Math.round(totals.carbs / (parseFloat(defaultServings) || 1))}g
                </Text>
                <Text style={[styles.totalLabel, { color: theme.textSecondary }]}>
                  carbs
                </Text>
              </View>
              <View style={styles.totalItem}>
                <Text style={[styles.totalValue, { color: theme.textPrimary }]}>
                  {Math.round(totals.fat / (parseFloat(defaultServings) || 1))}g
                </Text>
                <Text style={[styles.totalLabel, { color: theme.textSecondary }]}>
                  fat
                </Text>
              </View>
            </View>
          </View>
        ) : null}

        <Pressable
          style={[
            styles.saveButton,
            { backgroundColor: theme.primary, opacity: saving ? 0.6 : 1 },
          ]}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={[styles.saveButtonText, { color: theme.buttonText }]}>
            {saving ? "Saving..." : isNew ? "Create Meal" : "Save Changes"}
          </Text>
        </Pressable>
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
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    ...Typography.sectionTitle,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    gap: Spacing.xs,
  },
  addButtonText: {
    ...Typography.caption,
    fontWeight: "600",
  },
  inputGroup: {
    gap: Spacing.xs,
    marginBottom: Spacing.md,
  },
  label: {
    ...Typography.caption,
  },
  input: {
    height: 48,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    ...Typography.body,
  },
  textArea: {
    height: 80,
    paddingTop: Spacing.md,
    textAlignVertical: "top",
  },
  emptyItems: {
    paddingVertical: Spacing.xl,
    alignItems: "center",
  },
  emptyText: {
    ...Typography.body,
    textAlign: "center",
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  itemInfo: {
    flex: 1,
    gap: 2,
  },
  itemName: {
    ...Typography.body,
  },
  itemCal: {
    ...Typography.caption,
  },
  itemControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  qtyButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  qtyText: {
    ...Typography.bodyMedium,
    minWidth: 30,
    textAlign: "center",
  },
  removeButton: {
    padding: Spacing.xs,
  },
  totalsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  totalItem: {
    alignItems: "center",
    gap: 2,
  },
  totalValue: {
    ...Typography.h4,
  },
  totalLabel: {
    ...Typography.micro,
  },
  saveButton: {
    height: 48,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
    marginTop: Spacing.md,
  },
  saveButtonText: {
    ...Typography.button,
  },
});
