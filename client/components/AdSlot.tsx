import React from "react";
import { View, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/contexts/AppContext";

interface AdSlotProps {
  position?: "bottom";
}

export function AdSlot({ position = "bottom" }: AdSlotProps) {
  const { settings } = useApp();
  const insets = useSafeAreaInsets();

  if (!settings.adsEnabled) {
    return null;
  }

  return (
    <View
      style={[
        styles.container,
        position === "bottom" && { paddingBottom: insets.bottom },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },
});
