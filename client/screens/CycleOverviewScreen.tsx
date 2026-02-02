import React, { useState, useCallback } from "react";
import { StyleSheet, View, ScrollView, Pressable, Modal, Platform } from "react-native";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";

import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppButton } from "@/components/AppButton";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { CycleStorage, CycleEntry } from "@/lib/storage";
import {
  calculateCyclePrediction,
  CyclePrediction,
  CYCLE_PHASES,
  formatDate,
  formatDateLong,
} from "@/lib/cycleUtils";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function CycleOverviewScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<NavigationProp>();

  const [periods, setPeriods] = useState<CycleEntry[]>([]);
  const [prediction, setPrediction] = useState<CyclePrediction | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState<CycleEntry | null>(null);
  const [showActionModal, setShowActionModal] = useState(false);

  const loadData = async () => {
    try {
      const entries = await CycleStorage.getAll();
      setPeriods(entries);

      if (entries.length > 0) {
        const periodData = entries.map((e) => ({
          startDate: new Date(e.startDate),
          endDate: e.endDate ? new Date(e.endDate) : undefined,
        }));
        const pred = calculateCyclePrediction(periodData);
        setPrediction(pred);
      } else {
        setPrediction(null);
      }
    } catch (error) {
      console.error("Error loading cycle data:", error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const handlePeriodPress = (period: CycleEntry) => {
    setSelectedPeriod(period);
    setShowActionModal(true);
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleDelete = async () => {
    if (!selectedPeriod) return;
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
    await CycleStorage.delete(selectedPeriod.id);
    setShowActionModal(false);
    setSelectedPeriod(null);
    await loadData();
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]} />
    );
  }

  if (!prediction || periods.length === 0) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: theme.background, paddingTop: headerHeight },
        ]}
      >
        <EmptyState
          icon="calendar"
          title="No cycle data yet"
          message="Start tracking your cycle to see predictions and phase information"
          actionLabel="Log Your Period"
          onAction={() => navigation.navigate("AddPeriod")}
        />
      </View>
    );
  }

  const phaseColor = prediction.currentPhase.color;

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
      <AppCard
        style={StyleSheet.flatten([styles.phaseCard, { borderLeftColor: phaseColor, borderLeftWidth: 4 }])}
      >
        <View style={styles.phaseHeader}>
          <View
            style={[styles.phaseIconContainer, { backgroundColor: phaseColor + "20" }]}
          >
            <Feather
              name={prediction.currentPhase.icon as any}
              size={24}
              color={phaseColor}
            />
          </View>
          <View style={styles.phaseInfo}>
            <AppText type="caption" color="secondary">
              Cycle Day {prediction.cycleDay}
            </AppText>
            <AppText type="h3" style={{ color: phaseColor }}>
              {prediction.currentSubState.character}
            </AppText>
            <AppText type="bodyMedium" color="secondary">
              {prediction.currentPhase.name} Phase
            </AppText>
          </View>
        </View>
        <AppText type="body" color="secondary" style={styles.phaseDescription}>
          {prediction.currentSubState.synopsis}
        </AppText>
        <View style={[styles.helpTip, { backgroundColor: phaseColor + "12" }]}>
          <Feather name="zap" size={16} color={phaseColor} />
          <AppText type="body" style={[styles.helpTipText, { color: phaseColor }]}>
            {prediction.currentSubState.helpLine}
          </AppText>
        </View>
        {prediction.isEstimated ? (
          <AppText type="micro" color="secondary" style={styles.estimatedNote}>
            Based on limited data - predictions will improve with more cycles logged
          </AppText>
        ) : null}
      </AppCard>

      <AppCard style={styles.predictionsCard}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>
          Predictions
        </AppText>
        <View style={styles.predictionRow}>
          <View style={styles.predictionItem}>
            <Feather name="droplet" size={20} color="#E64B8A" />
            <AppText type="caption" color="secondary" style={styles.predictionLabel}>
              Next Period
            </AppText>
            <AppText type="bodyMedium">
              {formatDateLong(prediction.nextPeriodDate)}
            </AppText>
            <AppText type="caption" color="secondary">
              in {prediction.daysUntilNextPeriod} days
            </AppText>
          </View>
          <View style={[styles.divider, { backgroundColor: theme.divider }]} />
          <View style={styles.predictionItem}>
            <Feather name="sun" size={20} color="#F5A623" />
            <AppText type="caption" color="secondary" style={styles.predictionLabel}>
              Next Ovulation
            </AppText>
            <AppText type="bodyMedium">
              {formatDateLong(prediction.nextOvulationDate)}
            </AppText>
            <AppText type="caption" color="secondary">
              in {prediction.daysUntilOvulation} days
            </AppText>
          </View>
        </View>

        {prediction.isInFertileWindow ? (
          <View
            style={[
              styles.fertileAlert,
              { backgroundColor: "#F5A623" + "15" },
            ]}
          >
            <Feather name="alert-circle" size={18} color="#F5A623" />
            <AppText type="bodyMedium" style={{ color: "#F5A623", marginLeft: Spacing.sm }}>
              You're in your fertile window
            </AppText>
          </View>
        ) : null}
      </AppCard>

      <AppCard style={styles.tipsCard}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>
          Tips for Your {prediction.currentSubState.character} Phase
        </AppText>
        {prediction.currentPhase.tips.map((tip, index) => (
          <View key={index} style={styles.tipRow}>
            <View style={[styles.tipBullet, { backgroundColor: phaseColor }]} />
            <AppText type="body" style={styles.tipText}>
              {tip}
            </AppText>
          </View>
        ))}
      </AppCard>

      <AppCard style={styles.statsCard}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>
          Your Averages
        </AppText>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <AppText type="h2" style={{ color: theme.primary }}>
              {prediction.averageCycleLength}
            </AppText>
            <AppText type="caption" color="secondary">
              Day Cycle
            </AppText>
          </View>
          <View style={styles.statItem}>
            <AppText type="h2" style={{ color: theme.primary }}>
              {prediction.averagePeriodLength}
            </AppText>
            <AppText type="caption" color="secondary">
              Day Period
            </AppText>
          </View>
          <View style={styles.statItem}>
            <AppText type="h2" style={{ color: theme.primary }}>
              {periods.length}
            </AppText>
            <AppText type="caption" color="secondary">
              Cycles Logged
            </AppText>
          </View>
        </View>
      </AppCard>

      <AppCard style={styles.historyCard}>
        <View style={styles.historyHeader}>
          <AppText type="sectionTitle">Recent Periods</AppText>
        </View>
        {periods
          .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime())
          .slice(0, 5)
          .map((period) => (
            <Pressable
              key={period.id}
              style={[styles.historyRow, { borderBottomColor: theme.divider }]}
              onPress={() => handlePeriodPress(period)}
            >
              <Feather name="droplet" size={16} color="#E64B8A" />
              <AppText type="body" style={styles.historyDate}>
                {formatDateLong(new Date(period.startDate))}
                {period.endDate ? ` - ${formatDate(new Date(period.endDate))}` : " (ongoing)"}
              </AppText>
              <Feather name="chevron-right" size={18} color={theme.textSecondary} style={styles.historyChevron} />
            </Pressable>
          ))}
      </AppCard>

      <AppButton
        onPress={() => navigation.navigate("AddPeriod")}
        icon="plus"
        style={styles.addButton}
      >
        Log Period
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
              Period Entry
            </AppText>
            {selectedPeriod ? (
              <View style={styles.periodDetails}>
                <AppText type="body" color="secondary">
                  {formatDateLong(new Date(selectedPeriod.startDate))}
                  {selectedPeriod.endDate
                    ? ` - ${formatDate(new Date(selectedPeriod.endDate))}`
                    : " (ongoing)"}
                </AppText>
              </View>
            ) : null}
            <Pressable
              style={[styles.actionItem, { borderBottomColor: theme.divider }]}
              onPress={handleDelete}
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
  phaseCard: {
    marginBottom: Spacing.md,
  },
  phaseHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  phaseIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  phaseInfo: {
    flex: 1,
  },
  phaseDescription: {
    lineHeight: 22,
    marginBottom: Spacing.md,
  },
  helpTip: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.sm,
  },
  helpTipText: {
    flex: 1,
    marginLeft: Spacing.sm,
    fontStyle: "italic",
  },
  estimatedNote: {
    textAlign: "center",
    marginTop: Spacing.xs,
  },
  predictionsCard: {
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  predictionRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  predictionItem: {
    flex: 1,
    alignItems: "center",
  },
  predictionLabel: {
    marginTop: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  divider: {
    width: 1,
    height: 60,
    marginHorizontal: Spacing.md,
  },
  fertileAlert: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.md,
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  tipsCard: {
    marginBottom: Spacing.md,
  },
  tipRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: Spacing.sm,
  },
  tipBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 8,
    marginRight: Spacing.sm,
  },
  tipText: {
    flex: 1,
  },
  statsCard: {
    marginBottom: Spacing.md,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  statItem: {
    alignItems: "center",
  },
  historyCard: {
    marginBottom: Spacing.lg,
  },
  historyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  historyDate: {
    marginLeft: Spacing.sm,
    flex: 1,
  },
  historyChevron: {
    marginLeft: Spacing.sm,
  },
  addButton: {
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
    marginBottom: Spacing.md,
  },
  periodDetails: {
    alignItems: "center",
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
