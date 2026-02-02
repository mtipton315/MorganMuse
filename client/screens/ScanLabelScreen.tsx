import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { AppButton } from "@/components/AppButton";
import { AppCard } from "@/components/AppCard";
import { AppInput } from "@/components/AppInput";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { useApp } from "@/contexts/AppContext";
import { MyFoodsStorage } from "@/lib/storage";
import { Spacing } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function ScanLabelScreen() {
  const { theme } = useTheme();
  const { settings } = useApp();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<NavigationProp>();

  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [servingSize, setServingSize] = useState("");
  const [gramsPerServing, setGramsPerServing] = useState("");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");

  const isValid =
    name.trim().length > 0 &&
    servingSize.trim().length > 0 &&
    parseInt(calories) >= 0 &&
    parseFloat(protein) >= 0 &&
    parseFloat(carbs) >= 0 &&
    parseFloat(fat) >= 0;

  const handleSave = async () => {
    if (!isValid) return;

    await MyFoodsStorage.add({
      name: name.trim(),
      brand: brand.trim() || undefined,
      servingLabel: servingSize.trim(),
      gramsPerServing: gramsPerServing ? parseFloat(gramsPerServing) : undefined,
      calories: parseInt(calories) || 0,
      protein: parseFloat(protein) || 0,
      carbs: parseFloat(carbs) || 0,
      fat: parseFloat(fat) || 0,
      confidence: "label",
    });

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    navigation.goBack();
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <KeyboardAwareScrollViewCompat
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingTop: headerHeight + Spacing.lg },
        ]}
      >
        <AppText type="titleLarge" style={styles.title}>
          Add from Label
        </AppText>
        <AppText type="body" color="secondary" style={styles.subtitle}>
          Enter the nutrition information from the food label.
        </AppText>

        <AppCard style={styles.formCard}>
          <AppText type="sectionTitle" style={styles.sectionTitle}>
            Food Details
          </AppText>
          
          <AppInput
            label="Food Name *"
            placeholder="e.g., Greek Yogurt"
            value={name}
            onChangeText={setName}
            containerStyle={styles.input}
          />

          <AppInput
            label="Brand (optional)"
            placeholder="e.g., Fage"
            value={brand}
            onChangeText={setBrand}
            containerStyle={styles.input}
          />

          <AppInput
            label="Serving Size *"
            placeholder="e.g., 1 cup or 170g"
            value={servingSize}
            onChangeText={setServingSize}
            containerStyle={styles.input}
          />

          <AppInput
            label="Grams per Serving (optional)"
            placeholder="e.g., 170"
            value={gramsPerServing}
            onChangeText={setGramsPerServing}
            keyboardType="decimal-pad"
            containerStyle={styles.input}
          />
        </AppCard>

        <AppCard style={styles.formCard}>
          <AppText type="sectionTitle" style={styles.sectionTitle}>
            Nutrition Facts (per serving)
          </AppText>

          <AppInput
            label="Calories *"
            placeholder="e.g., 100"
            value={calories}
            onChangeText={setCalories}
            keyboardType="number-pad"
            containerStyle={styles.input}
          />

          <AppInput
            label="Protein (g) *"
            placeholder="e.g., 17"
            value={protein}
            onChangeText={setProtein}
            keyboardType="decimal-pad"
            containerStyle={styles.input}
          />

          <AppInput
            label="Carbs (g) *"
            placeholder="e.g., 6"
            value={carbs}
            onChangeText={setCarbs}
            keyboardType="decimal-pad"
            containerStyle={styles.input}
          />

          <AppInput
            label="Fat (g) *"
            placeholder="e.g., 0"
            value={fat}
            onChangeText={setFat}
            keyboardType="decimal-pad"
            containerStyle={styles.input}
          />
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
          Save Food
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
  title: {
    marginBottom: Spacing.xs,
  },
  subtitle: {
    marginBottom: Spacing.xl,
  },
  formCard: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  input: {
    marginBottom: Spacing.md,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: Spacing.md,
  },
  saveButton: {
    width: "100%",
  },
});
