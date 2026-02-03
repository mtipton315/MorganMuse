import React, { useState } from "react";
import {
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from "react-native";
import { Feather } from "@expo/vector-icons";

import { AppText } from "@/components/AppText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Typography } from "@/constants/theme";

interface AppInputProps extends TextInputProps {
  label?: string;
  error?: string;
  icon?: keyof typeof Feather.glyphMap;
  containerStyle?: ViewStyle;
  rightElement?: React.ReactNode;
}

export function AppInput({
  label,
  error,
  icon,
  containerStyle,
  rightElement,
  style,
  multiline,
  numberOfLines,
  ...props
}: AppInputProps) {
  const { theme } = useTheme();
  const [isFocused, setIsFocused] = useState(false);

  const isMultiline = multiline || (numberOfLines && numberOfLines > 1);

  return (
    <View style={containerStyle}>
      {label ? (
        <AppText type="caption" color="secondary" style={styles.label}>
          {label}
        </AppText>
      ) : null}
      <View
        style={[
          styles.inputContainer,
          {
            borderColor: error
              ? theme.warning
              : isFocused
                ? theme.primary
                : theme.divider,
            backgroundColor: theme.card,
          },
          isMultiline ? {
            height: undefined,
            minHeight: Spacing.inputHeight * (numberOfLines || 3),
            alignItems: "flex-start" as const,
            paddingVertical: Spacing.md,
          } : null,
        ]}
      >
        {icon ? (
          <Feather
            name={icon}
            size={20}
            color={theme.textSecondary}
            style={styles.icon}
          />
        ) : null}
        <TextInput
          style={[
            styles.input,
            {
              color: theme.textPrimary,
            },
            isMultiline ? {
              textAlignVertical: "top" as const,
              paddingTop: 0,
            } : null,
            style,
          ]}
          placeholderTextColor={theme.textSecondary}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          multiline={multiline}
          numberOfLines={numberOfLines}
          {...props}
        />
        {rightElement ? rightElement : null}
      </View>
      {error ? (
        <AppText type="caption" color="warning" style={styles.error}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    marginBottom: Spacing.xs,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    height: Spacing.inputHeight,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
  },
  icon: {
    marginRight: Spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: Typography.body.fontSize,
    fontFamily: "Inter_400Regular",
  },
  error: {
    marginTop: Spacing.xs,
  },
});
