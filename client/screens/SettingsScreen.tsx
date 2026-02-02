import React from "react";
import { StyleSheet, View, ScrollView, Alert, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { ListRow } from "@/components/ListRow";
import { useTheme } from "@/hooks/useTheme";
import { useApp } from "@/contexts/AppContext";
import { clearAllData } from "@/lib/storage";
import { Spacing, Themes } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const themeDisplayNames = {
  midnight: "Midnight Mode",
  rose: "Rosé Mode",
  maison: "Maison Mode",
};

export default function SettingsScreen() {
  const { theme, themeName, setThemeName } = useTheme();
  const { profile, settings, updateSettings, setTermsAccepted, setOnboardingComplete } = useApp();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const navigation = useNavigation<NavigationProp>();

  const handleThemeChange = () => {
    navigation.navigate("ThemePicker");
  };

  const handleDeleteData = () => {
    if (Platform.OS === "web") {
      if (confirm("Are you sure you want to delete all your data? This cannot be undone.")) {
        performDeleteData();
      }
    } else {
      Alert.alert(
        "Delete All Data",
        "Are you sure you want to delete all your data? This action cannot be undone.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delete",
            style: "destructive",
            onPress: performDeleteData,
          },
        ]
      );
    }
  };

  const performDeleteData = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    await clearAllData();
    await setTermsAccepted(false);
    await setOnboardingComplete(false);
  };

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
    >
      <View style={styles.section}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>
          Profile
        </AppText>
        <AppCard noPadding>
          <ListRow
            icon="user"
            label={profile?.displayName || "Set up profile"}
            subtitle="Display name"
            onPress={() => navigation.navigate("EditProfile")}
            showChevron
          />
          <ListRow
            icon="target"
            label="Macro Targets"
            subtitle="Edit daily goals"
            onPress={() => navigation.navigate("EditMacros")}
            showChevron
          />
        </AppCard>
      </View>

      <View style={styles.section}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>
          Appearance
        </AppText>
        <AppCard noPadding>
          <ListRow
            icon="sun"
            label="Theme"
            onPress={handleThemeChange}
            showChevron
            rightElement={
              <View style={styles.themePreview}>
                <View
                  style={[
                    styles.themeDot,
                    { backgroundColor: Themes[themeName].primary },
                  ]}
                />
                <AppText type="caption" color="secondary">
                  {themeDisplayNames[themeName]}
                </AppText>
              </View>
            }
          />
        </AppCard>
      </View>

      <View style={styles.section}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>
          Features
        </AppText>
        <AppCard noPadding>
          <ListRow
            icon="calendar"
            label="Cycle Tracking"
            toggle={{
              value: settings.cycleTrackingEnabled,
              onValueChange: (value) =>
                updateSettings({ cycleTrackingEnabled: value }),
            }}
          />
          {settings.cycleTrackingEnabled ? (
            <ListRow
              icon="info"
              label="Enable Cycle Tips"
              subtitle="Show 'What helps today' suggestions"
              toggle={{
                value: settings.cycleTipsEnabled,
                onValueChange: (value) =>
                  updateSettings({ cycleTipsEnabled: value }),
              }}
            />
          ) : null}
          <ListRow
            icon="bell"
            label="Fasting Reminders"
            toggle={{
              value: settings.fastingRemindersEnabled,
              onValueChange: (value) =>
                updateSettings({ fastingRemindersEnabled: value }),
            }}
          />
        </AppCard>
      </View>

      <View style={styles.section}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>
          Privacy & Security
        </AppText>
        <AppCard noPadding>
          <ListRow
            icon="lock"
            label="App Lock"
            subtitle="Protect sensitive screens"
            toggle={{
              value: settings.appLockEnabled,
              onValueChange: (value) =>
                updateSettings({ appLockEnabled: value }),
            }}
          />
          <ListRow
            icon="users"
            label="Community Contribution"
            subtitle="Share anonymous food data"
            toggle={{
              value: settings.communityContributionEnabled,
              onValueChange: (value) =>
                updateSettings({ communityContributionEnabled: value }),
            }}
          />
          <ListRow
            icon="image"
            label="Keep Label Photos"
            subtitle="Store reference photos locally"
            toggle={{
              value: settings.keepLabelPhotoEnabled,
              onValueChange: (value) =>
                updateSettings({ keepLabelPhotoEnabled: value }),
            }}
          />
        </AppCard>
      </View>

      <View style={styles.section}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>
          Progress
        </AppText>
        <AppCard noPadding>
          <ListRow
            icon="target"
            label="Weight Goal"
            onPress={() => navigation.navigate("WeightGoal")}
            showChevron
          />
          <ListRow
            icon="minus"
            label="Measurements"
            onPress={() => navigation.navigate("Measurements")}
            showChevron
          />
          <ListRow
            icon="camera"
            label="Progress Photos"
            onPress={() => navigation.navigate("ProgressPhotos")}
            showChevron
          />
        </AppCard>
      </View>

      {settings.cycleTrackingEnabled ? (
        <View style={styles.section}>
          <AppText type="sectionTitle" style={styles.sectionTitle}>
            Cycle
          </AppText>
          <AppCard noPadding>
            <ListRow
              icon="heart"
              label="Cycle Overview"
              onPress={() => navigation.navigate("CycleOverview")}
              showChevron
            />
            <ListRow
              icon="plus-circle"
              label="Add Period"
              onPress={() => navigation.navigate("AddPeriod")}
              showChevron
            />
          </AppCard>
        </View>
      ) : null}

      <View style={styles.section}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>
          Data
        </AppText>
        <AppCard noPadding>
          <ListRow
            icon="download"
            label="Export Data"
            onPress={() => navigation.navigate("ExportData")}
            showChevron
          />
          <ListRow
            icon="trash-2"
            label="Delete All Data"
            onPress={handleDeleteData}
            showChevron
          />
        </AppCard>
      </View>

      <View style={styles.section}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>
          About
        </AppText>
        <AppCard noPadding>
          <ListRow
            icon="file-text"
            label="Terms & Conditions"
            onPress={() => navigation.navigate("ViewTerms")}
            showChevron
          />
          <ListRow
            icon="info"
            label="Version"
            rightElement={
              <AppText type="caption" color="secondary">
                1.0.0
              </AppText>
            }
          />
        </AppCard>
      </View>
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
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  themePreview: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: Spacing.sm,
  },
  themeDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: Spacing.sm,
  },
});
