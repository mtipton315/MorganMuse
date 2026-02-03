import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Typography } from "@/constants/theme";
import { MyFoodsStorage, FoodItem } from "@/lib/storage";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";

export default function CreateCustomFoodScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();

  const editFood = route.params?.food as FoodItem | undefined;
  const isEditing = !!editFood;

  const [name, setName] = useState(editFood?.name || "");
  const [brand, setBrand] = useState(editFood?.brand || "");
  const [servingLabel, setServingLabel] = useState(
    editFood?.servingLabel || "1 serving"
  );
  const [gramsPerServing, setGramsPerServing] = useState(
    editFood?.gramsPerServing?.toString() || ""
  );
  const [calories, setCalories] = useState(editFood?.calories?.toString() || "");
  const [protein, setProtein] = useState(editFood?.protein?.toString() || "");
  const [carbs, setCarbs] = useState(editFood?.carbs?.toString() || "");
  const [fat, setFat] = useState(editFood?.fat?.toString() || "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    navigation.setOptions({
      title: isEditing ? "Edit Food" : "Add Custom Food",
    });
  }, [navigation, isEditing]);

  const validate = (): boolean => {
    if (!name.trim()) {
      Alert.alert("Missing Name", "Please enter a food name.");
      return false;
    }
    if (!servingLabel.trim()) {
      Alert.alert("Missing Serving", "Please enter a serving label.");
      return false;
    }
    const cal = parseFloat(calories);
    if (isNaN(cal) || cal < 0) {
      Alert.alert("Invalid Calories", "Please enter a valid calorie amount.");
      return false;
    }
    const p = parseFloat(protein);
    const c = parseFloat(carbs);
    const f = parseFloat(fat);
    if (isNaN(p) || p < 0 || isNaN(c) || c < 0 || isNaN(f) || f < 0) {
      Alert.alert("Invalid Macros", "Please enter valid macro values.");
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);

    try {
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      const foodData = {
        name: name.trim(),
        brand: brand.trim() || undefined,
        servingLabel: servingLabel.trim(),
        gramsPerServing: gramsPerServing
          ? parseFloat(gramsPerServing)
          : undefined,
        calories: parseFloat(calories),
        protein: parseFloat(protein),
        carbs: parseFloat(carbs),
        fat: parseFloat(fat),
        source: "custom" as const,
      };

      if (isEditing && editFood) {
        await MyFoodsStorage.update(editFood.id, foodData);
      } else {
        await MyFoodsStorage.add(foodData);
      }

      navigation.goBack();
    } catch (error) {
      Alert.alert("Error", "Failed to save food. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const renderInput = (
    label: string,
    value: string,
    onChangeText: (text: string) => void,
    options?: {
      placeholder?: string;
      keyboardType?: "default" | "numeric";
      required?: boolean;
    }
  ) => (
    <View style={styles.inputGroup}>
      <Text style={[styles.label, { color: theme.textSecondary }]}>
        {label}
        {options?.required ? " *" : ""}
      </Text>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: theme.card,
            borderColor: theme.divider,
            color: theme.textPrimary,
          },
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={options?.placeholder}
        placeholderTextColor={theme.textSecondary}
        keyboardType={options?.keyboardType || "default"}
      />
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <KeyboardAwareScrollViewCompat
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
            Basic Info
          </Text>
          {renderInput("Name", name, setName, {
            placeholder: "e.g. Chicken Breast",
            required: true,
          })}
          {renderInput("Brand", brand, setBrand, {
            placeholder: "Optional",
          })}
          {renderInput("Serving Label", servingLabel, setServingLabel, {
            placeholder: "e.g. 1 serving, 100g",
            required: true,
          })}
          {renderInput(
            "Grams per Serving",
            gramsPerServing,
            setGramsPerServing,
            {
              placeholder: "Optional",
              keyboardType: "numeric",
            }
          )}
        </View>

        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
            Nutrition Facts
          </Text>
          {renderInput("Calories", calories, setCalories, {
            placeholder: "0",
            keyboardType: "numeric",
            required: true,
          })}
          <View style={styles.macroRow}>
            <View style={styles.macroInput}>
              {renderInput("Protein (g)", protein, setProtein, {
                placeholder: "0",
                keyboardType: "numeric",
                required: true,
              })}
            </View>
            <View style={styles.macroInput}>
              {renderInput("Carbs (g)", carbs, setCarbs, {
                placeholder: "0",
                keyboardType: "numeric",
                required: true,
              })}
            </View>
            <View style={styles.macroInput}>
              {renderInput("Fat (g)", fat, setFat, {
                placeholder: "0",
                keyboardType: "numeric",
                required: true,
              })}
            </View>
          </View>
        </View>

        <Pressable
          style={[
            styles.saveButton,
            { backgroundColor: theme.primary, opacity: saving ? 0.6 : 1 },
          ]}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={[styles.saveButtonText, { color: theme.buttonText }]}>
            {saving ? "Saving..." : isEditing ? "Save Changes" : "Save Food"}
          </Text>
        </Pressable>
      </KeyboardAwareScrollViewCompat>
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
    gap: Spacing.md,
  },
  sectionTitle: {
    ...Typography.sectionTitle,
    marginBottom: Spacing.sm,
  },
  inputGroup: {
    gap: Spacing.xs,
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
  macroRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  macroInput: {
    flex: 1,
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
