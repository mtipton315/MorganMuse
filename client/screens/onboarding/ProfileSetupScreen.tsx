import React, { useState } from "react";
import { StyleSheet, View, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { AppButton } from "@/components/AppButton";
import { AppInput } from "@/components/AppInput";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { OnboardingStackParamList } from "@/navigation/OnboardingNavigator";

type NavigationProp = NativeStackNavigationProp<OnboardingStackParamList, "ProfileSetup">;
type Sex = "woman" | "man" | "prefer_not_to_say";

const sexOptions: { value: Sex; label: string }[] = [
  { value: "woman", label: "Woman" },
  { value: "man", label: "Man" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
];

export default function ProfileSetupScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const [displayName, setDisplayName] = useState("");
  const [sex, setSex] = useState<Sex | null>(null);

  const isValid = displayName.trim().length > 0 && sex !== null;

  const selectSex = (value: Sex) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSex(value);
  };

  const handleContinue = () => {
    if (isValid) {
      navigation.navigate("MacroTargets", {
        displayName: displayName.trim(),
        sex: sex!,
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
          About You
        </AppText>
        <AppText type="body" color="secondary" style={styles.subtitle}>
          Tell us a bit about yourself to personalize your experience.
        </AppText>

        <AppInput
          label="Display Name"
          placeholder="Enter your name"
          value={displayName}
          onChangeText={setDisplayName}
          containerStyle={styles.input}
          autoCapitalize="words"
        />

        <View style={styles.sexSection}>
          <AppText type="caption" color="secondary" style={styles.sexLabel}>
            Sex (for personalized suggestions)
          </AppText>
          <View style={styles.sexOptions}>
            {sexOptions.map((option) => (
              <Pressable
                key={option.value}
                onPress={() => selectSex(option.value)}
                style={[
                  styles.sexOption,
                  {
                    backgroundColor:
                      sex === option.value ? theme.primary : theme.card,
                    borderColor:
                      sex === option.value ? theme.primary : theme.divider,
                  },
                ]}
              >
                <AppText
                  type="body"
                  style={{
                    color:
                      sex === option.value
                        ? theme.buttonText
                        : theme.textPrimary,
                  }}
                >
                  {option.label}
                </AppText>
              </Pressable>
            ))}
          </View>
        </View>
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
    marginBottom: Spacing.xl,
  },
  sexSection: {
    marginBottom: Spacing.xl,
  },
  sexLabel: {
    marginBottom: Spacing.sm,
  },
  sexOptions: {
    gap: Spacing.sm,
  },
  sexOption: {
    height: 52,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  footer: {
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: Spacing.lg,
  },
  button: {
    width: "100%",
  },
});
