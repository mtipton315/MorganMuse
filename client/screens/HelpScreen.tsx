import React from "react";
import { StyleSheet, View, ScrollView, Linking } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";

import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppButton } from "@/components/AppButton";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

function SectionHeader({
  icon,
  title,
  theme,
}: {
  icon: string;
  title: string;
  theme: any;
}) {
  return (
    <View style={sectionStyles.header}>
      <View
        style={[
          sectionStyles.iconCircle,
          { backgroundColor: theme.primary + "15" },
        ]}
      >
        <Feather name={icon as any} size={16} color={theme.primary} />
      </View>
      <AppText type="sectionTitle">{title}</AppText>
    </View>
  );
}

function TopicHeader({
  icon,
  title,
  theme,
  style,
}: {
  icon: string;
  title: string;
  theme: any;
  style?: any;
}) {
  return (
    <View style={[topicStyles.row, style]}>
      <Feather
        name={icon as any}
        size={15}
        color={theme.textSecondary}
        style={topicStyles.icon}
      />
      <AppText type="h4">{title}</AppText>
    </View>
  );
}

export default function HelpScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();

  const handleContactSupport = () => {
    Linking.openURL("mailto:morganapps.co@gmail.com");
  };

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
      <View style={styles.section}>
        <AppText type="titleLarge" style={styles.mainTitle}>
          Help
        </AppText>
        <AppText type="body" color="secondary" style={styles.welcome}>
          This app is designed to be simple, private, and flexible. You do not
          need to log perfectly for it to work for you. Use what helps. Ignore
          what doesn't.
        </AppText>
      </View>

      <AppCard style={styles.card}>
        <SectionHeader icon="zap" title="Quick Start" theme={theme} />

        <TopicHeader icon="search" title="Logging Food" theme={theme} />
        <AppText type="body" color="secondary" style={styles.paragraph}>
          You can log food in a few different ways. Use whichever is fastest for
          you.
        </AppText>
        <View style={styles.bulletList}>
          <BulletPoint text="Search for a food" theme={theme} />
          <BulletPoint text="Scan a nutrition label" theme={theme} />
          <BulletPoint text="Use voice logging" theme={theme} />
          <BulletPoint text="Manually add a custom food or recipe" theme={theme} />
        </View>
        <AppText type="body" color="secondary" style={styles.paragraph}>
          Food can be logged from:
        </AppText>
        <View style={styles.bulletList}>
          <BulletPoint text="The + button" theme={theme} />
          <BulletPoint text="The Diary screen" theme={theme} />
          <BulletPoint text="A specific meal like Breakfast, Lunch, Dinner, or Snack" theme={theme} />
        </View>
        <AppText type="body" color="secondary" style={styles.paragraph}>
          Once logged, your macros and calories update automatically.
        </AppText>
      </AppCard>

      <AppCard style={styles.card}>
        <TopicHeader icon="camera" title="Scanning a Nutrition Label" theme={theme} />
        <AppText type="body" color="secondary" style={styles.paragraph}>
          Use Scan Label to log packaged foods quickly.
        </AppText>
        <AppText type="body" style={styles.tipsHeader}>
          Tips for best results:
        </AppText>
        <View style={styles.bulletList}>
          <BulletPoint text="Hold the label flat" theme={theme} />
          <BulletPoint text="Use bright lighting" theme={theme} />
          <BulletPoint text="Fill the frame with the nutrition facts panel" theme={theme} />
          <BulletPoint text="Avoid glare or shadows" theme={theme} />
        </View>
        <AppText type="body" color="secondary" style={styles.paragraph}>
          After scanning, you'll see a review screen where you can edit values
          if needed, save the food to My Foods, or save and log it immediately.
        </AppText>
        <AppText type="body" color="secondary" style={styles.paragraph}>
          If scanning doesn't work, you can always switch to manual entry.
        </AppText>
      </AppCard>

      <AppCard style={styles.card}>
        <TopicHeader icon="mic" title="Voice Logging" theme={theme} />
        <AppText type="body" color="secondary" style={styles.paragraph}>
          Voice logging is meant for brain dump style logging.
        </AppText>
        <AppText type="body" color="secondary" style={styles.example}>
          Example: "One Greek yogurt, twelve ounces. One handful of granola."
        </AppText>
        <AppText type="body" color="secondary" style={styles.paragraph}>
          The app will separate items into individual entries so you can review
          and log them one by one. You are always in control before anything is
          saved.
        </AppText>
      </AppCard>

      <AppCard style={styles.card}>
        <TopicHeader icon="layers" title="Recipes and Meals" theme={theme} />
        <AppText type="body" color="secondary" style={styles.paragraph}>
          You can save meals and recipes you eat often.
        </AppText>
        <AppText type="body" color="secondary" style={styles.paragraph}>
          Recipes can include multiple ingredients, individual ingredient
          macros, and custom serving sizes.
        </AppText>
        <AppText type="body" color="secondary" style={styles.paragraph}>
          When logging a recipe, you can log one serving or adjust portions
          easily.
        </AppText>
      </AppCard>

      <AppCard style={styles.card}>
        <TopicHeader icon="clock" title="Fasting" theme={theme} />
        <AppText type="body" color="secondary" style={styles.paragraph}>
          If fasting is enabled, you can start and stop fasts manually, set a
          specific fasting duration, and track elapsed or remaining time.
        </AppText>
        <AppText type="body" color="secondary" style={styles.paragraph}>
          Fasting is optional and can be turned off at any time in settings.
        </AppText>
      </AppCard>

      <AppCard style={styles.card}>
        <TopicHeader icon="calendar" title="Cycle Tracking" theme={theme} />
        <AppText type="body" color="secondary" style={styles.paragraph}>
          Cycle tracking is optional and fully private.
        </AppText>
        <AppText type="body" color="secondary" style={styles.paragraph}>
          If enabled, the app can track cycle length, predict upcoming phases,
          and show gentle daily insights on the home screen.
        </AppText>
        <AppText type="body" color="secondary" style={styles.paragraph}>
          Cycle information is based on percentages of your unique cycle length
          and does not require a fixed number of days.
        </AppText>
        <AppText type="body" color="secondary" style={styles.paragraph}>
          You can toggle this feature on or off in settings at any time.
        </AppText>
      </AppCard>

      <AppCard style={styles.card}>
        <TopicHeader icon="target" title="Goals and Progress" theme={theme} />
        <AppText type="body" color="secondary" style={styles.paragraph}>
          You can set goals for calories, protein, carbs, fat, and weight
          change.
        </AppText>
        <AppText type="body" color="secondary" style={styles.paragraph}>
          Progress indicators are optional and can be hidden if you prefer a
          less visual experience.
        </AppText>
      </AppCard>

      <AppCard style={styles.card}>
        <SectionHeader icon="shield" title="Privacy and Your Data" theme={theme} />
        <View style={styles.bulletList}>
          <BulletPoint text="All data is stored locally on your device" theme={theme} />
          <BulletPoint text="Nothing is uploaded to the cloud without your action" theme={theme} />
          <BulletPoint text="Photos used for label scanning are not saved unless you choose to save them" theme={theme} />
          <BulletPoint text="You can export your data at any time" theme={theme} />
          <BulletPoint text="You can delete all data at any time" theme={theme} />
        </View>
        <AppText type="body" color="secondary" style={styles.paragraph}>
          If you delete your data, it is permanently removed from your device.
        </AppText>
      </AppCard>

      <AppCard style={styles.card}>
        <SectionHeader icon="tool" title="Troubleshooting" theme={theme} />

        <TopicHeader icon="search" title="Food Search Is Empty" theme={theme} />
        <AppText type="body" color="secondary" style={styles.paragraph}>
          If a food doesn't appear in search, try a simpler name, check My Foods
          or Favorites, or add it manually or scan the label.
        </AppText>
        <AppText type="body" color="secondary" style={styles.paragraph}>
          Not every food exists in the database yet.
        </AppText>

        <TopicHeader
          icon="camera-off"
          title="Label Scan Isn't Working"
          theme={theme}
          style={{ marginTop: Spacing.lg }}
        />
        <AppText type="body" color="secondary" style={styles.paragraph}>
          If scanning fails, improve lighting, fill the frame with the label,
          try choosing a photo instead of the camera, or use manual entry if
          needed.
        </AppText>
        <AppText type="body" color="secondary" style={styles.paragraph}>
          Label scan accuracy depends on image clarity.
        </AppText>

        <TopicHeader
          icon="save"
          title="Data Isn't Saving"
          theme={theme}
          style={{ marginTop: Spacing.lg }}
        />
        <AppText type="body" color="secondary" style={styles.paragraph}>
          If something doesn't appear after logging, confirm you tapped Log
          Food, check the correct date and meal, and restart the app if needed.
        </AppText>
        <AppText type="body" color="secondary" style={styles.paragraph}>
          If issues persist, reach out to support.
        </AppText>
      </AppCard>

      <AppCard style={styles.card}>
        <SectionHeader icon="mail" title="Contact Support" theme={theme} />
        <AppText type="body" color="secondary" style={styles.paragraph}>
          Need help or found a bug?
        </AppText>
        <AppButton onPress={handleContactSupport} style={styles.emailButton}>
          Email morganapps.co@gmail.com
        </AppButton>
        <AppText type="body" color="secondary" style={styles.paragraph}>
          When possible, include what you were trying to do, what happened
          instead, and your device type.
        </AppText>
        <AppText type="body" style={styles.signoff}>
          We read every message.
        </AppText>
      </AppCard>
    </ScrollView>
  );
}

function BulletPoint({ text, theme }: { text: string; theme: any }) {
  return (
    <View style={bulletStyles.row}>
      <View style={[bulletStyles.dot, { backgroundColor: theme.primary }]} />
      <AppText type="body" color="secondary" style={bulletStyles.text}>
        {text}
      </AppText>
    </View>
  );
}

const sectionStyles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
});

const topicStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  icon: {
    marginRight: Spacing.sm,
  },
});

const bulletStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: Spacing.xs,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 7,
    marginRight: Spacing.sm,
  },
  text: {
    flex: 1,
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.screenPadding,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  mainTitle: {
    marginBottom: Spacing.sm,
  },
  welcome: {
    lineHeight: 22,
  },
  card: {
    marginBottom: Spacing.lg,
  },
  paragraph: {
    marginBottom: Spacing.sm,
    lineHeight: 22,
  },
  bulletList: {
    marginBottom: Spacing.sm,
  },
  tipsHeader: {
    marginBottom: Spacing.xs,
  },
  example: {
    fontStyle: "italic",
    marginBottom: Spacing.sm,
  },
  emailButton: {
    marginVertical: Spacing.md,
  },
  signoff: {
    fontStyle: "italic",
    marginTop: Spacing.sm,
  },
});
