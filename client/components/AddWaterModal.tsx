import React, { useState } from "react";
import { StyleSheet, View, Modal, Pressable, Platform } from "react-native";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { AppInput } from "@/components/AppInput";
import { AppButton } from "@/components/AppButton";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

interface AddWaterModalProps {
  visible: boolean;
  onClose: () => void;
  onAdd: (amountOz: number) => void;
}

export function AddWaterModal({ visible, onClose, onAdd }: AddWaterModalProps) {
  const { theme } = useTheme();
  const [amount, setAmount] = useState("");

  const handleAdd = () => {
    const oz = parseFloat(amount);
    if (isNaN(oz) || oz <= 0) return;

    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    onAdd(oz);
    setAmount("");
    onClose();
  };

  const handleClose = () => {
    setAmount("");
    onClose();
  };

  const isValid = parseFloat(amount) > 0;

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
            Add water
          </AppText>

          <AppInput
            value={amount}
            onChangeText={setAmount}
            placeholder="Enter amount"
            keyboardType="numeric"
            containerStyle={styles.input}
            autoFocus
          />

          <AppText type="caption" color="secondary" style={styles.unit}>
            oz
          </AppText>

          <View style={styles.buttons}>
            <AppButton
              variant="secondary"
              onPress={handleClose}
              style={styles.button}
            >
              Cancel
            </AppButton>
            <AppButton
              onPress={handleAdd}
              disabled={!isValid}
              style={styles.button}
            >
              Add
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
    maxWidth: 320,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
  },
  title: {
    textAlign: "center",
    marginBottom: Spacing.lg,
  },
  input: {
    marginBottom: Spacing.xs,
  },
  unit: {
    textAlign: "right",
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
