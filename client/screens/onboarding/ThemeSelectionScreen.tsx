import React from "react";
import { StyleSheet, View, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { AppButton } from "@/components/AppButton";
import { AppCard } from "@/components/AppCard";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, Themes, ThemeName, BorderRadius } from "@/constants/theme";
import { OnboardingStackParamList } from "@/navigation/OnboardingNavigator";

type NavigationProp = NativeStackNavigationProp<OnboardingStackParamList, "ThemeSelection">;

const themeOptions: { name: ThemeName; displayName: string }[] = [
  { name: "midnight", displayName: "Midnight Mode" },
  { name: "rose", displayName: "Rosé Mode" },
  { name: "maison", displayName: "Maison Mode" },
];

export default function ThemeSelectionScreen() {
  const { theme, themeName, setThemeName } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();

  const selectTheme = (name: ThemeName) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setThemeName(name);
  };

  return (
    <View
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <View style={[styles.content, { paddingTop: insets.top + Spacing["3xl"] }]}>
        <AppText type="titleLarge" style={styles.title}>
          Choose Your Theme
        </AppText>
        <AppText type="body" color="secondary" style={styles.subtitle}>
          Select a color theme for your app. You can change this later in settings.
        </AppText>

        <View style={styles.themesContainer}>
          {themeOptions.map((option) => {
            const optionTheme = Themes[option.name];
            const isSelected = themeName === option.name;

            return (
              <Pressable
                key={option.name}
                onPress={() => selectTheme(option.name)}
                style={[
                  styles.themeCard,
                  {
                    backgroundColor: optionTheme.card,
                    borderColor: isSelected
                      ? optionTheme.primary
                      : optionTheme.divider,
                    borderWidth: isSelected ? 2 : 1,
                  },
                ]}
              >
                <View style={styles.themeHeader}>
                  <AppText
                    type="bodyMedium"
                    style={{ color: optionTheme.textPrimary }}
                  >
                    {option.displayName}
                  </AppText>
                  {isSelected ? (
                    <View
                      style={[
                        styles.checkCircle,
                        { backgroundColor: optionTheme.primary },
                      ]}
                    >
                      <Feather
                        name="check"
                        size={14}
                        color={optionTheme.buttonText}
                      />
                    </View>
                  ) : null}
                </View>
                <View style={styles.swatches}>
                  <View
                    style={[
                      styles.swatch,
                      { backgroundColor: optionTheme.primary },
                    ]}
                  />
                  <View
                    style={[
                      styles.swatch,
                      { backgroundColor: optionTheme.secondary },
                    ]}
                  />
                  <View
                    style={[
                      styles.swatch,
                      { backgroundColor: optionTheme.background },
                      { borderWidth: 1, borderColor: optionTheme.divider },
                    ]}
                  />
                  <View
                    style={[
                      styles.swatch,
                      { backgroundColor: optionTheme.success },
                    ]}
                  />
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View
        style={[
          styles.footer,
          { paddingBottom: insets.bottom + Spacing.lg },
        ]}
      >
        <AppButton
          onPress={() => navigation.navigate("ProfileSetup")}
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
  content: {
    flex: 1,
    paddingHorizontal: Spacing.screenPadding,
  },
  title: {
    marginBottom: Spacing.sm,
  },
  subtitle: {
    marginBottom: Spacing["3xl"],
  },
  themesContainer: {
    gap: Spacing.md,
  },
  themeCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  themeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  swatches: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  swatch: {
    width: 40,
    height: 40,
    borderRadius: 8,
  },
  footer: {
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: Spacing.lg,
  },
  button: {
    width: "100%",
  },
});
