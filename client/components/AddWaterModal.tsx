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

const PRESET_AMOUNTS = [8, 12, 16, 24];

export function AddWaterModal({ visible, onClose, onAdd }: AddWaterModalProps) {
  const { theme } = useTheme();
  const [showCustom, setShowCustom] = useState(false);
  const [customAmount, setCustomAmount] = useState("");

  const handlePresetAdd = (oz: number) => {
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    onAdd(oz);
    onClose();
  };

  const handleCustomAdd = () => {
    const oz = parseFloat(customAmount);
    if (isNaN(oz) || oz <= 0) return;

    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    onAdd(oz);
    setCustomAmount("");
    setShowCustom(false);
    onClose();
  };

  const handleClose = () => {
    setCustomAmount("");
    setShowCustom(false);
    onClose();
  };

  const isCustomValid = parseFloat(customAmount) > 0;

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

          {showCustom ? (
            <>
              <AppInput
                value={customAmount}
                onChangeText={setCustomAmount}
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
                  onPress={() => setShowCustom(false)}
                  style={styles.button}
                >
                  Back
                </AppButton>
                <AppButton
                  onPress={handleCustomAdd}
                  disabled={!isCustomValid}
                  style={styles.button}
                >
                  Add
                </AppButton>
              </View>
            </>
          ) : (
            <>
              <View style={styles.presetRow}>
                {[8, 12, 16].map((oz) => (
                  <Pressable
                    key={oz}
                    style={[styles.presetButton, { backgroundColor: theme.primary }]}
                    onPress={() => handlePresetAdd(oz)}
                    testID={`water-preset-${oz}`}
                  >
                    <AppText type="bodyMedium" style={{ color: theme.buttonText }}>
                      {oz} oz
                    </AppText>
                  </Pressable>
                ))}
              </View>
              <View style={styles.presetRow}>
                <Pressable
                  style={[styles.presetButton, { backgroundColor: theme.primary }]}
                  onPress={() => handlePresetAdd(24)}
                  testID="water-preset-24"
                >
                  <AppText type="bodyMedium" style={{ color: theme.buttonText }}>
                    24 oz
                  </AppText>
                </Pressable>
                <Pressable
                  style={[styles.presetButton, { borderWidth: 1, borderColor: theme.primary }]}
                  onPress={() => setShowCustom(true)}
                >
                  <AppText type="bodyMedium" style={{ color: theme.primary }}>
                    Custom
                  </AppText>
                </Pressable>
              </View>

              <AppButton
                variant="ghost"
                onPress={handleClose}
              >
                Cancel
              </AppButton>
            </>
          )}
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
  presetRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  presetButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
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
