import React from "react";
import { StyleSheet, View, Pressable, ScrollView } from "react-native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { useTheme } from "@/hooks/useTheme";
import {
  Spacing,
  Themes,
  ThemeName,
  ThemeColors,
  BorderRadius,
} from "@/constants/theme";

const themeOptions: { name: ThemeName; displayName: string; tagline: string }[] = [
  { name: "midnight", displayName: "Midnight", tagline: "Clean and focused" },
  { name: "rose", displayName: "Ros\u00e9", tagline: "Soft and warm" },
  { name: "maison", displayName: "Maison", tagline: "Elegant neutrals" },
];

function ThemePreviewCard({
  optionTheme,
  isSelected,
  displayName,
  tagline,
  onPress,
}: {
  optionTheme: ThemeColors;
  isSelected: boolean;
  displayName: string;
  tagline: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.themeCard,
        {
          backgroundColor: optionTheme.background,
          borderColor: isSelected ? optionTheme.primary : optionTheme.divider,
          borderWidth: isSelected ? 2.5 : 1,
        },
      ]}
    >
      <View style={styles.themeHeader}>
        <View>
          <AppText
            type="bodyMedium"
            style={{ color: optionTheme.textPrimary, fontSize: 17, fontWeight: "600" }}
          >
            {displayName}
          </AppText>
          <AppText
            type="caption"
            style={{ color: optionTheme.textSecondary, marginTop: 2 }}
          >
            {tagline}
          </AppText>
        </View>
        {isSelected ? (
          <View
            style={[
              styles.checkCircle,
              { backgroundColor: optionTheme.primary },
            ]}
          >
            <Feather name="check" size={14} color={optionTheme.buttonText} />
          </View>
        ) : (
          <View
            style={[
              styles.checkCircle,
              {
                backgroundColor: "transparent",
                borderWidth: 1.5,
                borderColor: optionTheme.divider,
              },
            ]}
          />
        )}
      </View>

      <View
        style={[
          styles.previewContainer,
          { backgroundColor: optionTheme.card, borderColor: optionTheme.divider },
        ]}
      >
        <View style={styles.previewTopRow}>
          <View
            style={[
              styles.previewAvatar,
              { backgroundColor: optionTheme.primary + "20" },
            ]}
          >
            <AppText style={{ color: optionTheme.primary, fontSize: 11, fontWeight: "700" }}>
              JD
            </AppText>
          </View>
          <View style={styles.previewTextBlock}>
            <View
              style={[
                styles.previewTextLine,
                { backgroundColor: optionTheme.textPrimary, width: 80 },
              ]}
            />
            <View
              style={[
                styles.previewTextLineSmall,
                { backgroundColor: optionTheme.textSecondary + "60", width: 50 },
              ]}
            />
          </View>
        </View>

        <View style={styles.previewMacroRow}>
          {[
            { label: "P", color: optionTheme.primary, width: "70%" },
            { label: "C", color: optionTheme.secondary, width: "45%" },
            { label: "F", color: optionTheme.accent, width: "60%" },
          ].map((macro) => (
            <View key={macro.label} style={styles.previewMacroItem}>
              <AppText
                style={{
                  color: optionTheme.textSecondary,
                  fontSize: 9,
                  fontWeight: "600",
                }}
              >
                {macro.label}
              </AppText>
              <View
                style={[
                  styles.previewBar,
                  { backgroundColor: optionTheme.divider },
                ]}
              >
                <View
                  style={[
                    styles.previewBarFill,
                    {
                      backgroundColor: macro.color,
                      width: macro.width as any,
                    },
                  ]}
                />
              </View>
            </View>
          ))}
        </View>

        <View style={styles.previewButtonRow}>
          <View
            style={[
              styles.previewButton,
              { backgroundColor: optionTheme.primary },
            ]}
          >
            <AppText
              style={{
                color: optionTheme.buttonText,
                fontSize: 9,
                fontWeight: "600",
              }}
            >
              Log Food
            </AppText>
          </View>
          <View
            style={[
              styles.previewButtonOutline,
              { borderColor: optionTheme.divider },
            ]}
          >
            <AppText
              style={{
                color: optionTheme.textSecondary,
                fontSize: 9,
                fontWeight: "600",
              }}
            >
              Scan
            </AppText>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

export default function ThemePickerScreen() {
  const { theme, themeName, setThemeName } = useTheme();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();

  const selectTheme = (name: ThemeName) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setThemeName(name);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: headerHeight + Spacing.lg,
          paddingBottom: insets.bottom + Spacing.xl,
        },
      ]}
    >
      <AppText type="titleLarge" style={styles.title}>
        Choose Theme
      </AppText>
      <AppText type="body" color="secondary" style={styles.subtitle}>
        Pick the look that feels right for you
      </AppText>

      <View style={styles.themesContainer}>
        {themeOptions.map((option) => {
          const optionTheme = Themes[option.name];
          const isSelected = themeName === option.name;
          return (
            <ThemePreviewCard
              key={option.name}
              optionTheme={optionTheme}
              isSelected={isSelected}
              displayName={option.displayName}
              tagline={option.tagline}
              onPress={() => selectTheme(option.name)}
            />
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.screenPadding,
  },
  title: {
    marginBottom: Spacing.xs,
  },
  subtitle: {
    marginBottom: Spacing.xl,
  },
  themesContainer: {
    gap: Spacing.lg,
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
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  previewContainer: {
    borderRadius: BorderRadius.sm,
    padding: Spacing.md,
    borderWidth: 1,
  },
  previewTopRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  previewAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  previewTextBlock: {
    marginLeft: Spacing.sm,
  },
  previewTextLine: {
    height: 8,
    borderRadius: 4,
    marginBottom: 4,
    opacity: 0.7,
  },
  previewTextLineSmall: {
    height: 6,
    borderRadius: 3,
    opacity: 0.4,
  },
  previewMacroRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  previewMacroItem: {
    flex: 1,
    gap: 3,
  },
  previewBar: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  previewBarFill: {
    height: "100%",
    borderRadius: 3,
  },
  previewButtonRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  previewButton: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 6,
    alignItems: "center",
  },
  previewButtonOutline: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 6,
    alignItems: "center",
    borderWidth: 1,
  },
});
