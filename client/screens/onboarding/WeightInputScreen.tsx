import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRoute, RouteProp } from "@react-navigation/native";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { AppButton } from "@/components/AppButton";
import { AppInput } from "@/components/AppInput";
import { SegmentedControl } from "@/components/SegmentedControl";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { useApp } from "@/contexts/AppContext";
import { Spacing } from "@/constants/theme";
import { OnboardingStackParamList } from "@/navigation/OnboardingNavigator";

type WeightInputRouteProp = RouteProp<OnboardingStackParamList, "WeightInput">;

export default function WeightInputScreen() {
  const { theme } = useTheme();
  const { setProfile, setMacroTargets, setOnboardingComplete } = useApp();
  const insets = useSafeAreaInsets();
  const route = useRoute<WeightInputRouteProp>();
  const { displayName, sex, protein, carbs, fat, calories } = route.params;

  const [weight, setWeight] = useState("");
  const [unit, setUnit] = useState<"lb" | "kg">("lb");

  const isValid = weight.trim().length > 0 && parseFloat(weight) > 0;

  const handleFinish = async () => {
    if (isValid) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      await setProfile({
        displayName,
        sex,
        weight: parseFloat(weight),
        weightUnit: unit,
      });

      await setMacroTargets({
        protein,
        carbs,
        fat,
        calories,
      });

      await setOnboardingComplete(true);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <KeyboardAwareScrollViewCompat
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + Spacing["3xl"] },
        ]}
      >
        <AppText type="titleLarge" style={styles.title}>
          Your Weight
        </AppText>
        <AppText type="body" color="secondary" style={styles.subtitle}>
          We use this for workout calorie estimates. You can update it anytime.
        </AppText>

        <AppInput
          label="Current Weight"
          placeholder={unit === "lb" ? "e.g., 160" : "e.g., 72"}
          value={weight}
          onChangeText={setWeight}
          keyboardType="decimal-pad"
          containerStyle={styles.input}
        />

        <View style={styles.unitSection}>
          <AppText type="caption" color="secondary" style={styles.unitLabel}>
            Unit
          </AppText>
          <SegmentedControl
            options={[
              { label: "Pounds (lb)", value: "lb" },
              { label: "Kilograms (kg)", value: "kg" },
            ]}
            value={unit}
            onChange={setUnit}
          />
        </View>
      </KeyboardAwareScrollViewCompat>

      <View
        style={[
          styles.footer,
          { paddingBottom: insets.bottom + Spacing.lg },
        ]}
      >
        <AppButton
          onPress={handleFinish}
          disabled={!isValid}
          style={styles.button}
        >
          Finish Setup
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
    paddingBottom: Spacing.xl,
  },
  title: {
    marginBottom: Spacing.sm,
  },
  subtitle: {
    marginBottom: Spacing["3xl"],
  },
  input: {
    marginBottom: Spacing.xl,
  },
  unitSection: {
    marginBottom: Spacing.xl,
  },
  unitLabel: {
    marginBottom: Spacing.sm,
  },
  footer: {
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: Spacing.lg,
  },
  button: {
    width: "100%",
  },
});
