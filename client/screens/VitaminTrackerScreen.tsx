import React, { useState, useCallback } from "react";
import {
  StyleSheet,
  View,
  ScrollView,
  Pressable,
  Modal,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppButton } from "@/components/AppButton";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { VitaminStorage, Vitamin, VitaminLog } from "@/lib/storage";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const VITAMIN_COLORS = [
  "#4CAF50", "#FF9800", "#2196F3", "#9C27B0",
  "#E91E63", "#00BCD4", "#FF5722", "#607D8B",
];

function formatTime(hour: number, minute: number): string {
  const ampm = hour >= 12 ? "PM" : "AM";
  const h = hour % 12 || 12;
  const m = minute.toString().padStart(2, "0");
  return `${h}:${m} ${ampm}`;
}

function getTodayStr(): string {
  return new Date().toISOString().split("T")[0];
}

function getTodayDayOfWeek(): number {
  return new Date().getDay();
}

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function isScheduledForToday(vitamin: Vitamin): boolean {
  if (!vitamin.scheduledDays || vitamin.scheduledDays.length === 0) return true;
  return vitamin.scheduledDays.includes(getTodayDayOfWeek());
}

function formatSchedule(days?: number[]): string | null {
  if (!days || days.length === 0 || days.length === 7) return null;
  if (days.length === 5 && !days.includes(0) && !days.includes(6)) return "Weekdays";
  if (days.length === 2 && days.includes(0) && days.includes(6)) return "Weekends";
  return days.map((d) => DAY_LABELS[d]).join(", ");
}

export default function VitaminTrackerScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<NavigationProp>();

  const [vitamins, setVitamins] = useState<Vitamin[]>([]);
  const [todayLogs, setTodayLogs] = useState<VitaminLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVitamin, setSelectedVitamin] = useState<Vitamin | null>(null);
  const [showActionModal, setShowActionModal] = useState(false);
  const [streaks, setStreaks] = useState<Record<string, number>>({});

  const loadData = async () => {
    try {
      const [allVitamins, logs] = await Promise.all([
        VitaminStorage.getAll(),
        VitaminStorage.getLogsByDate(getTodayStr()),
      ]);
      setVitamins(allVitamins);
      setTodayLogs(logs);

      const streakMap: Record<string, number> = {};
      for (const v of allVitamins) {
        streakMap[v.id] = await VitaminStorage.getStreak(v.id);
      }
      setStreaks(streakMap);
    } catch (error) {
      console.error("Error loading vitamin data:", error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const isVitaminTaken = (vitaminId: string, reminderId?: string) => {
    return todayLogs.some(
      (l) =>
        l.vitaminId === vitaminId &&
        (reminderId ? l.reminderId === reminderId : true)
    );
  };

  const isAllTakenForVitamin = (vitamin: Vitamin) => {
    if (vitamin.reminders.length === 0) {
      return todayLogs.some((l) => l.vitaminId === vitamin.id);
    }
    return vitamin.reminders
      .filter((r) => r.enabled)
      .every((r) => todayLogs.some((l) => l.vitaminId === vitamin.id && l.reminderId === r.id));
  };

  const handleToggleTaken = async (vitaminId: string, reminderId?: string) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    const today = getTodayStr();
    const alreadyTaken = todayLogs.some(
      (l) =>
        l.vitaminId === vitaminId &&
        (reminderId ? l.reminderId === reminderId : !l.reminderId)
    );

    if (alreadyTaken) {
      await VitaminStorage.unlogTaken(vitaminId, today, reminderId);
    } else {
      await VitaminStorage.logTaken(vitaminId, today, reminderId);
    }
    const updatedLogs = await VitaminStorage.getLogsByDate(today);
    setTodayLogs(updatedLogs);
  };

  const handleVitaminPress = (vitamin: Vitamin) => {
    setSelectedVitamin(vitamin);
    setShowActionModal(true);
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleEdit = () => {
    if (!selectedVitamin) return;
    setShowActionModal(false);
    navigation.navigate("AddVitamin", { vitamin: selectedVitamin });
  };

  const handleDelete = async () => {
    if (!selectedVitamin) return;
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
    await VitaminStorage.delete(selectedVitamin.id);
    setShowActionModal(false);
    setSelectedVitamin(null);
    await loadData();
  };

  const todayVitamins = vitamins.filter(isScheduledForToday);
  const offDayVitamins = vitamins.filter((v) => !isScheduledForToday(v));
  const takenCount = todayVitamins.filter((v) => isAllTakenForVitamin(v)).length;
  const totalCount = todayVitamins.length;

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]} />
    );
  }

  if (vitamins.length === 0) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: theme.background, paddingTop: headerHeight },
        ]}
      >
        <EmptyState
          icon="heart"
          title="No vitamins yet"
          message="Add your daily vitamins and supplements to stay on track with reminders"
          actionLabel="Add Vitamin"
          onAction={() => navigation.navigate("AddVitamin")}
        />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: headerHeight + Spacing.lg,
          paddingBottom: insets.bottom + Spacing.xl,
        },
      ]}
    >
      <AppCard style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <View style={[styles.summaryIcon, { backgroundColor: theme.primary + "15" }]}>
              <Feather name="check-circle" size={24} color={theme.primary} />
            </View>
            <AppText type="h2" style={{ color: theme.primary }}>
              {takenCount}/{totalCount}
            </AppText>
            <AppText type="caption" color="secondary">
              Taken Today
            </AppText>
          </View>
          <View style={[styles.summaryDivider, { backgroundColor: theme.divider }]} />
          <View style={styles.summaryItem}>
            <View style={[styles.summaryIcon, { backgroundColor: "#FF9800" + "15" }]}>
              <Feather name="zap" size={24} color="#FF9800" />
            </View>
            <AppText type="h2" style={{ color: "#FF9800" }}>
              {Math.max(...Object.values(streaks), 0)}
            </AppText>
            <AppText type="caption" color="secondary">
              Best Streak
            </AppText>
          </View>
        </View>
        {takenCount === totalCount && totalCount > 0 ? (
          <View style={[styles.allDoneBanner, { backgroundColor: "#4CAF50" + "12" }]}>
            <Feather name="award" size={18} color="#4CAF50" />
            <AppText type="bodyMedium" style={{ color: "#4CAF50", marginLeft: Spacing.sm }}>
              All vitamins taken today
            </AppText>
          </View>
        ) : null}
      </AppCard>

      <AppText type="sectionTitle" style={styles.sectionTitle}>
        Today's Vitamins
      </AppText>

      {todayVitamins.length === 0 ? (
        <AppCard style={{ marginBottom: Spacing.md, alignItems: "center", paddingVertical: Spacing.xl }}>
          <Feather name="calendar" size={32} color={theme.textSecondary} />
          <AppText type="body" color="secondary" style={{ marginTop: Spacing.sm, textAlign: "center" }}>
            No vitamins scheduled for today
          </AppText>
        </AppCard>
      ) : null}

      {todayVitamins.map((vitamin) => {
        const allTaken = isAllTakenForVitamin(vitamin);
        const streak = streaks[vitamin.id] || 0;

        return (
          <Pressable
            key={vitamin.id}
            onLongPress={() => handleVitaminPress(vitamin)}
            testID={`vitamin-card-${vitamin.id}`}
          >
            <AppCard
              style={StyleSheet.flatten([
                styles.vitaminCard,
                { borderLeftColor: vitamin.color, borderLeftWidth: 4 },
                allTaken ? { opacity: 0.7 } : undefined,
              ])}
            >
              <View style={styles.vitaminHeader}>
                <View style={[styles.vitaminIconContainer, { backgroundColor: vitamin.color + "20" }]}>
                  <Feather name="heart" size={20} color={vitamin.color} />
                </View>
                <View style={styles.vitaminInfo}>
                  <AppText type="bodyMedium" style={allTaken ? styles.takenText : undefined}>
                    {vitamin.name}
                  </AppText>
                  {vitamin.dosage ? (
                    <AppText type="caption" color="secondary">
                      {vitamin.dosage}
                    </AppText>
                  ) : null}
                  {formatSchedule(vitamin.scheduledDays) ? (
                    <AppText type="micro" color="secondary">
                      {formatSchedule(vitamin.scheduledDays)}
                    </AppText>
                  ) : null}
                </View>
                <Pressable
                  style={styles.editButton}
                  onPress={() => handleVitaminPress(vitamin)}
                  testID={`vitamin-options-${vitamin.id}`}
                  hitSlop={12}
                >
                  <Feather name="more-vertical" size={18} color={theme.textSecondary} />
                </Pressable>
              </View>

              {streak > 0 ? (
                <View style={styles.streakBadge}>
                  <Feather name="zap" size={12} color="#FF9800" />
                  <AppText type="micro" style={{ color: "#FF9800", marginLeft: 2 }}>
                    {streak} day streak
                  </AppText>
                </View>
              ) : null}

              {vitamin.reminders.length > 0 ? (
                <View style={styles.reminderList}>
                  {vitamin.reminders
                    .filter((r) => r.enabled)
                    .map((reminder) => {
                      const taken = todayLogs.some(
                        (l) => l.vitaminId === vitamin.id && l.reminderId === reminder.id
                      );
                      return (
                        <Pressable
                          key={reminder.id}
                          style={[
                            styles.reminderRow,
                            { borderBottomColor: theme.divider },
                          ]}
                          onPress={() => handleToggleTaken(vitamin.id, reminder.id)}
                          testID={`toggle-vitamin-${vitamin.id}-${reminder.id}`}
                        >
                          <View
                            style={[
                              styles.checkbox,
                              {
                                borderColor: taken ? vitamin.color : theme.textSecondary,
                                backgroundColor: taken ? vitamin.color : "transparent",
                              },
                            ]}
                          >
                            {taken ? (
                              <Feather name="check" size={14} color="#FFFFFF" />
                            ) : null}
                          </View>
                          <View style={styles.reminderInfo}>
                            <AppText
                              type="body"
                              style={taken ? [styles.takenText, { color: theme.textSecondary }] : undefined}
                            >
                              {reminder.label}
                            </AppText>
                            <AppText type="caption" color="secondary">
                              {formatTime(reminder.hour, reminder.minute)}
                            </AppText>
                          </View>
                          <Feather
                            name="bell"
                            size={14}
                            color={theme.textSecondary}
                            style={{ opacity: 0.5 }}
                          />
                        </Pressable>
                      );
                    })}
                </View>
              ) : (
                <Pressable
                  style={[styles.simpleCheckRow, { borderTopColor: theme.divider }]}
                  onPress={() => handleToggleTaken(vitamin.id)}
                  testID={`toggle-vitamin-${vitamin.id}`}
                >
                  <View
                    style={[
                      styles.checkbox,
                      {
                        borderColor: allTaken ? vitamin.color : theme.textSecondary,
                        backgroundColor: allTaken ? vitamin.color : "transparent",
                      },
                    ]}
                  >
                    {allTaken ? (
                      <Feather name="check" size={14} color="#FFFFFF" />
                    ) : null}
                  </View>
                  <AppText
                    type="body"
                    style={allTaken ? { color: theme.textSecondary } : undefined}
                  >
                    {allTaken ? "Taken" : "Mark as taken"}
                  </AppText>
                </Pressable>
              )}
            </AppCard>
          </Pressable>
        );
      })}

      {offDayVitamins.length > 0 ? (
        <>
          <AppText type="sectionTitle" style={[styles.sectionTitle, { marginTop: Spacing.md }]}>
            Not Scheduled Today
          </AppText>
          {offDayVitamins.map((vitamin) => (
            <Pressable
              key={vitamin.id}
              onLongPress={() => handleVitaminPress(vitamin)}
              testID={`vitamin-card-off-${vitamin.id}`}
            >
              <AppCard
                style={StyleSheet.flatten([
                  styles.vitaminCard,
                  { borderLeftColor: vitamin.color, borderLeftWidth: 4, opacity: 0.5 },
                ])}
              >
                <View style={styles.vitaminHeader}>
                  <View style={[styles.vitaminIconContainer, { backgroundColor: vitamin.color + "20" }]}>
                    <Feather name="heart" size={20} color={vitamin.color} />
                  </View>
                  <View style={styles.vitaminInfo}>
                    <AppText type="bodyMedium">{vitamin.name}</AppText>
                    {vitamin.dosage ? (
                      <AppText type="caption" color="secondary">{vitamin.dosage}</AppText>
                    ) : null}
                    {formatSchedule(vitamin.scheduledDays) ? (
                      <AppText type="micro" color="secondary">
                        {formatSchedule(vitamin.scheduledDays)}
                      </AppText>
                    ) : null}
                  </View>
                  <Pressable
                    style={styles.editButton}
                    onPress={() => handleVitaminPress(vitamin)}
                    testID={`vitamin-options-off-${vitamin.id}`}
                    hitSlop={12}
                  >
                    <Feather name="more-vertical" size={18} color={theme.textSecondary} />
                  </Pressable>
                </View>
              </AppCard>
            </Pressable>
          ))}
        </>
      ) : null}

      <AppButton
        onPress={() => navigation.navigate("AddVitamin")}
        icon="plus"
        style={styles.addButton}
        testID="button-add-vitamin"
      >
        Add Vitamin
      </AppButton>

      <Modal
        visible={showActionModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowActionModal(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setShowActionModal(false)}
        >
          <View style={[styles.actionSheet, { backgroundColor: theme.card }]}>
            <AppText type="sectionTitle" style={styles.actionTitle}>
              {selectedVitamin?.name}
            </AppText>
            {selectedVitamin?.dosage ? (
              <AppText type="body" color="secondary" style={styles.actionSubtitle}>
                {selectedVitamin.dosage}
              </AppText>
            ) : null}
            <Pressable
              style={[styles.actionItem, { borderBottomColor: theme.divider }]}
              onPress={handleEdit}
              testID="action-edit-vitamin"
            >
              <Feather name="edit-2" size={20} color={theme.primary} />
              <AppText type="body" style={[styles.actionText, { color: theme.primary }]}>
                Edit
              </AppText>
            </Pressable>
            <Pressable
              style={[styles.actionItem, { borderBottomColor: theme.divider }]}
              onPress={handleDelete}
              testID="action-delete-vitamin"
            >
              <Feather name="trash-2" size={20} color="#E53E3E" />
              <AppText type="body" style={[styles.actionText, { color: "#E53E3E" }]}>
                Delete
              </AppText>
            </Pressable>
            <Pressable
              style={styles.actionItem}
              onPress={() => setShowActionModal(false)}
            >
              <Feather name="x" size={20} color={theme.textSecondary} />
              <AppText type="body" color="secondary" style={styles.actionText}>
                Cancel
              </AppText>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.screenPadding,
  },
  summaryCard: {
    marginBottom: Spacing.lg,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  summaryItem: {
    flex: 1,
    alignItems: "center",
  },
  summaryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },
  summaryDivider: {
    width: 1,
    height: 60,
    marginHorizontal: Spacing.md,
  },
  allDoneBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: Spacing.md,
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
    marginLeft: Spacing.xs,
  },
  vitaminCard: {
    marginBottom: Spacing.md,
  },
  vitaminHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  vitaminIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  vitaminInfo: {
    flex: 1,
  },
  editButton: {
    padding: Spacing.xs,
  },
  streakBadge: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.sm,
    marginLeft: 56,
  },
  reminderList: {
    marginTop: Spacing.xs,
  },
  reminderRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  reminderInfo: {
    flex: 1,
  },
  simpleCheckRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: Spacing.md,
    marginTop: Spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  takenText: {
    textDecorationLine: "line-through",
  },
  addButton: {
    marginTop: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  actionSheet: {
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    padding: Spacing.xl,
  },
  actionTitle: {
    textAlign: "center",
    marginBottom: Spacing.xs,
  },
  actionSubtitle: {
    textAlign: "center",
    marginBottom: Spacing.lg,
  },
  actionItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.lg,
    borderBottomWidth: 1,
  },
  actionText: {
    marginLeft: Spacing.md,
  },
});
