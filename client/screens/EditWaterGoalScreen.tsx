import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppButton } from "@/components/AppButton";
import { AppInput } from "@/components/AppInput";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { useApp } from "@/contexts/AppContext";
import { Spacing } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const COMMON_GOALS = [64, 80, 96, 128];

export default function EditWaterGoalScreen() {
  const { theme } = useTheme();
  const { settings, updateSettings } = useApp();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<NavigationProp>();

  const [goal, setGoal] = useState(settings.waterGoalOz?.toString() || "");
  const [saving, setSaving] = useState(false);
  const [customMode, setCustomMode] = useState(
    settings.waterGoalOz ? !COMMON_GOALS.includes(settings.waterGoalOz) : false
  );

  const handleSave = async () => {
    setSaving(true);
    try {
      const goalNum = parseFloat(goal) || null;
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      updateSettings({ waterGoalOz: goalNum });
      navigation.goBack();
    } finally {
      setSaving(false);
    }
  };

  const handleClearGoal = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setGoal("");
    updateSettings({ waterGoalOz: null });
    navigation.goBack();
  };

  const handleQuickSelect = async (value: number) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setGoal(value.toString());
    setCustomMode(false);
  };

  const handleCustom = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCustomMode(true);
    if (COMMON_GOALS.includes(parseInt(goal))) {
      setGoal("");
    }
  };

  return (
    <KeyboardAwareScrollViewCompat
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: headerHeight + Spacing.lg,
          paddingBottom: insets.bottom + Spacing.xl,
        },
      ]}
    >
      <AppCard style={styles.card}>
        <AppText type="body" color="secondary" style={styles.description}>
          Set a daily water goal to track your hydration progress. This is
          optional — you can still log water without setting a goal.
        </AppText>

        <AppText type="caption" color="secondary" style={styles.hint}>
          Pick a preset or tap Custom to enter your own goal.
        </AppText>

        <View style={styles.quickButtons}>
          {[64, 80, 96].map((value) => (
            <AppButton
              key={value}
              variant={!customMode && goal === value.toString() ? "primary" : "secondary"}
              onPress={() => handleQuickSelect(value)}
              style={styles.quickButton}
            >
              {value} oz
            </AppButton>
          ))}
        </View>
        <View style={styles.quickButtons}>
          <AppButton
            variant={!customMode && goal === "128" ? "primary" : "secondary"}
            onPress={() => handleQuickSelect(128)}
            style={styles.quickButton}
          >
            128 oz
          </AppButton>
          <AppButton
            variant={customMode ? "primary" : "secondary"}
            onPress={handleCustom}
            style={styles.quickButton}
            testID="button-custom-goal"
          >
            Custom
          </AppButton>
        </View>

        {customMode ? (
          <AppInput
            label="Custom Goal (oz)"
            value={goal}
            onChangeText={setGoal}
            keyboardType="number-pad"
            placeholder="Enter your goal in oz"
            containerStyle={styles.customInput}
            testID="input-custom-goal"
          />
        ) : null}
      </AppCard>

      <View style={styles.actions}>
        <AppButton
          onPress={handleSave}
          disabled={saving}
          style={styles.saveButton}
        >
          Save Goal
        </AppButton>

        {settings.waterGoalOz ? (
          <AppButton
            variant="secondary"
            onPress={handleClearGoal}
            style={styles.clearButton}
          >
            Remove Goal
          </AppButton>
        ) : null}
      </View>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.screenPadding,
  },
  card: {
    marginBottom: Spacing.lg,
  },
  description: {
    marginBottom: Spacing.lg,
    lineHeight: 22,
  },
  input: {
    marginBottom: Spacing.sm,
  },
  hint: {
    marginBottom: Spacing.md,
  },
  quickButtons: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  quickButton: {
    flex: 1,
  },
  customInput: {
    marginTop: Spacing.md,
  },
  actions: {
    gap: Spacing.md,
  },
  saveButton: {},
  clearButton: {},
});
