import React from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  withTiming,
  Easing,
} from "react-native-reanimated";

import { AppText } from "@/components/AppText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

interface MacroProgressRowProps {
  label: string;
  consumed: number;
  target: number;
  unit?: string;
  color?: string;
}

export function MacroProgressRow({
  label,
  consumed,
  target,
  unit = "g",
  color,
}: MacroProgressRowProps) {
  const { theme } = useTheme();
  const remaining = target - consumed;
  const progress = target > 0 ? Math.min(consumed / target, 1) : 0;
  const progressColor = color || theme.primary;

  const animatedWidth = useAnimatedStyle(() => ({
    width: withTiming(`${progress * 100}%`, {
      duration: 600,
      easing: Easing.out(Easing.cubic),
    }),
  }));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <AppText type="bodyMedium">{label}</AppText>
        <View style={styles.values}>
          <AppText type="body">
            {Math.round(consumed)}
            {unit}
          </AppText>
          <AppText type="caption" color="secondary">
            {" "}
            / {target}
            {unit}
          </AppText>
        </View>
      </View>
      <View
        style={[styles.progressBackground, { backgroundColor: theme.divider }]}
      >
        <Animated.View
          style={[
            styles.progressFill,
            { backgroundColor: progressColor },
            animatedWidth,
          ]}
        />
      </View>
      <View style={styles.footer}>
        {remaining >= 0 ? (
          <AppText type="caption" color="secondary">
            {Math.round(remaining)}
            {unit} remaining
          </AppText>
        ) : (
          <AppText type="caption" color="warning">
            Over by {Math.abs(Math.round(remaining))}
            {unit}
          </AppText>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  values: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  progressBackground: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  footer: {
    marginTop: Spacing.xs,
  },
});
