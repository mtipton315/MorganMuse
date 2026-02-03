import React from "react";
import { StyleSheet, View, Modal, Pressable, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

interface FoodActionSheetProps {
  visible: boolean;
  onClose: () => void;
  onSearchFoods: () => void;
  onScanLabel: () => void;
  onCreateCustomFood: () => void;
}

interface ActionRowProps {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
}

function ActionRow({ icon, label, onPress }: ActionRowProps) {
  const { theme } = useTheme();

  const handlePress = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress();
  };

  return (
    <Pressable
      style={({ pressed }) => [
        styles.actionRow,
        { backgroundColor: pressed ? theme.divider : "transparent" },
      ]}
      onPress={handlePress}
    >
      <View style={[styles.iconContainer, { backgroundColor: theme.primary + "15" }]}>
        <Feather name={icon} size={20} color={theme.primary} />
      </View>
      <AppText type="body" style={styles.actionLabel}>
        {label}
      </AppText>
      <Feather name="chevron-right" size={18} color={theme.textSecondary} />
    </Pressable>
  );
}

export function FoodActionSheet({
  visible,
  onClose,
  onSearchFoods,
  onScanLabel,
  onCreateCustomFood,
}: FoodActionSheetProps) {
  const { theme } = useTheme();

  const handleSearchFoods = () => {
    onClose();
    onSearchFoods();
  };

  const handleScanLabel = () => {
    onClose();
    onScanLabel();
  };

  const handleCreateCustomFood = () => {
    onClose();
    onCreateCustomFood();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: theme.card }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.header}>
            <AppText type="h3">Add Food</AppText>
          </View>

          <ActionRow
            icon="search"
            label="Search Foods"
            onPress={handleSearchFoods}
          />
          <ActionRow
            icon="camera"
            label="Scan Label"
            onPress={handleScanLabel}
          />
          <ActionRow
            icon="plus-circle"
            label="Create Custom Food"
            onPress={handleCreateCustomFood}
          />

          <Pressable
            style={[styles.cancelButton, { backgroundColor: theme.divider }]}
            onPress={onClose}
          >
            <AppText type="bodyMedium">Cancel</AppText>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.xl,
  },
  sheet: {
    width: "100%",
    maxWidth: 320,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
  },
  header: {
    marginBottom: Spacing.lg,
    alignItems: "center",
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xs,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  actionLabel: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  cancelButton: {
    marginTop: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: "center",
  },
});
