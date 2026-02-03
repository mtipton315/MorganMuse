import React from "react";
import { StyleSheet, Pressable, ViewStyle, StyleProp } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  WithSpringConfig,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Typography } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";

interface AppButtonProps {
  onPress?: () => void;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "ghost";
  size?: "small" | "medium" | "large";
  icon?: keyof typeof Feather.glyphMap;
  iconPosition?: "left" | "right";
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  haptic?: boolean;
  testID?: string;
}

const springConfig: WithSpringConfig = {
  damping: 15,
  mass: 0.3,
  stiffness: 150,
  overshootClamping: true,
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function AppButton({
  onPress,
  children,
  variant = "primary",
  size = "medium",
  icon,
  iconPosition = "left",
  style,
  disabled = false,
  haptic = true,
  testID,
}: AppButtonProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (!disabled) {
      scale.value = withSpring(0.97, springConfig);
    }
  };

  const handlePressOut = () => {
    if (!disabled) {
      scale.value = withSpring(1, springConfig);
    }
  };

  const handlePress = () => {
    if (haptic) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress?.();
  };

  const getBackgroundColor = () => {
    if (disabled) return theme.divider;
    if (variant === "primary") return theme.primary;
    if (variant === "secondary") return "transparent";
    return "transparent";
  };

  const getBorderColor = () => {
    if (variant === "secondary") return theme.primary;
    return "transparent";
  };

  const getTextColor = () => {
    if (disabled) return theme.textSecondary;
    if (variant === "primary") return theme.buttonText;
    return theme.primary;
  };

  const getHeight = () => {
    if (size === "small") return 36;
    if (size === "large") return 56;
    return Spacing.buttonHeight;
  };

  const getPadding = () => {
    if (size === "small") return Spacing.md;
    if (size === "large") return Spacing.xl;
    return Spacing.lg;
  };

  const iconSize = size === "small" ? 16 : size === "large" ? 22 : 18;

  return (
    <AnimatedPressable
      onPress={disabled ? undefined : handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      accessibilityState={{ disabled }}
      testID={testID}
      style={[
        styles.button,
        {
          backgroundColor: getBackgroundColor(),
          borderColor: getBorderColor(),
          borderWidth: variant === "secondary" ? 1.5 : 0,
          height: getHeight(),
          paddingHorizontal: getPadding(),
        },
        animatedStyle,
        style,
      ]}
    >
      {icon && iconPosition === "left" ? (
        <Feather
          name={icon}
          size={iconSize}
          color={getTextColor()}
          style={styles.iconLeft}
        />
      ) : null}
      <AppText
        type="button"
        style={[styles.buttonText, { color: getTextColor() }]}
      >
        {children}
      </AppText>
      {icon && iconPosition === "right" ? (
        <Feather
          name={icon}
          size={iconSize}
          color={getTextColor()}
          style={styles.iconRight}
        />
      ) : null}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  buttonText: {
    textAlign: "center",
  },
  iconLeft: {
    marginRight: Spacing.sm,
  },
  iconRight: {
    marginLeft: Spacing.sm,
  },
});
