import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  Alert,
  Platform,
  Modal,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute, useFocusEffect } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Typography } from "@/constants/theme";
import { FoodStorage, FoodItem, RecentsStorage, MealsStorage, MealItemsStorage } from "@/lib/storage";
import { useDate, getDefaultMealType } from "@/contexts/DateContext";
import { DatePicker } from "@/components/DatePicker";

interface DraftItem {
  id: string;
  rawText: string;
  suggestedName: string;
  suggestedQuantityText: string;
  status: "unlogged" | "logged" | "skipped";
  selectedFood?: FoodItem;
}

let pendingFoodSelection: { food: FoodItem; draftItemId: string } | null = null;

export function setPendingFoodSelection(food: FoodItem, draftItemId: string) {
  pendingFoodSelection = { food, draftItemId };
}

let persistedDraftState: {
  items: DraftItem[];
  inputText: string;
  showInput: boolean;
  mealType: "breakfast" | "lunch" | "dinner" | "snack";
  logDate: string;
} | null = null;

function parseDraftText(text: string): DraftItem[] {
  const lines = text
    .split(/[\n,]+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  return lines.map((line, index) => {
    const quantityMatch = line.match(/^(\d+(?:\.\d+)?)\s*(?:oz|g|cup|tbsp|tsp|serving|piece|slice)?\s*/i);
    let suggestedName = line;
    let suggestedQuantityText = "";

    if (quantityMatch) {
      suggestedQuantityText = quantityMatch[0].trim();
      suggestedName = line.slice(quantityMatch[0].length).trim() || line;
    }

    return {
      id: `draft_${Date.now()}_${index}`,
      rawText: line,
      suggestedName,
      suggestedQuantityText,
      status: "unlogged" as const,
    };
  });
}

export default function DraftParserScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { selectedDateStr } = useDate();

  const restored = persistedDraftState;
  const [inputText, setInputText] = useState(restored?.inputText || "");
  const [items, setItems] = useState<DraftItem[]>(restored?.items || []);
  const [mealType, setMealType] = useState<"breakfast" | "lunch" | "dinner" | "snack">(
    restored?.mealType || getDefaultMealType()
  );
  const [showInput, setShowInput] = useState(restored ? restored.showInput : true);
  const [logDate, setLogDate] = useState(
    restored?.logDate
      ? new Date(restored.logDate)
      : new Date(selectedDateStr + "T12:00:00")
  );
  const [showSaveMealModal, setShowSaveMealModal] = useState(false);
  const [mealName, setMealName] = useState("");
  const [savedFoods, setSavedFoods] = useState<FoodItem[]>([]);

  React.useEffect(() => {
    if (restored) {
      persistedDraftState = null;
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (pendingFoodSelection) {
        const { food, draftItemId } = pendingFoodSelection;
        pendingFoodSelection = null;
        setItems((prev) =>
          prev.map((item) =>
            item.id === draftItemId
              ? { ...item, selectedFood: food }
              : item
          )
        );
      }
    }, [])
  );

  const handleParse = () => {
    if (!inputText.trim()) return;
    const parsedItems = parseDraftText(inputText);
    setItems(parsedItems);
    setShowInput(false);
  };

  const currentScreenName = route.name;

  const handleFindFood = (item: DraftItem) => {
    persistedDraftState = {
      items,
      inputText,
      showInput,
      mealType,
      logDate: logDate.toISOString(),
    };
    navigation.navigate("FoodSearch", {
      returnTo: currentScreenName,
      prefillQuery: item.suggestedName,
      draftItemId: item.id,
    });
  };

  const handleSkip = (itemId: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, status: "skipped" } : item
      )
    );
  };

  const handleLogItem = async (item: DraftItem) => {
    if (!item.selectedFood) return;

    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    const now = new Date();
    const timeStr = now.toTimeString().slice(0, 5);
    const dateStr = logDate.toISOString().split("T")[0];

    await FoodStorage.addFoodLog({
      foodId: item.selectedFood.id,
      foodName: item.selectedFood.name,
      foodSource: item.selectedFood.source,
      quantity: 1,
      unit: "serving",
      mealType,
      calories: item.selectedFood.calories,
      protein: item.selectedFood.protein,
      carbs: item.selectedFood.carbs,
      fat: item.selectedFood.fat,
      date: dateStr,
      time: timeStr,
    });

    await RecentsStorage.addOrUpdate("food", item.selectedFood.id, item.selectedFood);

    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, status: "logged" } : i))
    );
  };

  const handleSave = async () => {
    const toLog = items.filter((i) => i.selectedFood && i.status === "unlogged");
    if (toLog.length === 0) {
      Alert.alert("Nothing to Log", "Select foods for items first.");
      return;
    }

    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    const now = new Date();
    const timeStr = now.toTimeString().slice(0, 5);
    const dateStr = logDate.toISOString().split("T")[0];

    const loggedFoods: FoodItem[] = [];

    for (const item of toLog) {
      if (!item.selectedFood) continue;

      await FoodStorage.addFoodLog({
        foodId: item.selectedFood.id,
        foodName: item.selectedFood.name,
        foodSource: item.selectedFood.source,
        quantity: 1,
        unit: "serving",
        mealType,
        calories: item.selectedFood.calories,
        protein: item.selectedFood.protein,
        carbs: item.selectedFood.carbs,
        fat: item.selectedFood.fat,
        date: dateStr,
        time: timeStr,
      });

      await RecentsStorage.addOrUpdate("food", item.selectedFood.id, item.selectedFood);
      loggedFoods.push(item.selectedFood);
    }

    setItems((prev) =>
      prev.map((i) =>
        i.selectedFood && i.status === "unlogged" ? { ...i, status: "logged" } : i
      )
    );

    setSavedFoods(loggedFoods);
    setMealName("");
    setShowSaveMealModal(true);
  };

  const handleSaveAsMeal = async () => {
    if (!mealName.trim()) return;

    const meal = await MealsStorage.add({
      name: mealName.trim(),
      defaultServings: 1,
    });

    for (let i = 0; i < savedFoods.length; i++) {
      const food = savedFoods[i];
      await MealItemsStorage.add({
        mealId: meal.id,
        foodSource: food.source,
        foodId: food.id,
        foodNameSnapshot: food.name,
        brandSnapshot: food.brand || "",
        servingLabelSnapshot: food.servingLabel || "1 serving",
        gramsPerServingSnapshot: food.gramsPerServing,
        caloriesSnapshot: food.calories,
        proteinSnapshot: food.protein,
        carbsSnapshot: food.carbs,
        fatSnapshot: food.fat,
        quantity: 1,
        unitLabel: "serving",
        sortIndex: i,
      });
    }

    setShowSaveMealModal(false);

    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    navigation.goBack();
  };

  const handleSkipSaveMeal = () => {
    setShowSaveMealModal(false);
  };

  const handleReset = () => {
    setItems([]);
    setInputText("");
    setShowInput(true);
    persistedDraftState = null;
  };

  const mealTypes = ["breakfast", "lunch", "dinner", "snack"] as const;

  const getStatusColor = (status: string) => {
    if (status === "logged") return theme.success;
    if (status === "skipped") return theme.textSecondary;
    return theme.warning;
  };

  const getStatusLabel = (status: string) => {
    if (status === "logged") return "Logged";
    if (status === "skipped") return "Skipped";
    return "Pending";
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: headerHeight + Spacing.lg,
            paddingBottom: insets.bottom + Spacing.xl + 80,
          },
        ]}
      >
        <View style={[styles.contextBar, { backgroundColor: theme.card }]}>
          <DatePicker
            label="Date"
            value={logDate}
            onChange={setLogDate}
            maximumDate={new Date()}
            containerStyle={styles.datePickerContainer}
          />
          <View style={styles.contextRow}>
            <Text style={[styles.contextLabel, { color: theme.textSecondary }]}>
              Meal:
            </Text>
            <View style={styles.mealPicker}>
              {mealTypes.map((type) => (
                <Pressable
                  key={type}
                  style={[
                    styles.mealChip,
                    {
                      backgroundColor:
                        mealType === type ? theme.primary : theme.backgroundSecondary,
                    },
                  ]}
                  onPress={() => setMealType(type)}
                >
                  <Text
                    style={[
                      styles.mealChipText,
                      {
                        color:
                          mealType === type ? theme.buttonText : theme.textPrimary,
                      },
                    ]}
                  >
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>

        {showInput ? (
          <View style={[styles.card, { backgroundColor: theme.card }]}>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
              Enter Foods
            </Text>
            <Text style={[styles.helpText, { color: theme.textSecondary }]}>
              Paste or type multiple foods, separated by commas or new lines.
            </Text>
            <TextInput
              style={[
                styles.textArea,
                {
                  backgroundColor: theme.backgroundSecondary,
                  borderColor: theme.divider,
                  color: theme.textPrimary,
                },
              ]}
              value={inputText}
              onChangeText={setInputText}
              placeholder="e.g. Greek yogurt 12 oz, granola one handful, banana"
              placeholderTextColor={theme.textSecondary}
              multiline
              numberOfLines={6}
            />
            <Pressable
              style={[
                styles.parseButton,
                {
                  backgroundColor: theme.primary,
                  opacity: inputText.trim() ? 1 : 0.5,
                },
              ]}
              onPress={handleParse}
              disabled={!inputText.trim()}
            >
              <Text style={[styles.parseButtonText, { color: theme.buttonText }]}>
                Parse Items
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.itemsHeader}>
              <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
                Review Items ({items.length})
              </Text>
              <Pressable onPress={handleReset}>
                <Text style={[styles.resetLink, { color: theme.primary }]}>
                  Start Over
                </Text>
              </Pressable>
            </View>

            {items.map((item) => (
              <View
                key={item.id}
                style={[styles.itemCard, { backgroundColor: theme.card }]}
              >
                <View style={styles.itemHeader}>
                  <Text
                    style={[styles.itemRawText, { color: theme.textPrimary }]}
                    numberOfLines={2}
                  >
                    {item.rawText}
                  </Text>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: getStatusColor(item.status) + "20" },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        { color: getStatusColor(item.status) },
                      ]}
                    >
                      {getStatusLabel(item.status)}
                    </Text>
                  </View>
                </View>

                {item.selectedFood ? (
                  <View style={[styles.selectedFood, { backgroundColor: theme.backgroundSecondary }]}>
                    <View style={styles.selectedFoodInfo}>
                      <Text
                        style={[styles.selectedFoodName, { color: theme.textPrimary }]}
                        numberOfLines={1}
                      >
                        {item.selectedFood.name}
                      </Text>
                      <Text style={[styles.selectedFoodCal, { color: theme.textSecondary }]}>
                        {Math.round(item.selectedFood.calories)} cal
                      </Text>
                    </View>
                    {item.status === "unlogged" ? (
                      <Pressable
                        style={[styles.logButton, { backgroundColor: theme.primary }]}
                        onPress={() => handleLogItem(item)}
                      >
                        <Text style={[styles.logButtonText, { color: theme.buttonText }]}>
                          Log This
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                ) : null}

                {item.status === "unlogged" && !item.selectedFood ? (
                  <View style={styles.itemActions}>
                    <Pressable
                      style={[styles.actionButton, { backgroundColor: theme.primary }]}
                      onPress={() => handleFindFood(item)}
                    >
                      <Feather name="search" size={16} color={theme.buttonText} />
                      <Text style={[styles.actionButtonText, { color: theme.buttonText }]}>
                        Find Food
                      </Text>
                    </Pressable>
                    <Pressable
                      style={[styles.skipButton, { borderColor: theme.divider }]}
                      onPress={() => handleSkip(item.id)}
                    >
                      <Text style={[styles.skipButtonText, { color: theme.textSecondary }]}>
                        Skip
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            ))}
          </>
        )}
      </ScrollView>

      {!showInput && items.some((i) => i.selectedFood && i.status === "unlogged") ? (
        <View
          style={[
            styles.bottomBar,
            { backgroundColor: theme.card, paddingBottom: insets.bottom + Spacing.md },
          ]}
        >
          <Pressable
            style={[styles.logAllButton, { backgroundColor: theme.primary }]}
            onPress={handleSave}
            testID="button-save-draft"
          >
            <Feather name="check" size={20} color={theme.buttonText} />
            <Text style={[styles.logAllButtonText, { color: theme.buttonText }]}>
              Save
            </Text>
          </Pressable>
        </View>
      ) : null}

      <Modal
        visible={showSaveMealModal}
        transparent
        animationType="fade"
        onRequestClose={handleSkipSaveMeal}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={handleSkipSaveMeal}
        >
          <Pressable
            style={[styles.modalContent, { backgroundColor: theme.card }]}
            onPress={() => {}}
          >
            <Feather name="layers" size={32} color={theme.primary} />
            <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
              Save as Meal?
            </Text>
            <Text style={[styles.modalBody, { color: theme.textSecondary }]}>
              Save these {savedFoods.length} food{savedFoods.length !== 1 ? "s" : ""} as a reusable meal so you can log them all in one tap next time.
            </Text>
            <TextInput
              style={[
                styles.mealNameInput,
                {
                  backgroundColor: theme.backgroundSecondary,
                  borderColor: theme.divider,
                  color: theme.textPrimary,
                },
              ]}
              placeholder="Meal name (e.g. Morning Bowl)"
              placeholderTextColor={theme.textSecondary}
              value={mealName}
              onChangeText={setMealName}
              autoFocus
              testID="input-meal-name"
            />
            <View style={styles.modalActions}>
              <Pressable
                style={[styles.modalSecondaryButton, { borderColor: theme.divider }]}
                onPress={handleSkipSaveMeal}
                testID="button-skip-save-meal"
              >
                <Text style={[styles.modalSecondaryText, { color: theme.textSecondary }]}>
                  No Thanks
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.modalPrimaryButton,
                  {
                    backgroundColor: theme.primary,
                    opacity: mealName.trim() ? 1 : 0.5,
                  },
                ]}
                onPress={handleSaveAsMeal}
                disabled={!mealName.trim()}
                testID="button-confirm-save-meal"
              >
                <Text style={[styles.modalPrimaryText, { color: theme.buttonText }]}>
                  Save Meal
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  contextBar: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.sm,
  },
  datePickerContainer: {
    marginBottom: Spacing.xs,
  },
  contextRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  contextLabel: {
    ...Typography.caption,
    width: 50,
  },
  contextValue: {
    ...Typography.bodyMedium,
  },
  mealPicker: {
    flexDirection: "row",
    gap: Spacing.xs,
    flexWrap: "wrap",
  },
  mealChip: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
  },
  mealChipText: {
    ...Typography.micro,
    fontWeight: "500",
  },
  card: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  sectionTitle: {
    ...Typography.sectionTitle,
    marginBottom: Spacing.sm,
  },
  helpText: {
    ...Typography.caption,
    marginBottom: Spacing.md,
  },
  textArea: {
    height: 140,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    padding: Spacing.md,
    textAlignVertical: "top",
    ...Typography.body,
  },
  parseButton: {
    height: 48,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
    marginTop: Spacing.md,
  },
  parseButtonText: {
    ...Typography.button,
  },
  itemsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  resetLink: {
    ...Typography.caption,
    fontWeight: "500",
  },
  itemCard: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.sm,
  },
  itemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: Spacing.sm,
  },
  itemRawText: {
    ...Typography.bodyMedium,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },
  statusText: {
    ...Typography.micro,
    fontWeight: "600",
  },
  selectedFood: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    gap: Spacing.md,
  },
  selectedFoodInfo: {
    flex: 1,
    gap: 2,
  },
  selectedFoodName: {
    ...Typography.body,
  },
  selectedFoodCal: {
    ...Typography.caption,
  },
  logButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  logButtonText: {
    ...Typography.caption,
    fontWeight: "600",
  },
  itemActions: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    gap: Spacing.xs,
  },
  actionButtonText: {
    ...Typography.caption,
    fontWeight: "600",
  },
  skipButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  skipButtonText: {
    ...Typography.caption,
  },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.1)",
  },
  logAllButton: {
    height: 48,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row" as const,
    gap: Spacing.sm,
  },
  logAllButtonText: {
    ...Typography.button,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.xl,
  },
  modalContent: {
    width: "100%" as any,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    alignItems: "center",
    gap: Spacing.md,
  },
  modalTitle: {
    ...Typography.sectionTitle,
    textAlign: "center",
  },
  modalBody: {
    ...Typography.body,
    textAlign: "center",
  },
  mealNameInput: {
    width: "100%" as any,
    height: 48,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    ...Typography.body,
  },
  modalActions: {
    flexDirection: "row" as const,
    gap: Spacing.sm,
    width: "100%" as any,
    marginTop: Spacing.sm,
  },
  modalSecondaryButton: {
    flex: 1,
    height: 48,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    justifyContent: "center" as const,
    alignItems: "center" as const,
  },
  modalSecondaryText: {
    ...Typography.button,
  },
  modalPrimaryButton: {
    flex: 1,
    height: 48,
    borderRadius: BorderRadius.md,
    justifyContent: "center" as const,
    alignItems: "center" as const,
  },
  modalPrimaryText: {
    ...Typography.button,
  },
});
