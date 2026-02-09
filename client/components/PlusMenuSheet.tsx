import React, { useState } from "react";
import { StyleSheet, View, Modal, Pressable, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { AppText } from "@/components/AppText";
import { AddWaterModal } from "@/components/AddWaterModal";
import { useTheme } from "@/hooks/useTheme";
import { useApp } from "@/contexts/AppContext";
import { useDate, getDefaultMealType } from "@/contexts/DateContext";
import { WaterStorage, FoodStorage } from "@/lib/storage";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface PlusMenuSheetProps {
  visible: boolean;
  onClose: () => void;
  onWaterAdded?: () => void;
}

interface GridActionProps {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
  color?: string;
}

function GridAction({ icon, label, onPress, color }: GridActionProps) {
  const { theme } = useTheme();

  const handlePress = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress();
  };

  return (
    <Pressable style={styles.gridItem} onPress={handlePress}>
      <View
        style={[
          styles.gridIconContainer,
          { backgroundColor: (color || theme.primary) + "15" },
        ]}
      >
        <Feather name={icon} size={24} color={color || theme.primary} />
      </View>
      <AppText type="bodyMedium" style={styles.gridLabel}>
        {label}
      </AppText>
    </Pressable>
  );
}

interface SecondaryRowProps {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
}

function SecondaryRow({ icon, label, onPress }: SecondaryRowProps) {
  const { theme } = useTheme();

  const handlePress = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress();
  };

  return (
    <Pressable
      style={[styles.secondaryRow, { borderBottomColor: theme.divider }]}
      onPress={handlePress}
    >
      <Feather name={icon} size={20} color={theme.textSecondary} />
      <AppText type="body" style={styles.secondaryLabel}>
        {label}
      </AppText>
      <Feather name="chevron-right" size={18} color={theme.textSecondary} />
    </Pressable>
  );
}

export function PlusMenuSheet({ visible, onClose, onWaterAdded }: PlusMenuSheetProps) {
  const { theme } = useTheme();
  const { settings } = useApp();
  const { selectedDateStr } = useDate();
  const navigation = useNavigation<NavigationProp>();
  const [showWaterModal, setShowWaterModal] = useState(false);

  const handleLogFood = () => {
    onClose();
    navigation.navigate("FoodSearch", {
      mealType: getDefaultMealType(),
      date: selectedDateStr,
    });
  };

  const handleScanLabel = () => {
    onClose();
    navigation.navigate("ScanLabel", {
      mealType: getDefaultMealType(),
      date: selectedDateStr,
    });
  };

  const handleVoiceLog = () => {
    onClose();
    navigation.navigate("VoiceDraft");
  };

  const handleLogWorkout = () => {
    onClose();
    navigation.navigate("AddWorkout");
  };

  const handleLogMeal = () => {
    onClose();
    navigation.navigate("Meals");
  };

  const handleCopyYesterday = async () => {
    onClose();
    try {
      const copied = await FoodStorage.copyYesterday();
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(
          copied.length > 0
            ? Haptics.NotificationFeedbackType.Success
            : Haptics.NotificationFeedbackType.Warning
        );
      }
    } catch (error) {
      console.error("Copy yesterday error:", error);
    }
  };

  const handleStartFast = () => {
    onClose();
    navigation.navigate("Fasting");
  };

  const handleLogWater = () => {
    onClose();
    setShowWaterModal(true);
  };

  const handleAddWater = async (amountOz: number) => {
    await WaterStorage.add(amountOz, selectedDateStr);
    onWaterAdded?.();
  };

  return (
    <>
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <View style={[styles.sheet, { backgroundColor: theme.card }]}>
          <View style={styles.handle} />

          <View style={styles.gridContainer}>
            <View style={styles.gridRow}>
              <GridAction
                icon="plus-circle"
                label="Log Food"
                onPress={handleLogFood}
              />
              <GridAction
                icon="camera"
                label="Scan Label"
                onPress={handleScanLabel}
              />
            </View>
            <View style={styles.gridRow}>
              <GridAction
                icon="mic"
                label="Voice Log"
                onPress={handleVoiceLog}
              />
              <GridAction
                icon="activity"
                label="Log Workout"
                onPress={handleLogWorkout}
                color={theme.secondary}
              />
            </View>
          </View>

          <View style={styles.secondaryContainer}>
            <SecondaryRow
              icon="layers"
              label="Log Meal"
              onPress={handleLogMeal}
            />
            <SecondaryRow
              icon="copy"
              label="Copy Yesterday"
              onPress={handleCopyYesterday}
            />
            <SecondaryRow
              icon="clock"
              label="Start Fast"
              onPress={handleStartFast}
            />
            {settings.waterTrackingEnabled ? (
              <SecondaryRow
                icon="droplet"
                label="Log water"
                onPress={handleLogWater}
              />
            ) : null}
          </View>
        </View>
      </Pressable>
    </Modal>

    <AddWaterModal
      visible={showWaterModal}
      onClose={() => setShowWaterModal(false)}
      onAdd={handleAddWater}
    />
  </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing["4xl"],
    paddingHorizontal: Spacing.xl,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: "#D0D0D0",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: Spacing.xl,
  },
  gridContainer: {
    marginBottom: Spacing.xl,
  },
  gridRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: Spacing.lg,
  },
  gridItem: {
    alignItems: "center",
    width: "45%",
  },
  gridIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },
  gridLabel: {
    textAlign: "center",
  },
  secondaryContainer: {
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.08)",
    paddingTop: Spacing.md,
  },
  secondaryRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  secondaryLabel: {
    flex: 1,
    marginLeft: Spacing.md,
  },
});
