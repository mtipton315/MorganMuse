import React, { useState } from "react";
import { StyleSheet, View, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppButton } from "@/components/AppButton";
import { AppInput } from "@/components/AppInput";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { useApp } from "@/contexts/AppContext";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

function getInitials(name: string): string {
  if (!name.trim()) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function EditProfileScreen() {
  const { theme } = useTheme();
  const { profile, setProfile } = useApp();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<NavigationProp>();

  const [displayName, setDisplayName] = useState(profile?.displayName || "");
  const [saving, setSaving] = useState(false);

  const isValid = displayName.trim().length > 0;
  const initials = getInitials(displayName || profile?.displayName || "");

  const handleSave = async () => {
    if (saving || !isValid) return;
    setSaving(true);

    try {
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      await setProfile({
        ...profile!,
        displayName: displayName.trim(),
      });

      navigation.goBack();
    } catch (error) {
      console.error("Error saving profile:", error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <KeyboardAwareScrollViewCompat
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingTop: headerHeight + Spacing.lg },
        ]}
      >
        <View style={styles.avatarSection}>
          <View
            style={[
              styles.avatarCircle,
              { backgroundColor: theme.primary + "15" },
            ]}
          >
            <AppText
              type="titleLarge"
              style={[styles.avatarText, { color: theme.primary }]}
            >
              {initials}
            </AppText>
          </View>
          <View
            style={[
              styles.avatarBadge,
              { backgroundColor: theme.primary },
            ]}
          >
            <Feather name="edit-2" size={12} color={theme.buttonText} />
          </View>
        </View>

        <AppText type="titleLarge" style={styles.title}>
          Edit Profile
        </AppText>
        <AppText type="body" color="secondary" style={styles.subtitle}>
          Update your display name
        </AppText>

        <AppCard style={styles.formCard}>
          <AppInput
            label="Display Name"
            placeholder="Enter your name"
            value={displayName}
            onChangeText={setDisplayName}
            autoCapitalize="words"
            containerStyle={styles.input}
          />
        </AppCard>

        <AppCard style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Feather name="shield" size={18} color={theme.primary} />
            <AppText type="body" color="secondary" style={styles.infoText}>
              Your display name is only stored locally on your device and is used
              to personalize your experience.
            </AppText>
          </View>
        </AppCard>
      </KeyboardAwareScrollViewCompat>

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
          disabled={saving || !isValid}
          style={styles.saveButton}
        >
          {saving ? "Saving..." : "Save Changes"}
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
  avatarSection: {
    alignItems: "center",
    marginBottom: Spacing.xl,
    position: "relative",
  },
  avatarCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 36,
    fontWeight: "700",
  },
  avatarBadge: {
    position: "absolute",
    bottom: 0,
    right: "50%",
    marginRight: -48,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    marginBottom: Spacing.xs,
    textAlign: "center",
  },
  subtitle: {
    marginBottom: Spacing.xl,
    textAlign: "center",
  },
  formCard: {
    marginBottom: Spacing.lg,
  },
  input: {
    marginBottom: 0,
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
