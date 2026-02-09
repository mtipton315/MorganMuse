import React, { useState, useCallback } from "react";
import {
  StyleSheet,
  View,
  ScrollView,
  Pressable,
  Platform,
  Modal,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useFocusEffect, useRoute, useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Svg, { Path, Circle, Line, Text as SvgText } from "react-native-svg";

import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppButton } from "@/components/AppButton";
import { AppInput } from "@/components/AppInput";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { DatePicker } from "@/components/DatePicker";
import { useTheme } from "@/hooks/useTheme";
import { MeasurementStorage, Measurement } from "@/lib/storage";
import { Spacing, BorderRadius } from "@/constants/theme";

const SCREEN_WIDTH = Dimensions.get("window").width;
const CHART_PADDING_LEFT = 44;
const CHART_PADDING_RIGHT = 16;
const CHART_PADDING_TOP = 16;
const CHART_PADDING_BOTTOM = 32;
const CHART_HEIGHT = 200;
const CHART_WIDTH = SCREEN_WIDTH - Spacing.screenPadding * 2 - 32;

export default function MeasurementDetailScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const route = useRoute<any>();
  const navigation = useNavigation<any>();

  const { measurementType, label, unit } = route.params;

  const [history, setHistory] = useState<Measurement[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [value, setValue] = useState("");
  const [measurementDate, setMeasurementDate] = useState(new Date());
  const [saving, setSaving] = useState(false);
  const [selectedMeasurement, setSelectedMeasurement] = useState<Measurement | null>(null);
  const [showActionModal, setShowActionModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editValue, setEditValue] = useState("");

  const loadData = useCallback(async () => {
    try {
      const byType = await MeasurementStorage.getByType(measurementType);
      const sorted = byType.sort(
        (a, b) => {
          const dateDiff = new Date(b.date).getTime() - new Date(a.date).getTime();
          if (dateDiff !== 0) return dateDiff;
          return b.id.localeCompare(a.id);
        }
      );
      setHistory(sorted);
    } catch (error) {
      console.error("Error loading measurement detail:", error);
    }
  }, [measurementType]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const latest = history[0];
  const oldest = history[history.length - 1];
  const totalChange =
    history.length >= 2 ? oldest.value - latest.value : null;

  const handleAdd = () => {
    setValue("");
    setMeasurementDate(new Date());
    setShowAddModal(true);
  };

  const handleSave = async () => {
    if (!value || saving) return;
    setSaving(true);
    try {
      await MeasurementStorage.add({
        type: measurementType as Measurement["type"],
        value: parseFloat(value),
        unit,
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

  const handleMeasurementPress = (m: Measurement) => {
    setSelectedMeasurement(m);
    setShowActionModal(true);
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleEdit = () => {
    if (!selectedMeasurement) return;
    setEditValue(selectedMeasurement.value.toString());
    setShowActionModal(false);
    setShowEditModal(true);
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

  const handleDelete = async () => {
    if (!selectedMeasurement) return;
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
    await MeasurementStorage.delete(selectedMeasurement.id);
    setShowActionModal(false);
    setSelectedMeasurement(null);
    await loadData();
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  const formatDateLong = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const renderChart = () => {
    if (history.length < 2) return null;

    const chronological = [...history].reverse();
    const values = chronological.map((m) => m.value);
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const range = maxVal - minVal || 1;
    const padding = range * 0.15;
    const yMin = minVal - padding;
    const yMax = maxVal + padding;
    const yRange = yMax - yMin;

    const plotWidth = CHART_WIDTH - CHART_PADDING_LEFT - CHART_PADDING_RIGHT;
    const plotHeight = CHART_HEIGHT - CHART_PADDING_TOP - CHART_PADDING_BOTTOM;

    const points = chronological.map((m, i) => ({
      x: CHART_PADDING_LEFT + (i / (chronological.length - 1)) * plotWidth,
      y: CHART_PADDING_TOP + plotHeight - ((m.value - yMin) / yRange) * plotHeight,
      value: m.value,
      date: m.date,
    }));

    const pathData = points
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
      .join(" ");

    const gradientPath = `${pathData} L ${points[points.length - 1].x} ${CHART_HEIGHT - CHART_PADDING_BOTTOM} L ${points[0].x} ${CHART_HEIGHT - CHART_PADDING_BOTTOM} Z`;

    const gridLines = 4;
    const gridValues = Array.from({ length: gridLines }, (_, i) => {
      const val = yMin + (yRange / (gridLines - 1)) * i;
      return {
        value: val,
        y: CHART_PADDING_TOP + plotHeight - ((val - yMin) / yRange) * plotHeight,
      };
    });

    const labelCount = Math.min(chronological.length, 5);
    const labelIndices = Array.from({ length: labelCount }, (_, i) =>
      Math.round((i / (labelCount - 1)) * (chronological.length - 1))
    );

    return (
      <AppCard style={styles.chartCard}>
        <AppText type="sectionTitle" style={styles.chartTitle}>
          Progress Over Time
        </AppText>
        <View style={styles.chartContainer}>
          <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
            {gridValues.map((g, i) => (
              <React.Fragment key={i}>
                <Line
                  x1={CHART_PADDING_LEFT}
                  y1={g.y}
                  x2={CHART_WIDTH - CHART_PADDING_RIGHT}
                  y2={g.y}
                  stroke={theme.divider}
                  strokeWidth={1}
                />
                <SvgText
                  x={CHART_PADDING_LEFT - 8}
                  y={g.y + 4}
                  fill={theme.textSecondary}
                  fontSize={10}
                  textAnchor="end"
                >
                  {g.value.toFixed(1)}
                </SvgText>
              </React.Fragment>
            ))}

            <Path
              d={gradientPath}
              fill={theme.primary + "15"}
            />

            <Path
              d={pathData}
              stroke={theme.primary}
              strokeWidth={2.5}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {points.map((p, i) => (
              <Circle
                key={i}
                cx={p.x}
                cy={p.y}
                r={history.length <= 10 ? 4 : 0}
                fill={theme.primary}
                stroke={theme.card}
                strokeWidth={2}
              />
            ))}

            {labelIndices.map((idx) => (
              <SvgText
                key={idx}
                x={points[idx].x}
                y={CHART_HEIGHT - 8}
                fill={theme.textSecondary}
                fontSize={10}
                textAnchor="middle"
              >
                {formatDate(chronological[idx].date)}
              </SvgText>
            ))}
          </Svg>
        </View>
      </AppCard>
    );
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
        <View style={styles.headerRow}>
          <View style={styles.headerInfo}>
            <AppText type="titleLarge">{label}</AppText>
            {latest ? (
              <AppText type="caption" color="secondary">
                Last logged {formatDateLong(latest.date)}
              </AppText>
            ) : null}
          </View>
          <Pressable
            style={[styles.addBtn, { backgroundColor: theme.primary }]}
            onPress={handleAdd}
            testID="button-add-measurement"
          >
            <Feather name="plus" size={20} color={theme.buttonText} />
          </Pressable>
        </View>

        <View style={styles.statsRow}>
          <AppCard style={styles.statCard}>
            <AppText type="caption" color="secondary">
              Current
            </AppText>
            <AppText type="h2" style={{ color: theme.primary }}>
              {latest ? `${latest.value}` : "--"}
            </AppText>
            <AppText type="caption" color="secondary">
              {unit}
            </AppText>
          </AppCard>

          <AppCard style={styles.statCard}>
            <AppText type="caption" color="secondary">
              Change
            </AppText>
            {totalChange !== null ? (
              <>
                <View style={styles.changeRow}>
                  <Feather
                    name={totalChange > 0 ? "trending-down" : "trending-up"}
                    size={18}
                    color={totalChange > 0 ? theme.success : theme.warning}
                  />
                  <AppText
                    type="h2"
                    style={{
                      color: totalChange > 0 ? theme.success : theme.warning,
                      marginLeft: 4,
                    }}
                  >
                    {Math.abs(totalChange).toFixed(1)}
                  </AppText>
                </View>
                <AppText type="caption" color="secondary">
                  {unit} {totalChange > 0 ? "lost" : "gained"}
                </AppText>
              </>
            ) : (
              <>
                <AppText type="h2" color="secondary">
                  --
                </AppText>
                <AppText type="caption" color="secondary">
                  {unit}
                </AppText>
              </>
            )}
          </AppCard>

          <AppCard style={styles.statCard}>
            <AppText type="caption" color="secondary">
              Entries
            </AppText>
            <AppText type="h2" style={{ color: theme.textPrimary }}>
              {history.length}
            </AppText>
            <AppText type="caption" color="secondary">
              logged
            </AppText>
          </AppCard>
        </View>

        {renderChart()}

        {history.length > 0 ? (
          <AppCard style={styles.historyCard}>
            <AppText type="sectionTitle" style={styles.historyTitle}>
              All Entries
            </AppText>
            {history.map((m, index) => (
              <Pressable
                key={m.id}
                style={[
                  styles.historyRow,
                  {
                    borderBottomColor: theme.divider,
                    borderBottomWidth: index < history.length - 1 ? 1 : 0,
                  },
                ]}
                onPress={() => handleMeasurementPress(m)}
                testID={`row-measurement-${m.id}`}
              >
                <View style={styles.historyLeft}>
                  <AppText type="bodyMedium">
                    {formatDateLong(m.date)}
                  </AppText>
                </View>
                <View style={styles.historyRight}>
                  <AppText type="bodyMedium">
                    {m.value} {m.unit}
                  </AppText>
                  <Feather
                    name="chevron-right"
                    size={16}
                    color={theme.textSecondary}
                  />
                </View>
              </Pressable>
            ))}
          </AppCard>
        ) : (
          <View style={styles.emptyState}>
            <Feather name="bar-chart-2" size={48} color={theme.textSecondary} />
            <AppText type="sectionTitle" style={{ marginTop: Spacing.md }}>
              No entries yet
            </AppText>
            <AppText
              type="body"
              color="secondary"
              style={{ textAlign: "center" }}
            >
              Tap the + button to log your first {label.toLowerCase()} measurement.
            </AppText>
          </View>
        )}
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
                <AppText type="sectionTitle">Log {label}</AppText>
                <Pressable onPress={() => setShowAddModal(false)}>
                  <Feather name="x" size={24} color={theme.text} />
                </Pressable>
              </View>

              <AppInput
                label="Value"
                placeholder={`Enter ${unit}`}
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
                ? `${label} - ${formatDate(selectedMeasurement.date)}`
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
              onPress={handleEdit}
            >
              <Feather name="edit-2" size={20} color={theme.primary} />
              <AppText type="body" style={styles.actionText}>
                Edit
              </AppText>
            </Pressable>
            <Pressable
              style={[styles.actionItem, { borderBottomColor: theme.divider }]}
              onPress={handleDelete}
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
              label={`Value (${unit})`}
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
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  headerInfo: {
    flex: 1,
    gap: 4,
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  statsRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  statCard: {
    flex: 1,
    alignItems: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
  },
  changeRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  chartCard: {
    marginBottom: Spacing.lg,
    paddingHorizontal: 0,
  },
  chartTitle: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
  chartContainer: {
    alignItems: "center",
  },
  historyCard: {
    marginBottom: Spacing.lg,
  },
  historyTitle: {
    marginBottom: Spacing.md,
  },
  historyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.md,
  },
  historyLeft: {
    flex: 1,
  },
  historyRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  emptyState: {
    alignItems: "center",
    paddingTop: Spacing["4xl"],
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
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
});
