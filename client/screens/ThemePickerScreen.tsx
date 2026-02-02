import React from "react";
import { StyleSheet, View, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, Themes, ThemeName, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const themeOptions: { name: ThemeName; displayName: string }[] = [
  { name: "midnight", displayName: "Midnight Mode" },
  { name: "rose", displayName: "Rosé Mode" },
  { name: "maison", displayName: "Maison Mode" },
];

export default function ThemePickerScreen() {
  const { theme, themeName, setThemeName } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<NavigationProp>();

  const selectTheme = (name: ThemeName) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setThemeName(name);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View
        style={[
          styles.content,
          { paddingTop: headerHeight + Spacing.lg },
        ]}
      >
        <AppText type="titleLarge" style={styles.title}>
          Choose Theme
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
    marginBottom: Spacing.xl,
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
});
