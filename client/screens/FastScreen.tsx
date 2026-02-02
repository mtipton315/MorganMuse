import React, { useState, useCallback, useEffect, useRef } from "react";
import {
  StyleSheet,
  View,
  ScrollView,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useFocusEffect } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import Animated, {
  useAnimatedStyle,
  withTiming,
  Easing,
} from "react-native-reanimated";

import { AppText } from "@/components/AppText";
import { AppButton } from "@/components/AppButton";
import { AppCard } from "@/components/AppCard";
import { SegmentedControl } from "@/components/SegmentedControl";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { FastStorage, FastSession } from "@/lib/storage";
import { Spacing, BorderRadius } from "@/constants/theme";

const PRESETS = [
  { label: "12h", hours: 12 },
  { label: "14h", hours: 14 },
  { label: "16h", hours: 16 },
  { label: "18h", hours: 18 },
  { label: "24h", hours: 24 },
];

export default function FastScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const [activeFast, setActiveFast] = useState<FastSession | null>(null);
  const [history, setHistory] = useState<FastSession[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [mode, setMode] = useState<"count_up" | "count_down">("count_down");
  const [selectedPreset, setSelectedPreset] = useState<number | null>(16);
  const [elapsed, setElapsed] = useState(0);

  const loadData = async () => {
    try {
      const [active, all] = await Promise.all([
        FastStorage.getActive(),
        FastStorage.getAll(),
      ]);
      setActiveFast(active);
      setHistory(
        all
          .filter((f) => !f.isActive)
          .sort(
            (a, b) =>
              new Date(b.startTime).getTime() -
              new Date(a.startTime).getTime()
          )
      );
    } catch (error) {
      console.error("Error loading fasts:", error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  useEffect(() => {
    if (activeFast) {
      const updateElapsed = () => {
        const start = new Date(activeFast.startTime).getTime();
        const now = Date.now();
        setElapsed(Math.floor((now - start) / 1000));
      };

      updateElapsed();
      intervalRef.current = setInterval(updateElapsed, 1000);

      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
      };
    }
  }, [activeFast]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const getProgress = () => {
    if (!activeFast || !activeFast.targetDurationHours) return 0;
    const targetSeconds = activeFast.targetDurationHours * 3600;
    return Math.min(elapsed / targetSeconds, 1);
  };

  const getRemainingTime = () => {
    if (!activeFast || !activeFast.targetDurationHours) return null;
    const targetSeconds = activeFast.targetDurationHours * 3600;
    const remaining = targetSeconds - elapsed;
    if (remaining <= 0) return "Complete!";
    return formatDuration(remaining);
  };

  const handleStartFast = async () => {
    if (!selectedPreset) return;
    
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    
    await FastStorage.start({
      startTime: new Date().toISOString(),
      targetDurationHours: mode === "count_down" ? selectedPreset : undefined,
      mode,
    });
    
    await loadData();
  };

  const handleStopFast = async () => {
    if (!activeFast) return;
    
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    
    await FastStorage.stop(activeFast.id);
    await loadData();
  };

  const progress = getProgress();
  const remaining = getRemainingTime();

  const progressStyle = useAnimatedStyle(() => ({
    width: withTiming(`${progress * 100}%`, {
      duration: 500,
      easing: Easing.out(Easing.cubic),
    }),
  }));

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: headerHeight + Spacing.lg,
          paddingBottom: tabBarHeight + Spacing.xl,
        },
      ]}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={theme.primary}
        />
      }
    >
      {activeFast ? (
        <>
          <AppCard style={styles.timerCard}>
            <AppText
              type="caption"
              color="secondary"
              style={styles.timerLabel}
            >
              Elapsed Time
            </AppText>
            <AppText type="titleLarge" style={styles.timerValue}>
              {formatDuration(elapsed)}
            </AppText>

            {activeFast.targetDurationHours ? (
              <>
                <View
                  style={[
                    styles.progressBar,
                    { backgroundColor: theme.divider },
                  ]}
                >
                  <Animated.View
                    style={[
                      styles.progressFill,
                      { backgroundColor: theme.primary },
                      progressStyle,
                    ]}
                  />
                </View>
                <AppText
                  type="body"
                  color="secondary"
                  style={styles.remainingText}
                >
                  {remaining}
                </AppText>
              </>
            ) : null}

            <AppText
              type="caption"
              color="secondary"
              style={styles.startedAt}
            >
              Started at{" "}
              {new Date(activeFast.startTime).toLocaleTimeString([], {
                hour: "numeric",
                minute: "2-digit",
              })}
            </AppText>
          </AppCard>

          <View style={styles.actions}>
            <AppButton
              variant="primary"
              onPress={handleStopFast}
              style={styles.actionButton}
            >
              Stop Fast
            </AppButton>
          </View>
        </>
      ) : (
        <>
          <AppCard style={styles.setupCard}>
            <AppText type="sectionTitle" style={styles.setupTitle}>
              Start a Fast
            </AppText>

            <AppText
              type="caption"
              color="secondary"
              style={styles.modeLabel}
            >
              Mode
            </AppText>
            <SegmentedControl
              options={[
                { label: "Count Down", value: "count_down" },
                { label: "Count Up", value: "count_up" },
              ]}
              value={mode}
              onChange={setMode}
            />

            {mode === "count_down" ? (
              <>
                <AppText
                  type="caption"
                  color="secondary"
                  style={styles.presetsLabel}
                >
                  Duration
                </AppText>
                <View style={styles.presets}>
                  {PRESETS.map((preset) => (
                    <View
                      key={preset.hours}
                      style={[
                        styles.presetPill,
                        {
                          backgroundColor:
                            selectedPreset === preset.hours
                              ? theme.primary
                              : theme.divider,
                        },
                      ]}
                    >
                      <AppText
                        type="bodyMedium"
                        style={{
                          color:
                            selectedPreset === preset.hours
                              ? theme.buttonText
                              : theme.textPrimary,
                        }}
                        onPress={() => {
                          Haptics.impactAsync(
                            Haptics.ImpactFeedbackStyle.Light
                          );
                          setSelectedPreset(preset.hours);
                        }}
                      >
                        {preset.label}
                      </AppText>
                    </View>
                  ))}
                </View>
              </>
            ) : null}

            <AppButton
              onPress={handleStartFast}
              disabled={mode === "count_down" && !selectedPreset}
              style={styles.startButton}
            >
              Start Fast
            </AppButton>
          </AppCard>

          <View style={styles.historySection}>
            <AppText type="sectionTitle" style={styles.historyTitle}>
              History
            </AppText>
            {history.length > 0 ? (
              history.slice(0, 10).map((fast) => (
                <AppCard key={fast.id} style={styles.historyCard}>
                  <View style={styles.historyHeader}>
                    <AppText type="bodyMedium">
                      {new Date(fast.startTime).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </AppText>
                    {fast.targetDurationHours ? (
                      <AppText type="caption" color="secondary">
                        Target: {fast.targetDurationHours}h
                      </AppText>
                    ) : null}
                  </View>
                  <AppText type="caption" color="secondary">
                    {fast.endTime
                      ? `Duration: ${formatDuration(
                          Math.floor(
                            (new Date(fast.endTime).getTime() -
                              new Date(fast.startTime).getTime()) /
                              1000
                          )
                        )}`
                      : "In progress"}
                  </AppText>
                </AppCard>
              ))
            ) : (
              <EmptyState
                icon="clock"
                title="No fasting history"
                message="Your completed fasts will appear here"
              />
            )}
          </View>
        </>
      )}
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
  timerCard: {
    alignItems: "center",
    paddingVertical: Spacing["3xl"],
    marginBottom: Spacing.xl,
  },
  timerLabel: {
    marginBottom: Spacing.sm,
  },
  timerValue: {
    fontSize: 48,
    fontWeight: "700",
    marginBottom: Spacing.xl,
  },
  progressBar: {
    width: "100%",
    height: 10,
    borderRadius: 5,
    overflow: "hidden",
    marginBottom: Spacing.md,
  },
  progressFill: {
    height: "100%",
    borderRadius: 5,
  },
  remainingText: {
    marginBottom: Spacing.lg,
  },
  startedAt: {
    marginTop: Spacing.md,
  },
  actions: {
    gap: Spacing.md,
  },
  actionButton: {
    width: "100%",
  },
  setupCard: {
    marginBottom: Spacing.xl,
  },
  setupTitle: {
    marginBottom: Spacing.xl,
  },
  modeLabel: {
    marginBottom: Spacing.sm,
  },
  presetsLabel: {
    marginTop: Spacing.xl,
    marginBottom: Spacing.sm,
  },
  presets: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  presetPill: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  startButton: {
    marginTop: Spacing.md,
  },
  historySection: {
    marginTop: Spacing.lg,
  },
  historyTitle: {
    marginBottom: Spacing.md,
  },
  historyCard: {
    marginBottom: Spacing.sm,
  },
  historyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
});
