import React, { useState, useEffect } from "react";
import { StyleSheet, View, ScrollView, Pressable } from "react-native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";

import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { ChallengeStorage, ChallengeConfig, ChallengeDayLog } from "@/lib/storage";

const DAYS_OF_WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default function ChallengeCalendarScreen() {
  const { theme } = useTheme();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const [config, setConfig] = useState<ChallengeConfig | null>(null);
  const [dayLogs, setDayLogs] = useState<ChallengeDayLog[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [viewMonth, setViewMonth] = useState(new Date().getMonth());
  const [viewYear, setViewYear] = useState(new Date().getFullYear());

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const cfg = await ChallengeStorage.getConfig();
    setConfig(cfg);
    const logs = await ChallengeStorage.getDayLogs();
    setDayLogs(logs);
  };

  const today = new Date().toISOString().split("T")[0];

  const getDayStatus = (dateStr: string): "complete" | "partial" | "missed" | "future" | "none" => {
    if (!config) return "none";
    if (dateStr > today) return "future";
    const dayNum = ChallengeStorage.getDayNumber(config.startDate, dateStr);
    if (dayNum < 1 || dayNum > 75) return "none";
    const log = dayLogs.find((l) => l.date === dateStr);
    if (!log) {
      if (dateStr < today) return "missed";
      return "none";
    }
    if (log.isComplete || log.isGraceDay || log.isRestDay) return "complete";
    return "partial";
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "complete": return "#38A169";
      case "partial": return "#D69E2E";
      case "missed": return "#E53E3E";
      default: return "transparent";
    }
  };

  const getStatusIcon = (status: string): string | null => {
    switch (status) {
      case "complete": return "check";
      case "partial": return "alert-triangle";
      case "missed": return "x";
      default: return null;
    }
  };

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();

  const calendarDays: (string | null)[] = [];
  for (let i = 0; i < firstDayOfMonth; i++) calendarDays.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    calendarDays.push(dateStr);
  }

  const selectedLog = selectedDate ? dayLogs.find((l) => l.date === selectedDate) : null;

  const goMonth = (dir: number) => {
    let m = viewMonth + dir;
    let y = viewYear;
    if (m < 0) { m = 11; y--; }
    if (m > 11) { m = 0; y++; }
    setViewMonth(m);
    setViewYear(y);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={{ paddingTop: headerHeight + Spacing.lg, paddingHorizontal: Spacing.screenPadding, paddingBottom: insets.bottom + Spacing.xl }}
    >
      <View style={styles.monthNav}>
        <Pressable onPress={() => goMonth(-1)} hitSlop={12} testID="button-prev-month">
          <Feather name="chevron-left" size={24} color={theme.text} />
        </Pressable>
        <AppText type="sectionTitle">{MONTHS[viewMonth]} {viewYear}</AppText>
        <Pressable onPress={() => goMonth(1)} hitSlop={12} testID="button-next-month">
          <Feather name="chevron-right" size={24} color={theme.text} />
        </Pressable>
      </View>

      <AppCard>
        <View style={styles.weekHeader}>
          {DAYS_OF_WEEK.map((d) => (
            <View key={d} style={styles.dayHeaderCell}>
              <AppText type="micro" color="secondary">{d}</AppText>
            </View>
          ))}
        </View>

        <View style={styles.calendarGrid}>
          {calendarDays.map((dateStr, idx) => {
            if (!dateStr) {
              return <View key={`empty-${idx}`} style={styles.dayCell} />;
            }
            const dayNum = parseInt(dateStr.split("-")[2], 10);
            const status = getDayStatus(dateStr);
            const statusColor = getStatusColor(status);
            const isSelected = dateStr === selectedDate;
            const isToday = dateStr === today;

            return (
              <Pressable
                key={dateStr}
                style={[
                  styles.dayCell,
                  isSelected ? { backgroundColor: theme.primary + "20", borderRadius: 8 } : undefined,
                ]}
                onPress={() => setSelectedDate(dateStr === selectedDate ? null : dateStr)}
                testID={`calendar-day-${dateStr}`}
              >
                <AppText
                  type="body"
                  style={[
                    { textAlign: "center" },
                    isToday ? { fontWeight: "700" } : undefined,
                    status === "future" ? { color: theme.textSecondary + "60" } : undefined,
                  ]}
                >
                  {dayNum}
                </AppText>
                {status !== "future" && status !== "none" ? (
                  <View style={[styles.statusDot, { backgroundColor: statusColor }]}>
                    <Feather name={getStatusIcon(status) as any} size={8} color="#FFFFFF" />
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </AppCard>

      <View style={styles.legend}>
        {[
          { color: "#38A169", label: "Complete" },
          { color: "#D69E2E", label: "Partial" },
          { color: "#E53E3E", label: "Missed" },
        ].map((item) => (
          <View key={item.label} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: item.color }]} />
            <AppText type="caption" color="secondary">{item.label}</AppText>
          </View>
        ))}
      </View>

      {selectedLog ? (
        <AppCard style={{ marginTop: Spacing.lg }}>
          <AppText type="sectionTitle" style={{ marginBottom: Spacing.sm }}>
            Day {selectedLog.dayNumber} - {new Date(selectedLog.date + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          </AppText>
          {selectedLog.isGraceDay ? (
            <View style={[styles.badge, { backgroundColor: "#D69E2E20" }]}>
              <AppText type="caption" style={{ color: "#D69E2E" }}>Grace Day Used</AppText>
            </View>
          ) : null}
          {selectedLog.isRestDay ? (
            <View style={[styles.badge, { backgroundColor: theme.primary + "15" }]}>
              <AppText type="caption" style={{ color: theme.primary }}>Rest Day</AppText>
            </View>
          ) : null}
          {selectedLog.tasks.map((task) => (
            <View key={task.key} style={[styles.taskDetail, { borderBottomColor: theme.divider }]}>
              <Feather
                name={task.checked ? "check-circle" : "circle"}
                size={18}
                color={task.checked ? "#38A169" : theme.textSecondary}
              />
              <AppText type="body" color={task.checked ? undefined : "secondary"} style={{ marginLeft: Spacing.sm }}>
                {task.label}
              </AppText>
            </View>
          ))}
        </AppCard>
      ) : null}

      {selectedDate && !selectedLog && selectedDate <= today && config ? (
        <AppCard style={{ marginTop: Spacing.lg, alignItems: "center" }}>
          <Feather name="x-circle" size={24} color="#E53E3E" />
          <AppText type="body" color="secondary" style={{ marginTop: Spacing.sm }}>
            No log recorded for this day
          </AppText>
        </AppCard>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  monthNav: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: Spacing.lg },
  weekHeader: { flexDirection: "row", marginBottom: Spacing.sm },
  dayHeaderCell: { flex: 1, alignItems: "center" },
  calendarGrid: { flexDirection: "row", flexWrap: "wrap" },
  dayCell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: "center", justifyContent: "center" },
  statusDot: { width: 14, height: 14, borderRadius: 7, alignItems: "center", justifyContent: "center", marginTop: 2 },
  legend: { flexDirection: "row", justifyContent: "center", marginTop: Spacing.lg, gap: Spacing.lg },
  legendItem: { flexDirection: "row", alignItems: "center", gap: Spacing.xs },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  badge: { alignSelf: "flex-start", paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs, borderRadius: 8, marginBottom: Spacing.sm },
  taskDetail: { flexDirection: "row", alignItems: "center", paddingVertical: Spacing.sm, borderBottomWidth: 1 },
});
