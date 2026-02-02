import React from "react";
import { StyleSheet, View, Pressable, Switch, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing } from "@/constants/theme";

interface ListRowProps {
  label: string;
  subtitle?: string;
  icon?: keyof typeof Feather.glyphMap;
  onPress?: () => void;
  rightElement?: React.ReactNode;
  showChevron?: boolean;
  toggle?: {
    value: boolean;
    onValueChange: (value: boolean) => void;
  };
}

export function ListRow({
  label,
  subtitle,
  icon,
  onPress,
  rightElement,
  showChevron = false,
  toggle,
}: ListRowProps) {
  const { theme } = useTheme();

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.();
  };

  const handleToggle = (value: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggle?.onValueChange(value);
  };

  const content = (
    <View style={[styles.container, { borderBottomColor: theme.divider }]}>
      {icon ? (
        <View
          style={[
            styles.iconContainer,
            { backgroundColor: theme.primary + "15" },
          ]}
        >
          <Feather name={icon} size={18} color={theme.primary} />
        </View>
      ) : null}
      <View style={styles.content}>
        <AppText type="body">{label}</AppText>
        {subtitle ? (
          <AppText type="caption" color="secondary">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {rightElement}
      {toggle ? (
        <Switch
          value={toggle.value}
          onValueChange={handleToggle}
          trackColor={{ false: theme.divider, true: theme.primary }}
          thumbColor={Platform.OS === "android" ? (toggle.value ? theme.card : theme.textSecondary) : undefined}
          ios_backgroundColor={theme.divider}
        />
      ) : null}
      {showChevron && !toggle ? (
        <Feather
          name="chevron-right"
          size={20}
          color={theme.textSecondary}
        />
      ) : null}
    </View>
  );

  if (onPress && !toggle) {
    return (
      <Pressable
        onPress={handlePress}
        style={({ pressed }) => [
          { backgroundColor: pressed ? theme.divider + "50" : "transparent" },
        ]}
      >
        {content}
      </Pressable>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    height: 56,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  content: {
    flex: 1,
    justifyContent: "center",
  },
});
