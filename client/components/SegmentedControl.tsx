import React from "react";
import { StyleSheet, View, Pressable } from "react-native";
import Animated, {
  useAnimatedStyle,
  withTiming,
  Easing,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

interface SegmentedControlProps<T extends string> {
  options: { label: string; value: T }[];
  value: T;
  onChange: (value: T) => void;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const { theme } = useTheme();
  const selectedIndex = options.findIndex((opt) => opt.value === value);

  const handlePress = (newValue: T) => {
    if (newValue !== value) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onChange(newValue);
    }
  };

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: withTiming(selectedIndex * (100 / options.length), {
          duration: 200,
          easing: Easing.out(Easing.cubic),
        }),
      },
    ],
    width: `${100 / options.length}%`,
  }));

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.divider },
      ]}
    >
      <Animated.View
        style={[
          styles.indicator,
          { backgroundColor: theme.card },
          indicatorStyle,
        ]}
      />
      {options.map((option) => (
        <Pressable
          key={option.value}
          style={styles.option}
          onPress={() => handlePress(option.value)}
        >
          <AppText
            type="caption"
            style={{
              color:
                value === option.value
                  ? theme.textPrimary
                  : theme.textSecondary,
              fontWeight: value === option.value ? "600" : "400",
            }}
          >
            {option.label}
          </AppText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    height: 36,
    borderRadius: BorderRadius.xs,
    padding: 3,
    position: "relative",
  },
  indicator: {
    position: "absolute",
    top: 3,
    bottom: 3,
    left: 3,
    borderRadius: BorderRadius.xs - 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  option: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
});
