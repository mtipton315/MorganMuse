import React, { useState } from "react";
import { StyleSheet, View, ScrollView, Pressable, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppButton } from "@/components/AppButton";
import { DatePicker } from "@/components/DatePicker";
import { useTheme } from "@/hooks/useTheme";
import { CycleStorage } from "@/lib/storage";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function AddPeriodScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<NavigationProp>();

  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [hasEnded, setHasEnded] = useState(false);
  const [saving, setSaving] = useState(false);

  const toggleHasEnded = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setHasEnded(!hasEnded);
    if (!hasEnded) {
      const defaultEnd = new Date(startDate);
      defaultEnd.setDate(defaultEnd.getDate() + 4);
      setEndDate(defaultEnd);
    } else {
      setEndDate(null);
    }
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);

    try {
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      await CycleStorage.add({
        startDate: startDate.toISOString().split("T")[0],
        endDate:
          hasEnded && endDate ? endDate.toISOString().split("T")[0] : undefined,
        symptoms: [],
      });

      navigation.goBack();
    } catch (error) {
      console.error("Error saving period:", error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingTop: headerHeight + Spacing.lg },
        ]}
      >
        <AppText type="titleLarge" style={styles.title}>
          Log Your Period
        </AppText>
        <AppText type="body" color="secondary" style={styles.subtitle}>
          Track your period to get predictions and phase insights
        </AppText>

        <AppCard style={styles.dateCard}>
          <AppText type="sectionTitle" style={styles.cardTitle}>
            Period Started
          </AppText>
          <DatePicker
            value={startDate}
            onChange={(date) => {
              setStartDate(date);
              if (endDate && date > endDate) {
                setEndDate(null);
              }
            }}
            maximumDate={new Date()}
          />
        </AppCard>

        <AppCard style={styles.dateCard}>
          <Pressable onPress={toggleHasEnded} style={styles.toggleRow}>
            <View style={styles.toggleLeft}>
              <AppText type="sectionTitle">Period Has Ended</AppText>
              <AppText type="caption" color="secondary">
                Add end date for more accurate predictions
              </AppText>
            </View>
            <View
              style={[
                styles.checkbox,
                {
                  borderColor: hasEnded ? theme.primary : theme.divider,
                  backgroundColor: hasEnded ? theme.primary : "transparent",
                },
              ]}
            >
              {hasEnded ? (
                <Feather name="check" size={16} color={theme.buttonText} />
              ) : null}
            </View>
          </Pressable>

          {hasEnded ? (
            <>
              <View
                style={[styles.separator, { backgroundColor: theme.divider }]}
              />
              <DatePicker
                label="Period Ended"
                value={endDate || new Date()}
                onChange={setEndDate}
                minimumDate={startDate}
                maximumDate={new Date()}
              />
            </>
          ) : null}
        </AppCard>

        <AppCard style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Feather name="info" size={18} color={theme.primary} />
            <AppText type="body" color="secondary" style={styles.infoText}>
              The more periods you log, the more accurate your predictions will
              be. We recommend logging at least 3 cycles.
            </AppText>
          </View>
        </AppCard>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            paddingBottom: insets.bottom + Spacing.lg,
            backgroundColor: theme.background,
            borderTopColor: theme.divider,
          },
        ]}
      >
        <AppButton
          onPress={handleSave}
          disabled={saving}
          style={styles.saveButton}
        >
          {saving ? "Saving..." : "Save Period"}
        </AppButton>
      </View>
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
    paddingBottom: 100,
  },
  title: {
    marginBottom: Spacing.xs,
  },
  subtitle: {
    marginBottom: Spacing.xl,
  },
  dateCard: {
    marginBottom: Spacing.md,
  },
  cardTitle: {
    marginBottom: Spacing.md,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  toggleLeft: {
    flex: 1,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  separator: {
    height: 1,
    marginVertical: Spacing.md,
  },
  infoCard: {
    marginBottom: Spacing.lg,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  infoText: {
    flex: 1,
    marginLeft: Spacing.sm,
    lineHeight: 22,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: Spacing.lg,
    paddingHorizontal: Spacing.screenPadding,
    borderTopWidth: 1,
  },
  saveButton: {
    width: "100%",
  },
});
