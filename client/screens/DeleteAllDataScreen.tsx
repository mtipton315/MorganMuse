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
        <AppText type="titleLarge" style={styles.title}>
          Delete all data
        </AppText>

        {deleted ? (
          <AppCard style={styles.successCard}>
            <AppText type="bodyMedium" style={styles.successText}>
              All data deleted
            </AppText>
            <AppText type="caption" color="secondary">
              Returning to home...
            </AppText>
          </AppCard>
        ) : (
          <>
            <AppCard style={styles.warningCard}>
              <AppText type="body" style={styles.warningText}>
                This permanently deletes all of your data on this device, including food logs, workouts, fasting history, and settings.
              </AppText>
              <AppText type="bodyMedium" style={styles.warningEmphasis}>
                This cannot be undone.
              </AppText>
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
                    backgroundColor: isConfirmed ? "#E53E3E" : theme.divider,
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
  title: {
    marginBottom: Spacing.lg,
  },
  warningCard: {
    marginBottom: Spacing.lg,
  },
  warningText: {
    marginBottom: Spacing.sm,
  },
  warningEmphasis: {
    fontWeight: "600",
  },
  confirmCard: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    marginBottom: Spacing.sm,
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
  successCard: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
  },
  successText: {
    marginBottom: Spacing.xs,
  },
});
