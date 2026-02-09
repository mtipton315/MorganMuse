import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  View,
  Pressable,
  Modal,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Notifications from "expo-notifications";

import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppButton } from "@/components/AppButton";
import { AppInput } from "@/components/AppInput";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { VitaminStorage, Vitamin, VitaminReminder } from "@/lib/storage";
import { Spacing, BorderRadius } from "@/constants/theme";

const VITAMIN_COLORS = [
  "#4CAF50", "#FF9800", "#2196F3", "#9C27B0",
  "#E91E63", "#00BCD4", "#FF5722", "#607D8B",
];

const TIME_PRESETS = [
  { label: "Morning", hour: 8, minute: 0 },
  { label: "Midday", hour: 12, minute: 0 },
  { label: "Afternoon", hour: 15, minute: 0 },
  { label: "Evening", hour: 20, minute: 0 },
];

function generateReminderId(): string {
  return `rem_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function formatTime(hour: number, minute: number): string {
  const ampm = hour >= 12 ? "PM" : "AM";
  const h = hour % 12 || 12;
  const m = minute.toString().padStart(2, "0");
  return `${h}:${m} ${ampm}`;
}

async function scheduleVitaminReminder(
  vitaminName: string,
  reminder: VitaminReminder
): Promise<string | undefined> {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") {
      const { status: newStatus } = await Notifications.requestPermissionsAsync();
      if (newStatus !== "granted") return undefined;
    }

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: "Vitamin Reminder",
        body: `Time to take your ${vitaminName}`,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: reminder.hour,
        minute: reminder.minute,
      },
    });
    return id;
  } catch (error) {
    console.error("Error scheduling notification:", error);
    return undefined;
  }
}

async function cancelVitaminReminder(notificationId?: string) {
  if (!notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (error) {
    console.error("Error cancelling notification:", error);
  }
}

export default function AddVitaminScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();

  const existingVitamin = route.params?.vitamin as Vitamin | undefined;
  const isEditing = !!existingVitamin;

  const [name, setName] = useState(existingVitamin?.name || "");
  const [dosage, setDosage] = useState(existingVitamin?.dosage || "");
  const [selectedColor, setSelectedColor] = useState(
    existingVitamin?.color || VITAMIN_COLORS[0]
  );
  const [reminders, setReminders] = useState<VitaminReminder[]>(
    existingVitamin?.reminders || []
  );
  const [saving, setSaving] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [customHour, setCustomHour] = useState("8");
  const [customMinute, setCustomMinute] = useState("00");
  const [customAmPm, setCustomAmPm] = useState<"AM" | "PM">("AM");
  const [customLabel, setCustomLabel] = useState("");

  const handleAddPresetReminder = (preset: typeof TIME_PRESETS[0]) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    const already = reminders.some(
      (r) => r.hour === preset.hour && r.minute === preset.minute
    );
    if (already) return;

    setReminders((prev) => [
      ...prev,
      {
        id: generateReminderId(),
        hour: preset.hour,
        minute: preset.minute,
        label: preset.label,
        enabled: true,
      },
    ]);
  };

  const handleAddCustomReminder = () => {
    let h = parseInt(customHour, 10);
    const m = parseInt(customMinute, 10);
    if (isNaN(h) || isNaN(m) || h < 1 || h > 12 || m < 0 || m > 59) return;

    if (customAmPm === "PM" && h !== 12) h += 12;
    if (customAmPm === "AM" && h === 12) h = 0;

    const label = customLabel.trim() || formatTime(h, m);

    const already = reminders.some((r) => r.hour === h && r.minute === m);
    if (already) {
      setShowTimePicker(false);
      return;
    }

    setReminders((prev) => [
      ...prev,
      {
        id: generateReminderId(),
        hour: h,
        minute: m,
        label,
        enabled: true,
      },
    ]);
    setShowTimePicker(false);
    setCustomLabel("");
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleRemoveReminder = (id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);

    try {
      const remindersList = [...reminders];
      for (let i = 0; i < remindersList.length; i++) {
        const r = remindersList[i];
        if (r.enabled) {
          const notifId = await scheduleVitaminReminder(name.trim(), r);
          remindersList[i] = { ...r, notificationId: notifId };
        }
      }

      if (isEditing && existingVitamin) {
        for (const r of existingVitamin.reminders) {
          await cancelVitaminReminder(r.notificationId);
        }
        await VitaminStorage.update(existingVitamin.id, {
          name: name.trim(),
          dosage: dosage.trim() || undefined,
          color: selectedColor,
          reminders: remindersList,
        });
      } else {
        await VitaminStorage.save({
          name: name.trim(),
          dosage: dosage.trim() || undefined,
          color: selectedColor,
          reminders: remindersList,
        });
      }

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      navigation.goBack();
    } catch (error) {
      console.error("Error saving vitamin:", error);
    } finally {
      setSaving(false);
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
      <AppCard style={styles.formCard}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>
          Details
        </AppText>
        <AppInput
          label="Name"
          placeholder="e.g. Vitamin D, Fish Oil, Multivitamin"
          value={name}
          onChangeText={setName}
          testID="input-vitamin-name"
        />
        <View style={styles.inputSpacer} />
        <AppInput
          label="Dosage (optional)"
          placeholder="e.g. 1000mg, 2 capsules"
          value={dosage}
          onChangeText={setDosage}
          testID="input-vitamin-dosage"
        />
      </AppCard>

      <AppCard style={styles.formCard}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>
          Color
        </AppText>
        <View style={styles.colorGrid}>
          {VITAMIN_COLORS.map((color) => (
            <Pressable
              key={color}
              style={[
                styles.colorSwatch,
                { backgroundColor: color },
                selectedColor === color
                  ? { borderColor: theme.text, borderWidth: 3 }
                  : { borderColor: "transparent", borderWidth: 3 },
              ]}
              onPress={() => setSelectedColor(color)}
              testID={`color-${color}`}
            />
          ))}
        </View>
      </AppCard>

      <AppCard style={styles.formCard}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>
          Reminders
        </AppText>
        <AppText type="caption" color="secondary" style={styles.reminderHint}>
          Add reminder times to get notifications when it's time to take this
        </AppText>

        <View style={styles.presetRow}>
          {TIME_PRESETS.map((preset) => {
            const active = reminders.some(
              (r) => r.hour === preset.hour && r.minute === preset.minute
            );
            return (
              <Pressable
                key={preset.label}
                style={[
                  styles.presetChip,
                  {
                    backgroundColor: active ? selectedColor + "20" : theme.backgroundRoot,
                    borderColor: active ? selectedColor : theme.divider,
                  },
                ]}
                onPress={() => handleAddPresetReminder(preset)}
                testID={`preset-${preset.label.toLowerCase()}`}
              >
                <AppText
                  type="caption"
                  style={{ color: active ? selectedColor : theme.text }}
                >
                  {preset.label}
                </AppText>
                <AppText
                  type="micro"
                  style={{ color: active ? selectedColor : theme.textSecondary }}
                >
                  {formatTime(preset.hour, preset.minute)}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          style={[styles.addTimeButton, { borderColor: theme.divider }]}
          onPress={() => setShowTimePicker(true)}
          testID="button-custom-time"
        >
          <Feather name="plus-circle" size={18} color={theme.primary} />
          <AppText type="body" style={{ color: theme.primary, marginLeft: Spacing.sm }}>
            Custom time
          </AppText>
        </Pressable>

        {reminders.length > 0 ? (
          <View style={styles.remindersList}>
            {reminders
              .sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute))
              .map((reminder) => (
                <View
                  key={reminder.id}
                  style={[styles.reminderItem, { borderBottomColor: theme.divider }]}
                >
                  <Feather name="bell" size={16} color={selectedColor} />
                  <View style={styles.reminderItemInfo}>
                    <AppText type="body">{reminder.label}</AppText>
                    <AppText type="caption" color="secondary">
                      {formatTime(reminder.hour, reminder.minute)}
                    </AppText>
                  </View>
                  <Pressable
                    onPress={() => handleRemoveReminder(reminder.id)}
                    hitSlop={12}
                    testID={`remove-reminder-${reminder.id}`}
                  >
                    <Feather name="x-circle" size={20} color={theme.textSecondary} />
                  </Pressable>
                </View>
              ))}
          </View>
        ) : null}
      </AppCard>

      <AppButton
        onPress={handleSave}
        disabled={!name.trim() || saving}
        style={styles.saveButton}
        testID="button-save-vitamin"
      >
        {saving ? "Saving..." : isEditing ? "Update Vitamin" : "Add Vitamin"}
      </AppButton>

      <Modal
        visible={showTimePicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowTimePicker(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setShowTimePicker(false)}
        >
          <Pressable
            style={[styles.timePickerSheet, { backgroundColor: theme.card }]}
            onPress={(e) => e.stopPropagation()}
          >
            <AppText type="sectionTitle" style={styles.timePickerTitle}>
              Set Reminder Time
            </AppText>

            <AppInput
              label="Label (optional)"
              placeholder="e.g. After breakfast"
              value={customLabel}
              onChangeText={setCustomLabel}
              testID="input-reminder-label"
            />

            <View style={styles.timeInputRow}>
              <View style={styles.timeInputGroup}>
                <AppInput
                  label="Hour"
                  placeholder="8"
                  value={customHour}
                  onChangeText={(t) => setCustomHour(t.replace(/[^0-9]/g, "").slice(0, 2))}
                  keyboardType="number-pad"
                  testID="input-reminder-hour"
                />
              </View>
              <AppText type="h2" style={styles.timeColon}>
                :
              </AppText>
              <View style={styles.timeInputGroup}>
                <AppInput
                  label="Min"
                  placeholder="00"
                  value={customMinute}
                  onChangeText={(t) => setCustomMinute(t.replace(/[^0-9]/g, "").slice(0, 2))}
                  keyboardType="number-pad"
                  testID="input-reminder-minute"
                />
              </View>
              <View style={styles.ampmToggle}>
                <Pressable
                  style={[
                    styles.ampmButton,
                    {
                      backgroundColor: customAmPm === "AM" ? selectedColor : theme.backgroundRoot,
                      borderColor: customAmPm === "AM" ? selectedColor : theme.divider,
                    },
                  ]}
                  onPress={() => setCustomAmPm("AM")}
                >
                  <AppText
                    type="bodyMedium"
                    style={{ color: customAmPm === "AM" ? "#FFFFFF" : theme.text }}
                  >
                    AM
                  </AppText>
                </Pressable>
                <Pressable
                  style={[
                    styles.ampmButton,
                    {
                      backgroundColor: customAmPm === "PM" ? selectedColor : theme.backgroundRoot,
                      borderColor: customAmPm === "PM" ? selectedColor : theme.divider,
                    },
                  ]}
                  onPress={() => setCustomAmPm("PM")}
                >
                  <AppText
                    type="bodyMedium"
                    style={{ color: customAmPm === "PM" ? "#FFFFFF" : theme.text }}
                  >
                    PM
                  </AppText>
                </Pressable>
              </View>
            </View>

            <View style={styles.timePickerActions}>
              <AppButton
                variant="secondary"
                onPress={() => setShowTimePicker(false)}
                style={styles.timePickerButton}
              >
                Cancel
              </AppButton>
              <AppButton
                onPress={handleAddCustomReminder}
                style={styles.timePickerButton}
                testID="button-confirm-time"
              >
                Add
              </AppButton>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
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
  formCard: {
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  inputSpacer: {
    height: Spacing.md,
  },
  colorGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
  },
  colorSwatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  reminderHint: {
    marginBottom: Spacing.md,
  },
  presetRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  presetChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    alignItems: "center",
    minWidth: 72,
  },
  addTimeButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  remindersList: {
    marginTop: Spacing.sm,
  },
  reminderItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  reminderItemInfo: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  saveButton: {
    marginTop: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  timePickerSheet: {
    width: "90%",
    maxWidth: 360,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
  },
  timePickerTitle: {
    textAlign: "center",
    marginBottom: Spacing.lg,
  },
  timeInputRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.lg,
    gap: Spacing.sm,
  },
  timeInputGroup: {
    flex: 1,
  },
  timeColon: {
    marginTop: Spacing.lg,
  },
  ampmToggle: {
    flexDirection: "column",
    gap: 4,
    marginTop: Spacing.lg,
  },
  ampmButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    alignItems: "center",
  },
  timePickerActions: {
    flexDirection: "row",
    gap: Spacing.md,
    marginTop: Spacing.xl,
  },
  timePickerButton: {
    flex: 1,
  },
});
