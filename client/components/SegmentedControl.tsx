import React, { useState, useCallback } from "react";
import { StyleSheet, View, Pressable, LayoutChangeEvent } from "react-native";
import Animated, {
  useAnimatedStyle,
  withTiming,
  Easing,
  useSharedValue,
  runOnJS,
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

const CONTAINER_PADDING = 3;

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const { theme } = useTheme();
  const selectedIndex = options.findIndex((opt) => opt.value === value);
  
  const [containerWidth, setContainerWidth] = useState(0);
  
  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    const { width } = event.nativeEvent.layout;
    setContainerWidth(width);
  }, []);

  const handlePress = (newValue: T) => {
    if (newValue !== value) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onChange(newValue);
    }
  };

  const innerWidth = containerWidth - (CONTAINER_PADDING * 2);
  const segmentWidth = innerWidth / options.length;
  const pillOffset = CONTAINER_PADDING + (selectedIndex * segmentWidth);

  const indicatorStyle = useAnimatedStyle(() => {
    if (containerWidth === 0) {
      return { opacity: 0 };
    }
    
    return {
      opacity: 1,
      width: segmentWidth,
      transform: [
        {
          translateX: withTiming(pillOffset, {
            duration: 200,
            easing: Easing.out(Easing.cubic),
          }),
        },
      ],
    };
  }, [containerWidth, selectedIndex, segmentWidth, pillOffset]);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.divider },
      ]}
      onLayout={handleLayout}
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
    padding: CONTAINER_PADDING,
    position: "relative",
  },
  indicator: {
    position: "absolute",
    top: CONTAINER_PADDING,
    bottom: CONTAINER_PADDING,
    left: 0,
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
