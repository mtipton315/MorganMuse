import React, { useState, useEffect } from "react";
import { StyleSheet, View, Pressable, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppButton } from "@/components/AppButton";
import { AppInput } from "@/components/AppInput";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { useApp } from "@/contexts/AppContext";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const CALORIES_PER_GRAM = {
  protein: 4,
  carbs: 4,
  fat: 9,
};

export default function EditMacrosScreen() {
  const { theme } = useTheme();
  const { macroTargets, setMacroTargets } = useApp();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<NavigationProp>();

  const [protein, setProtein] = useState(macroTargets?.protein?.toString() || "150");
  const [carbs, setCarbs] = useState(macroTargets?.carbs?.toString() || "200");
  const [fat, setFat] = useState(macroTargets?.fat?.toString() || "70");
  const [calorieGoal, setCalorieGoal] = useState(
    macroTargets?.calories?.toString() || "2000"
  );
  const [mode, setMode] = useState<"macros" | "calories">("macros");
  const [saving, setSaving] = useState(false);

  const proteinNum = parseFloat(protein) || 0;
  const carbsNum = parseFloat(carbs) || 0;
  const fatNum = parseFloat(fat) || 0;
  const calorieGoalNum = parseFloat(calorieGoal) || 0;

  const calculatedCalories =
    proteinNum * CALORIES_PER_GRAM.protein +
    carbsNum * CALORIES_PER_GRAM.carbs +
    fatNum * CALORIES_PER_GRAM.fat;

  const calorieDifference = calculatedCalories - calorieGoalNum;

  const getMacroPercentage = (grams: number, caloriesPerGram: number) => {
    if (calculatedCalories === 0) return 0;
    return Math.round((grams * caloriesPerGram / calculatedCalories) * 100);
  };

  const adjustMacrosToCalorieGoal = () => {
    if (calorieGoalNum <= 0) return;
    const currentTotal = calculatedCalories;
    if (currentTotal === 0) {
      const defaultRatio = { protein: 0.3, carbs: 0.4, fat: 0.3 };
      setProtein(Math.round((calorieGoalNum * defaultRatio.protein) / CALORIES_PER_GRAM.protein).toString());
      setCarbs(Math.round((calorieGoalNum * defaultRatio.carbs) / CALORIES_PER_GRAM.carbs).toString());
      setFat(Math.round((calorieGoalNum * defaultRatio.fat) / CALORIES_PER_GRAM.fat).toString());
      return;
    }
    const ratio = calorieGoalNum / currentTotal;
    setProtein(Math.round(proteinNum * ratio).toString());
    setCarbs(Math.round(carbsNum * ratio).toString());
    setFat(Math.round(fatNum * ratio).toString());
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);

    try {
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      await setMacroTargets({
        protein: proteinNum,
        carbs: carbsNum,
        fat: fatNum,
        calories: mode === "calories" ? calorieGoalNum : calculatedCalories,
      });

      navigation.goBack();
    } catch (error) {
      console.error("Error saving macros:", error);
    } finally {
      setSaving(false);
    }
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
          Macro Targets
        </AppText>
        <AppText type="body" color="secondary" style={styles.subtitle}>
          Adjust your daily macro and calorie goals
        </AppText>

        <View style={styles.modeToggle}>
          <Pressable
            onPress={() => setMode("macros")}
            style={[
              styles.modeButton,
              {
                backgroundColor: mode === "macros" ? theme.primary : theme.card,
                borderColor: mode === "macros" ? theme.primary : theme.divider,
              },
            ]}
          >
            <AppText
              type="bodyMedium"
              style={{
                color: mode === "macros" ? theme.buttonText : theme.text,
              }}
            >
              Set Macros
            </AppText>
          </Pressable>
          <Pressable
            onPress={() => setMode("calories")}
            style={[
              styles.modeButton,
              {
                backgroundColor: mode === "calories" ? theme.primary : theme.card,
                borderColor: mode === "calories" ? theme.primary : theme.divider,
              },
            ]}
          >
            <AppText
              type="bodyMedium"
              style={{
                color: mode === "calories" ? theme.buttonText : theme.text,
              }}
            >
              Set Calorie Goal
            </AppText>
          </Pressable>
        </View>

        <AppCard style={styles.macroCard}>
          <AppText type="sectionTitle" style={styles.sectionTitle}>
            Daily Macros
          </AppText>

          <AppInput
            label="Protein (g)"
            value={protein}
            onChangeText={setProtein}
            keyboardType="number-pad"
            containerStyle={styles.input}
            rightElement={
              <AppText type="caption" color="secondary">
                {getMacroPercentage(proteinNum, CALORIES_PER_GRAM.protein)}%
              </AppText>
            }
          />

          <AppInput
            label="Carbs (g)"
            value={carbs}
            onChangeText={setCarbs}
            keyboardType="number-pad"
            containerStyle={styles.input}
            rightElement={
              <AppText type="caption" color="secondary">
                {getMacroPercentage(carbsNum, CALORIES_PER_GRAM.carbs)}%
              </AppText>
            }
          />

          <AppInput
            label="Fat (g)"
            value={fat}
            onChangeText={setFat}
            keyboardType="number-pad"
            containerStyle={styles.input}
            rightElement={
              <AppText type="caption" color="secondary">
                {getMacroPercentage(fatNum, CALORIES_PER_GRAM.fat)}%
              </AppText>
            }
          />

          <View
            style={[styles.calorieDisplay, { backgroundColor: theme.background }]}
          >
            <AppText type="body" color="secondary">
              Calculated Calories
            </AppText>
            <AppText type="titleLarge">{Math.round(calculatedCalories)}</AppText>
          </View>
        </AppCard>

        {mode === "calories" ? (
          <AppCard style={styles.goalCard}>
            <AppText type="sectionTitle" style={styles.sectionTitle}>
              Calorie Goal
            </AppText>

            <AppInput
              label="Target Calories"
              value={calorieGoal}
              onChangeText={setCalorieGoal}
              keyboardType="number-pad"
              containerStyle={styles.input}
            />

            {calorieDifference !== 0 ? (
              <View style={styles.differenceRow}>
                <Feather
                  name={calorieDifference > 0 ? "arrow-up" : "arrow-down"}
                  size={16}
                  color={calorieDifference > 0 ? theme.warning : theme.success}
                />
                <AppText
                  type="body"
                  style={{
                    color: calorieDifference > 0 ? theme.warning : theme.success,
                    marginLeft: Spacing.xs,
                  }}
                >
                  {Math.abs(Math.round(calorieDifference))} calories{" "}
                  {calorieDifference > 0 ? "over" : "under"} goal
                </AppText>
              </View>
            ) : null}

            <AppButton
              variant="secondary"
              onPress={adjustMacrosToCalorieGoal}
              style={styles.adjustButton}
            >
              Adjust Macros to Match Goal
            </AppButton>

            <AppText type="caption" color="secondary" style={styles.hint}>
              This will scale your current macro ratios to match your calorie
              goal while keeping the same proportions.
            </AppText>
          </AppCard>
        ) : null}

        <AppCard style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Feather name="info" size={18} color={theme.primary} />
            <AppText type="body" color="secondary" style={styles.infoText}>
              Protein and carbs provide 4 calories per gram. Fat provides 9
              calories per gram.
            </AppText>
          </View>
        </AppCard>
      </KeyboardAwareScrollViewCompat>

      <View
        style={[
          styles.footer,
          {
            paddingBottom: insets.bottom + Spacing.lg,
            backgroundColor: theme.background,
            borderTopColor: theme.divider,
          },
        ]}
      >
        <AppButton
          onPress={handleSave}
          disabled={saving}
          style={styles.saveButton}
        >
          {saving ? "Saving..." : "Save Changes"}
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
    paddingBottom: 120,
  },
  title: {
    marginBottom: Spacing.xs,
  },
  subtitle: {
    marginBottom: Spacing.xl,
  },
  modeToggle: {
    flexDirection: "row",
    marginBottom: Spacing.lg,
  },
  modeButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    alignItems: "center",
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    marginHorizontal: Spacing.xs,
  },
  macroCard: {
    marginBottom: Spacing.lg,
  },
  goalCard: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  input: {
    marginBottom: Spacing.md,
  },
  calorieDisplay: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.sm,
  },
  differenceRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  adjustButton: {
    marginTop: Spacing.sm,
  },
  hint: {
    marginTop: Spacing.md,
    lineHeight: 20,
  },
  infoCard: {
    marginBottom: Spacing.lg,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  infoText: {
    flex: 1,
    marginLeft: Spacing.sm,
    lineHeight: 22,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: Spacing.lg,
    paddingHorizontal: Spacing.screenPadding,
    borderTopWidth: 1,
  },
  saveButton: {
    width: "100%",
  },
});
