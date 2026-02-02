import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";

import { AppText } from "@/components/AppText";
import { AppButton } from "@/components/AppButton";
import { AppInput } from "@/components/AppInput";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { Spacing } from "@/constants/theme";
import { OnboardingStackParamList } from "@/navigation/OnboardingNavigator";

type NavigationProp = NativeStackNavigationProp<OnboardingStackParamList, "MacroTargets">;
type MacroTargetsRouteProp = RouteProp<OnboardingStackParamList, "MacroTargets">;

export default function MacroTargetsScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<MacroTargetsRouteProp>();
  const { displayName, sex } = route.params;

  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [calories, setCalories] = useState("");

  const isValid = protein.trim().length > 0 && parseInt(protein) > 0;

  const handleContinue = () => {
    if (isValid) {
      navigation.navigate("WeightInput", {
        displayName,
        sex,
        protein: parseInt(protein),
        carbs: carbs ? parseInt(carbs) : null,
        fat: fat ? parseInt(fat) : null,
        calories: calories ? parseInt(calories) : null,
      });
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
          Set Your Macro Targets
        </AppText>
        <AppText type="body" color="secondary" style={styles.subtitle}>
          Set your daily nutrition goals. Protein is required, others are optional but recommended.
        </AppText>

        <AppInput
          label="Protein (g) *"
          placeholder="e.g., 150"
          value={protein}
          onChangeText={setProtein}
          keyboardType="number-pad"
          containerStyle={styles.input}
        />

        <AppInput
          label="Carbs (g)"
          placeholder="e.g., 200"
          value={carbs}
          onChangeText={setCarbs}
          keyboardType="number-pad"
          containerStyle={styles.input}
        />

        <AppInput
          label="Fat (g)"
          placeholder="e.g., 70"
          value={fat}
          onChangeText={setFat}
          keyboardType="number-pad"
          containerStyle={styles.input}
        />

        <AppInput
          label="Calories"
          placeholder="e.g., 2000"
          value={calories}
          onChangeText={setCalories}
          keyboardType="number-pad"
          containerStyle={styles.input}
        />
      </KeyboardAwareScrollViewCompat>

      <View
        style={[
          styles.footer,
          { paddingBottom: insets.bottom + Spacing.lg },
        ]}
      >
        <AppButton
          onPress={handleContinue}
          disabled={!isValid}
          style={styles.button}
        >
          Continue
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
    marginBottom: Spacing.lg,
  },
  footer: {
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: Spacing.lg,
  },
  button: {
    width: "100%",
  },
});
