import React, { useState } from "react";
import {
  StyleSheet,
  View,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { AppText } from "@/components/AppText";
import { AppButton } from "@/components/AppButton";
import { AppCard } from "@/components/AppCard";
import { AppInput } from "@/components/AppInput";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { useApp } from "@/contexts/AppContext";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const DANGER_RED = "#E53E3E";
const DANGER_BG = "#FFF5F5";
const DANGER_BORDER = "#FED7D7";

export default function DeleteAllDataScreen() {
  const { theme } = useTheme();
  const { resetApp } = useApp();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<NavigationProp>();

  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState(false);

  const isConfirmed = confirmText.toUpperCase() === "DELETE";

  const handleDelete = async () => {
    if (!isConfirmed || deleting) return;
    setDeleting(true);

    try {
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      }

      const allKeys = await AsyncStorage.getAllKeys();
      const appKeys = allKeys.filter((key) => key.startsWith("@macromuse"));
      await AsyncStorage.multiRemove(appKeys);

      await resetApp();

      setDeleted(true);

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      setTimeout(() => {
        navigation.reset({
          index: 0,
          routes: [{ name: "Main", params: { screen: "Dashboard" } }],
        });
      }, 1500);
    } catch (error) {
      console.error("Delete error:", error);
      setDeleting(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <KeyboardAwareScrollViewCompat
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: headerHeight + Spacing.lg,
            paddingBottom: insets.bottom + Spacing.xl,
          },
        ]}
      >
        {deleted ? (
          <View style={styles.successSection}>
            <View
              style={[
                styles.iconCircleLarge,
                { backgroundColor: theme.primary + "15" },
              ]}
            >
              <Feather name="check" size={32} color={theme.primary} />
            </View>
            <AppText type="titleLarge" style={styles.successTitle}>
              All data deleted
            </AppText>
            <AppText type="body" color="secondary">
              Returning to home...
            </AppText>
          </View>
        ) : (
          <>
            <View style={styles.warningHeader}>
              <View
                style={[
                  styles.iconCircleLarge,
                  { backgroundColor: DANGER_BG },
                ]}
              >
                <Feather name="alert-triangle" size={32} color={DANGER_RED} />
              </View>
              <AppText type="titleLarge" style={styles.title}>
                Delete all data
              </AppText>
            </View>

            <View
              style={[
                styles.warningCard,
                {
                  backgroundColor: DANGER_BG,
                  borderColor: DANGER_BORDER,
                },
              ]}
            >
              <AppText
                type="body"
                style={[styles.warningText, { color: "#742A2A" }]}
              >
                This permanently deletes all of your data on this device,
                including food logs, workouts, fasting history, and settings.
              </AppText>
              <View style={styles.warningDivider} />
              <View style={styles.warningEmphasisRow}>
                <Feather name="x-circle" size={16} color={DANGER_RED} />
                <AppText
                  type="bodyMedium"
                  style={[styles.warningEmphasis, { color: DANGER_RED }]}
                >
                  This cannot be undone.
                </AppText>
              </View>
            </View>

            <AppCard style={styles.whatGoesCard}>
              <AppText type="sectionTitle" style={styles.sectionTitle}>
                What will be deleted
              </AppText>
              {[
                { icon: "book-open", label: "Food logs and diary entries" },
                { icon: "activity", label: "Workouts and exercise history" },
                { icon: "clock", label: "Fasting sessions" },
                { icon: "bar-chart-2", label: "Measurements and progress" },
                { icon: "settings", label: "All settings and preferences" },
              ].map((item) => (
                <View
                  key={item.label}
                  style={[
                    styles.deleteItem,
                    { borderBottomColor: theme.divider },
                  ]}
                >
                  <Feather
                    name={item.icon as any}
                    size={16}
                    color={theme.textSecondary}
                  />
                  <AppText
                    type="body"
                    color="secondary"
                    style={styles.deleteItemText}
                  >
                    {item.label}
                  </AppText>
                </View>
              ))}
            </AppCard>

            <AppCard style={styles.confirmCard}>
              <AppText type="sectionTitle" style={styles.sectionTitle}>
                Confirm deletion
              </AppText>
              <AppText type="body" color="secondary" style={styles.confirmLabel}>
                Type DELETE to enable the delete button
              </AppText>
              <AppInput
                placeholder="Type DELETE"
                value={confirmText}
                onChangeText={setConfirmText}
                autoCapitalize="characters"
                autoCorrect={false}
                containerStyle={styles.inputContainer}
              />
            </AppCard>

            <View style={styles.buttonRow}>
              <AppButton
                variant="secondary"
                onPress={() => navigation.goBack()}
                style={styles.cancelButton}
              >
                Cancel
              </AppButton>
              <AppButton
                onPress={handleDelete}
                disabled={!isConfirmed || deleting}
                style={[
                  styles.deleteButton,
                  {
                    backgroundColor: isConfirmed ? DANGER_RED : theme.divider,
                  },
                ]}
              >
                {deleting ? "Deleting..." : "Delete everything"}
              </AppButton>
            </View>
          </>
        )}
      </KeyboardAwareScrollViewCompat>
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
  warningHeader: {
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  iconCircleLarge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.lg,
  },
  title: {
    textAlign: "center",
  },
  warningCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.lg,
  },
  warningText: {
    lineHeight: 22,
  },
  warningDivider: {
    height: 1,
    backgroundColor: DANGER_BORDER,
    marginVertical: Spacing.md,
  },
  warningEmphasisRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  warningEmphasis: {
    fontWeight: "600",
  },
  whatGoesCard: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  deleteItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm + 2,
    borderBottomWidth: 1,
    gap: Spacing.sm,
  },
  deleteItemText: {
    flex: 1,
  },
  confirmCard: {
    marginBottom: Spacing.xl,
  },
  confirmLabel: {
    marginBottom: Spacing.md,
  },
  inputContainer: {
    marginBottom: 0,
  },
  buttonRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  cancelButton: {
    flex: 1,
  },
  deleteButton: {
    flex: 1,
  },
  successSection: {
    alignItems: "center",
    paddingTop: 60,
  },
  successTitle: {
    marginBottom: Spacing.xs,
  },
});
