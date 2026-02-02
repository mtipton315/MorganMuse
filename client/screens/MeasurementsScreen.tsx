import React, { useState, useCallback } from "react";
import {
  StyleSheet,
  View,
  ScrollView,
  Pressable,
  Platform,
  Modal,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useFocusEffect } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppButton } from "@/components/AppButton";
import { AppInput } from "@/components/AppInput";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { DatePicker } from "@/components/DatePicker";
import { useTheme } from "@/hooks/useTheme";
import { MeasurementStorage, Measurement } from "@/lib/storage";
import { Spacing, BorderRadius } from "@/constants/theme";

const MEASUREMENT_TYPES = [
  { type: "weight", label: "Weight", unit: "lb", icon: "activity" as const },
  { type: "waist", label: "Waist", unit: "in", icon: "circle" as const },
  { type: "hips", label: "Hips", unit: "in", icon: "circle" as const },
  { type: "chest", label: "Chest", unit: "in", icon: "circle" as const },
  { type: "neck", label: "Neck", unit: "in", icon: "circle" as const },
  { type: "leftArm", label: "Left Arm", unit: "in", icon: "circle" as const },
  { type: "rightArm", label: "Right Arm", unit: "in", icon: "circle" as const },
  { type: "leftThigh", label: "Left Thigh", unit: "in", icon: "circle" as const },
  { type: "rightThigh", label: "Right Thigh", unit: "in", icon: "circle" as const },
];

interface MeasurementLoss {
  type: string;
  total: number;
  unit: string;
}

export default function MeasurementsScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();

  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [losses, setLosses] = useState<MeasurementLoss[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [value, setValue] = useState("");
  const [measurementDate, setMeasurementDate] = useState(new Date());
  const [saving, setSaving] = useState(false);
  const [selectedMeasurement, setSelectedMeasurement] = useState<Measurement | null>(null);
  const [showActionModal, setShowActionModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editValue, setEditValue] = useState("");

  const loadData = useCallback(async () => {
    try {
      const allMeasurements = await MeasurementStorage.getAll();
      setMeasurements(allMeasurements);

      const lossData: MeasurementLoss[] = [];
      for (const mt of MEASUREMENT_TYPES) {
        const loss = await MeasurementStorage.calculateLoss(mt.type);
        if (loss) {
          lossData.push({ type: mt.type, ...loss });
        }
      }
      setLosses(lossData);
    } catch (error) {
      console.error("Error loading measurements:", error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const getLatestMeasurement = (type: string): Measurement | undefined => {
    return measurements
      .filter((m) => m.type === type)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
  };

  const getMeasurementHistory = (type: string): Measurement[] => {
    return measurements
      .filter((m) => m.type === type)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  const getLossForType = (type: string): MeasurementLoss | undefined => {
    return losses.find((l) => l.type === type);
  };

  const totalOverallLoss = losses.reduce((acc, loss) => {
    if (loss.unit === "in") {
      return acc + loss.total;
    }
    return acc;
  }, 0);

  const handleAddMeasurement = (type: string) => {
    setSelectedType(type);
    setValue("");
    setMeasurementDate(new Date());
    setShowAddModal(true);
  };

  const handleMeasurementPress = (measurement: Measurement) => {
    setSelectedMeasurement(measurement);
    setShowActionModal(true);
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleEditMeasurement = () => {
    if (!selectedMeasurement) return;
    setEditValue(selectedMeasurement.value.toString());
    setShowActionModal(false);
    setShowEditModal(true);
  };

  const handleDeleteMeasurement = async () => {
    if (!selectedMeasurement) return;
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
    await MeasurementStorage.delete(selectedMeasurement.id);
    setShowActionModal(false);
    setSelectedMeasurement(null);
    await loadData();
  };

  const handleSaveEdit = async () => {
    if (!selectedMeasurement || saving) return;
    setSaving(true);

    try {
      await MeasurementStorage.update(selectedMeasurement.id, {
        value: parseFloat(editValue) || selectedMeasurement.value,
      });
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      setShowEditModal(false);
      setSelectedMeasurement(null);
      await loadData();
    } catch (error) {
      console.error("Error updating measurement:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (!selectedType || !value || saving) return;
    setSaving(true);

    try {
      const typeConfig = MEASUREMENT_TYPES.find((t) => t.type === selectedType);
      await MeasurementStorage.add({
        type: selectedType as Measurement["type"],
        value: parseFloat(value),
        unit: typeConfig?.unit || "in",
        date: measurementDate.toISOString().split("T")[0],
      });

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      setShowAddModal(false);
      loadData();
    } catch (error) {
      console.error("Error saving measurement:", error);
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: headerHeight + Spacing.lg,
            paddingBottom: insets.bottom + Spacing.xl,
          },
        ]}
      >
        <AppText type="titleLarge" style={styles.title}>
          Body Measurements
        </AppText>
        <AppText type="body" color="secondary" style={styles.subtitle}>
          Track your progress over time
        </AppText>

        {losses.length > 0 ? (
          <AppCard style={styles.summaryCard}>
            <AppText type="sectionTitle" style={styles.sectionTitle}>
              Total Progress
            </AppText>
            <View style={styles.totalLossRow}>
              <Feather name="trending-down" size={24} color={theme.success} />
              <AppText
                type="titleLarge"
                style={[styles.totalLoss, { color: theme.success }]}
              >
                {totalOverallLoss.toFixed(1)} inches
              </AppText>
            </View>
            <AppText type="caption" color="secondary">
              Combined loss across all body measurements
            </AppText>
          </AppCard>
        ) : null}

        {MEASUREMENT_TYPES.map((mt) => {
          const latest = getLatestMeasurement(mt.type);
          const history = getMeasurementHistory(mt.type);
          const loss = getLossForType(mt.type);

          return (
            <AppCard key={mt.type} style={styles.measurementCard}>
              <View style={styles.measurementHeader}>
                <View style={styles.measurementInfo}>
                  <AppText type="bodyMedium">{mt.label}</AppText>
                  {latest ? (
                    <AppText type="caption" color="secondary">
                      Last: {formatDate(latest.date)}
                    </AppText>
                  ) : null}
                </View>
                <View style={styles.measurementRight}>
                  {latest ? (
                    <AppText type="bodyMedium">
                      {latest.value} {mt.unit}
                    </AppText>
                  ) : (
                    <AppText type="body" color="secondary">
                      Not logged
                    </AppText>
                  )}
                  <Pressable
                    onPress={() => handleAddMeasurement(mt.type)}
                    style={[
                      styles.addButton,
                      { backgroundColor: theme.primary + "15" },
                    ]}
                  >
                    <Feather name="plus" size={18} color={theme.primary} />
                  </Pressable>
                </View>
              </View>

              {loss ? (
                <View
                  style={[styles.lossRow, { backgroundColor: theme.background }]}
                >
                  <Feather
                    name={loss.total > 0 ? "arrow-down" : "arrow-up"}
                    size={16}
                    color={loss.total > 0 ? theme.success : theme.warning}
                  />
                  <AppText
                    type="bodyMedium"
                    style={{
                      color: loss.total > 0 ? theme.success : theme.warning,
                      marginLeft: Spacing.xs,
                    }}
                  >
                    {Math.abs(loss.total).toFixed(1)} {loss.unit}{" "}
                    {loss.total > 0 ? "lost" : "gained"}
                  </AppText>
                </View>
              ) : null}

              {history.length > 1 ? (
                <View style={styles.historySection}>
                  <AppText
                    type="caption"
                    color="secondary"
                    style={styles.historyTitle}
                  >
                    History
                  </AppText>
                  {history.slice(0, 5).map((m, index) => (
                    <Pressable
                      key={m.id}
                      style={[
                        styles.historyItem,
                        {
                          borderBottomColor: theme.divider,
                          borderBottomWidth:
                            index < Math.min(history.length, 5) - 1 ? 1 : 0,
                        },
                      ]}
                      onPress={() => handleMeasurementPress(m)}
                    >
                      <AppText type="caption" color="secondary">
                        {formatDate(m.date)}
                      </AppText>
                      <View style={styles.historyValueRow}>
                        <AppText type="body">
                          {m.value} {m.unit}
                        </AppText>
                        <Feather name="chevron-right" size={16} color={theme.textSecondary} />
                      </View>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </AppCard>
          );
        })}
      </ScrollView>

      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[styles.modalContent, { backgroundColor: theme.background }]}
          >
            <KeyboardAwareScrollViewCompat
              style={styles.modalScroll}
              contentContainerStyle={styles.modalScrollContent}
            >
              <View style={styles.modalHeader}>
                <AppText type="sectionTitle">
                  Log{" "}
                  {
                    MEASUREMENT_TYPES.find((t) => t.type === selectedType)
                      ?.label
                  }
                </AppText>
                <Pressable onPress={() => setShowAddModal(false)}>
                  <Feather name="x" size={24} color={theme.text} />
                </Pressable>
              </View>

              <AppInput
                label="Value"
                placeholder={`Enter ${
                  MEASUREMENT_TYPES.find((t) => t.type === selectedType)?.unit ||
                  "value"
                }`}
                value={value}
                onChangeText={setValue}
                keyboardType="decimal-pad"
                containerStyle={styles.modalInput}
              />

              <DatePicker
                label="Date"
                value={measurementDate}
                onChange={setMeasurementDate}
                maximumDate={new Date()}
                containerStyle={styles.modalInput}
              />

              <AppButton
                onPress={handleSave}
                disabled={saving || !value}
                style={styles.modalSaveButton}
              >
                {saving ? "Saving..." : "Save"}
              </AppButton>
            </KeyboardAwareScrollViewCompat>

            <View
              style={[
                styles.modalFooterPadding,
                { height: insets.bottom + Spacing.lg },
              ]}
            />
          </View>
        </View>
      </Modal>

      <Modal
        visible={showActionModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowActionModal(false)}
      >
        <Pressable
          style={styles.actionOverlay}
          onPress={() => setShowActionModal(false)}
        >
          <View style={[styles.actionSheet, { backgroundColor: theme.card }]}>
            <AppText type="sectionTitle" style={styles.actionTitle}>
              {selectedMeasurement
                ? `${MEASUREMENT_TYPES.find((t) => t.type === selectedMeasurement.type)?.label} - ${formatDate(selectedMeasurement.date)}`
                : "Measurement"}
            </AppText>
            {selectedMeasurement ? (
              <AppText
                type="body"
                color="secondary"
                style={styles.actionValue}
              >
                {selectedMeasurement.value} {selectedMeasurement.unit}
              </AppText>
            ) : null}
            <Pressable
              style={[styles.actionItem, { borderBottomColor: theme.divider }]}
              onPress={handleEditMeasurement}
            >
              <Feather name="edit-2" size={20} color={theme.primary} />
              <AppText type="body" style={styles.actionText}>
                Edit
              </AppText>
            </Pressable>
            <Pressable
              style={[styles.actionItem, { borderBottomColor: theme.divider }]}
              onPress={handleDeleteMeasurement}
            >
              <Feather name="trash-2" size={20} color="#E53E3E" />
              <AppText
                type="body"
                style={[styles.actionText, { color: "#E53E3E" }]}
              >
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

      <Modal
        visible={showEditModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEditModal(false)}
      >
        <View style={styles.modalOverlay}>
          <KeyboardAwareScrollViewCompat
            style={[styles.editModal, { backgroundColor: theme.card }]}
            contentContainerStyle={styles.editContent}
          >
            <View style={styles.modalHeader}>
              <AppText type="sectionTitle">Edit Measurement</AppText>
              <Pressable onPress={() => setShowEditModal(false)}>
                <Feather name="x" size={24} color={theme.text} />
              </Pressable>
            </View>

            <AppInput
              label={`Value (${selectedMeasurement?.unit || ""})`}
              value={editValue}
              onChangeText={setEditValue}
              keyboardType="decimal-pad"
              containerStyle={styles.modalInput}
            />

            <AppButton
              onPress={handleSaveEdit}
              disabled={saving}
              style={styles.modalSaveButton}
            >
              {saving ? "Saving..." : "Save Changes"}
            </AppButton>
          </KeyboardAwareScrollViewCompat>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.screenPadding,
  },
  title: {
    marginBottom: Spacing.xs,
  },
  subtitle: {
    marginBottom: Spacing.xl,
  },
  summaryCard: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.sm,
  },
  totalLossRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  totalLoss: {
    marginLeft: Spacing.sm,
  },
  measurementCard: {
    marginBottom: Spacing.md,
  },
  measurementHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  measurementInfo: {
    flex: 1,
  },
  measurementRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  addButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: Spacing.sm,
  },
  lossRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.md,
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  historySection: {
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
  },
  historyTitle: {
    marginBottom: Spacing.sm,
  },
  historyItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  historyValueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  actionOverlay: {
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
  actionValue: {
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
  editModal: {
    marginTop: "auto",
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    maxHeight: "80%",
  },
  editContent: {
    padding: Spacing.xl,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: BorderRadius.lg,
    borderTopRightRadius: BorderRadius.lg,
    maxHeight: "80%",
  },
  modalScroll: {
    flexGrow: 0,
  },
  modalScrollContent: {
    padding: Spacing.screenPadding,
    paddingTop: Spacing.xl,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  modalInput: {
    marginBottom: Spacing.lg,
  },
  modalSaveButton: {
    width: "100%",
  },
  modalFooterPadding: {
    width: "100%",
  },
});
