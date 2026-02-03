import React, { useState, useEffect } from "react";
import { StyleSheet, View, Modal, Pressable, Platform } from "react-native";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { AppInput } from "@/components/AppInput";
import { AppButton } from "@/components/AppButton";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

interface EditWaterModalProps {
  visible: boolean;
  currentTotal: number;
  onClose: () => void;
  onSave: (newTotal: number) => void;
}

export function EditWaterModal({
  visible,
  currentTotal,
  onClose,
  onSave,
}: EditWaterModalProps) {
  const { theme } = useTheme();
  const [amount, setAmount] = useState(currentTotal.toString());

  useEffect(() => {
    if (visible) {
      setAmount(currentTotal.toString());
    }
  }, [visible, currentTotal]);

  const handleSave = () => {
    const oz = parseFloat(amount);
    if (isNaN(oz) || oz < 0) return;

    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    onSave(oz);
    onClose();
  };

  const handleClose = () => {
    setAmount(currentTotal.toString());
    onClose();
  };

  const handleQuickAdjust = (delta: number) => {
    const current = parseFloat(amount) || 0;
    const newAmount = Math.max(0, current + delta);
    setAmount(newAmount.toString());
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <Pressable style={styles.overlay} onPress={handleClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: theme.card }]}
          onPress={(e) => e.stopPropagation()}
        >
          <AppText type="h3" style={styles.title}>
            Edit water total
          </AppText>

          <AppText type="caption" color="secondary" style={styles.subtitle}>
            Adjust your water intake for today
          </AppText>

          <View style={styles.quickAdjust}>
            <Pressable
              style={[styles.adjustButton, { backgroundColor: theme.warning + "20" }]}
              onPress={() => handleQuickAdjust(-8)}
            >
              <AppText type="bodyMedium" style={{ color: theme.warning }}>
                -8 oz
              </AppText>
            </Pressable>
            <Pressable
              style={[styles.adjustButton, { backgroundColor: theme.warning + "20" }]}
              onPress={() => handleQuickAdjust(-4)}
            >
              <AppText type="bodyMedium" style={{ color: theme.warning }}>
                -4 oz
              </AppText>
            </Pressable>
            <Pressable
              style={[styles.adjustButton, { backgroundColor: theme.success + "20" }]}
              onPress={() => handleQuickAdjust(4)}
            >
              <AppText type="bodyMedium" style={{ color: theme.success }}>
                +4 oz
              </AppText>
            </Pressable>
            <Pressable
              style={[styles.adjustButton, { backgroundColor: theme.success + "20" }]}
              onPress={() => handleQuickAdjust(8)}
            >
              <AppText type="bodyMedium" style={{ color: theme.success }}>
                +8 oz
              </AppText>
            </Pressable>
          </View>

          <AppInput
            label="Total water (oz)"
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
            containerStyle={styles.input}
          />

          <View style={styles.buttons}>
            <AppButton
              variant="secondary"
              onPress={handleClose}
              style={styles.button}
            >
              Cancel
            </AppButton>
            <AppButton
              onPress={handleSave}
              style={styles.button}
            >
              Save
            </AppButton>
          </View>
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
    maxWidth: 340,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
  },
  title: {
    textAlign: "center",
    marginBottom: Spacing.xs,
  },
  subtitle: {
    textAlign: "center",
    marginBottom: Spacing.lg,
  },
  quickAdjust: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  adjustButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    marginBottom: Spacing.lg,
  },
  buttons: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  button: {
    flex: 1,
  },
});
