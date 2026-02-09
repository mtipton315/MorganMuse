import React from "react";
import { StyleSheet, View, ViewStyle } from "react-native";

import { AppText } from "@/components/AppText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

type BadgeVariant = "label" | "community" | "api" | "common" | "manual";

interface BadgeProps {
  variant: BadgeVariant | string | undefined;
  style?: ViewStyle;
}

const badgeConfig: Record<
  BadgeVariant,
  { label: string; bgOpacity: number }
> = {
  label: { label: "Label Verified", bgOpacity: 0.15 },
  community: { label: "Community", bgOpacity: 0.15 },
  api: { label: "API", bgOpacity: 0.15 },
  common: { label: "Common", bgOpacity: 0.15 },
  manual: { label: "Manual", bgOpacity: 0.15 },
};

export function Badge({ variant, style }: BadgeProps) {
  const { theme } = useTheme();
  const safeVariant = (variant && variant in badgeConfig ? variant : "common") as BadgeVariant;
  const config = badgeConfig[safeVariant];

  const getBadgeColor = () => {
    switch (variant) {
      case "label":
        return theme.success;
      case "community":
        return theme.secondary;
      case "api":
        return theme.primary;
      case "common":
        return theme.textSecondary;
      case "manual":
        return theme.warning;
      default:
        return theme.textSecondary;
    }
  };

  const color = getBadgeColor();

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: color + "26",
        },
        style,
      ]}
    >
      <AppText type="micro" style={{ color }}>
        {config.label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
  },
});
