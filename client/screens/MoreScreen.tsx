import React, { useState, useEffect } from "react";
import { StyleSheet, View, ScrollView } from "react-native";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { ListRow } from "@/components/ListRow";
import { useTheme } from "@/hooks/useTheme";
import { useApp } from "@/contexts/AppContext";
import { Spacing } from "@/constants/theme";
import { ChallengeStorage } from "@/lib/storage";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function MoreScreen() {
  const { theme } = useTheme();
  const { profile, settings, updateSettings } = useApp();
  const tabBarHeight = useBottomTabBarHeight();
  const navigation = useNavigation<NavigationProp>();
  const [hasActiveChallenge, setHasActiveChallenge] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      ChallengeStorage.getConfig().then((cfg) => {
        setHasActiveChallenge(!!cfg?.isActive);
      });
    }, [])
  );

  const handleChallengeToggle = async (value: boolean) => {
    if (value) {
      const existingConfig = await ChallengeStorage.getConfig();
      if (existingConfig?.isActive) {
        await updateSettings({ challengeEnabled: true });
      } else {
        navigation.navigate("ChallengeOnboarding");
      }
    } else {
      await updateSettings({ challengeEnabled: false });
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: Spacing.lg,
          paddingBottom: tabBarHeight + 80,
        },
      ]}
    >
      <View style={styles.section}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>
          Account
        </AppText>
        <AppCard noPadding>
          <ListRow
            icon="user"
            label="Profile"
            subtitle={profile?.displayName || "Set up your profile"}
            onPress={() => navigation.navigate("EditProfile")}
          />
          <ListRow
            icon="target"
            label="Goals"
            subtitle="Macro and calorie targets"
            onPress={() => navigation.navigate("EditMacros")}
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
            onPress={() => navigation.navigate("ThemePicker")}
          />
        </AppCard>
      </View>

      <View style={styles.section}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>
          Nutrition Library
        </AppText>
        <AppCard noPadding>
          <ListRow
            icon="book-open"
            label="My Foods"
            onPress={() => navigation.navigate("MyFoods")}
          />
          <ListRow
            icon="layers"
            label="Meals"
            onPress={() => navigation.navigate("Meals")}
          />
          <ListRow
            icon="heart"
            label="Favorites"
            onPress={() => navigation.navigate("Favorites")}
          />
        </AppCard>
      </View>

      <View style={styles.section}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>
          Tracking
        </AppText>
        <AppCard noPadding>
          {settings.cycleTrackingEnabled ? (
            <ListRow
              icon="calendar"
              label="Cycle"
              onPress={() => navigation.navigate("CycleOverview")}
            />
          ) : null}
          {settings.vitaminTrackingEnabled ? (
            <ListRow
              icon="heart"
              label="Vitamins"
              onPress={() => navigation.navigate("Vitamins")}
            />
          ) : null}
          <ListRow
            icon="clock"
            label="Fasting"
            onPress={() => navigation.navigate("Fasting")}
          />
          <ListRow
            icon="bar-chart-2"
            label="Measurements"
            onPress={() => navigation.navigate("Measurements")}
          />
          <ListRow
            icon="camera"
            label="Progress Photos"
            onPress={() => navigation.navigate("ProgressPhotos")}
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
            icon="heart"
            label="Vitamin Tracking"
            toggle={{
              value: settings.vitaminTrackingEnabled,
              onValueChange: (value) =>
                updateSettings({ vitaminTrackingEnabled: value }),
            }}
          />
          <ListRow
            icon="bell"
            label="Fasting Reminders"
            toggle={{
              value: settings.fastingRemindersEnabled,
              onValueChange: (value) =>
                updateSettings({ fastingRemindersEnabled: value }),
            }}
          />
          <ListRow
            icon="award"
            label="75 Challenge"
            toggle={{
              value: settings.challengeEnabled,
              onValueChange: handleChallengeToggle,
            }}
          />
          <ListRow
            icon="droplet"
            label="Water Tracking"
            toggle={{
              value: settings.waterTrackingEnabled,
              onValueChange: (value) =>
                updateSettings({ waterTrackingEnabled: value }),
            }}
          />
          {settings.waterTrackingEnabled ? (
            <ListRow
              icon="target"
              label="Daily Water Goal"
              subtitle={
                settings.waterGoalOz
                  ? `${settings.waterGoalOz} oz`
                  : "Not set"
              }
              onPress={() => navigation.navigate("EditWaterGoal")}
            />
          ) : null}
        </AppCard>
      </View>


      <View style={styles.section}>
        <AppText type="sectionTitle" style={styles.sectionTitle}>
          Data
        </AppText>
        <AppCard noPadding>
          <ListRow
            icon="download"
            label="Export Data"
            onPress={() => navigation.navigate("ExportData")}
          />
          <ListRow
            icon="trash-2"
            label="Delete All Data"
            onPress={() => navigation.navigate("DeleteAllData")}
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
            label="Terms and Conditions"
            onPress={() => navigation.navigate("ViewTerms")}
          />
          <ListRow
            icon="help-circle"
            label="Help"
            onPress={() => navigation.navigate("Help")}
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
});
