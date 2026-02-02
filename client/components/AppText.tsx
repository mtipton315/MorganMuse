import React from "react";
import { Text, TextProps, StyleSheet } from "react-native";
import { useTheme } from "@/hooks/useTheme";
import { Typography } from "@/constants/theme";

type TextType =
  | "titleLarge"
  | "sectionTitle"
  | "body"
  | "bodyMedium"
  | "caption"
  | "micro"
  | "button"
  | "h1"
  | "h2"
  | "h3"
  | "h4";

interface AppTextProps extends TextProps {
  type?: TextType;
  color?: "primary" | "secondary" | "success" | "warning" | "link";
}

export function AppText({
  type = "body",
  color,
  style,
  children,
  ...props
}: AppTextProps) {
  const { theme } = useTheme();

  const getColor = () => {
    if (color === "primary") return theme.textPrimary;
    if (color === "secondary") return theme.textSecondary;
    if (color === "success") return theme.success;
    if (color === "warning") return theme.warning;
    if (color === "link") return theme.link;
    return theme.textPrimary;
  };

  const getTypeStyle = () => {
    switch (type) {
      case "titleLarge":
        return Typography.titleLarge;
      case "sectionTitle":
        return Typography.sectionTitle;
      case "bodyMedium":
        return Typography.bodyMedium;
      case "caption":
        return Typography.caption;
      case "micro":
        return Typography.micro;
      case "button":
        return Typography.button;
      case "h1":
        return Typography.h1;
      case "h2":
        return Typography.h2;
      case "h3":
        return Typography.h3;
      case "h4":
        return Typography.h4;
      default:
        return Typography.body;
    }
  };

  return (
    <Text style={[{ color: getColor() }, getTypeStyle(), style]} {...props}>
      {children}
    </Text>
  );
}
