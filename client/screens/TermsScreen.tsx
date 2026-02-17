import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  View,
  ScrollView,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Pressable,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { AppButton } from "@/components/AppButton";
import { AppCard } from "@/components/AppCard";
import { useTheme } from "@/hooks/useTheme";
import { useApp } from "@/contexts/AppContext";
import { Spacing, BorderRadius } from "@/constants/theme";

const TERMS_CONTENT = [
  {
    title: "1. Privacy First",
    content:
      "Your privacy is our top priority. MorganMuse is designed to keep your personal health data under your control at all times. We do not sell, share, or monetize your personal information.",
  },
  {
    title: "2. Local Storage Default",
    content:
      "All your personal health logs including food logs, fasting sessions, workouts, measurements, progress photos, and cycle history are stored locally on your device. We do not store your health logs in the cloud.",
  },
  {
    title: "3. Optional Community Food Contribution",
    content:
      "If you choose to contribute to our Community Food Library, we may store anonymized food metadata (nutritional information only) to help improve the shared library. This is completely optional and off by default. No personal information or usage patterns are ever uploaded.",
  },
  {
    title: "4. Ad-Free Experience",
    content:
      "MorganMuse is currently ad-free. We do not display any advertisements within the app and we do not use your health data for ad targeting. If this ever changes, we will update these terms in advance.",
  },
  {
    title: "5. No Medical Advice Disclaimer",
    content:
      "MorganMuse is designed as a wellness tracking tool, not a medical device. The information provided by this app is for general informational purposes only and should not be considered medical advice. Always consult with a qualified healthcare provider before making any changes to your diet, exercise, or health regimen.",
  },
  {
    title: "6. Export and Delete",
    content:
      "You have full control over your data. You can export all your local data at any time in a readable format. You can also delete all your data from the app whenever you choose. Once deleted, data cannot be recovered.",
  },
  {
    title: "7. Age Requirement",
    content:
      "You must be at least 13 years old to use MorganMuse. By using this app, you confirm that you meet this age requirement.",
  },
  {
    title: "8. Contact",
    content:
      "If you have any questions about these terms or the app, please contact us at morganapps.co@gmail.com",
  },
];

export default function TermsScreen() {
  const { theme } = useTheme();
  const { setTermsAccepted } = useApp();
  const insets = useSafeAreaInsets();
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
  const [isChecked, setIsChecked] = useState(false);

  useEffect(() => {
    if (Platform.OS === "web") {
      const timer = setTimeout(() => {
        setHasScrolledToBottom(true);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const paddingToBottom = 100;
    const isAtBottom =
      layoutMeasurement.height + contentOffset.y >=
      contentSize.height - paddingToBottom;

    if (isAtBottom && !hasScrolledToBottom) {
      setHasScrolledToBottom(true);
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    }
  };

  const toggleCheck = () => {
    if (hasScrolledToBottom) {
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      setIsChecked(!isChecked);
    }
  };

  const handleContinue = () => {
    if (isChecked) {
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      setTermsAccepted(true);
    }
  };

  return (
    <View
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <View
        style={[styles.header, { paddingTop: insets.top + Spacing.lg }]}
      >
        <AppText type="titleLarge">Terms and Conditions</AppText>
        <AppText type="body" color="secondary" style={styles.subtitle}>
          Please read and accept to continue
        </AppText>
      </View>

      <AppCard style={styles.termsCard}>
        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={true}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          testID="terms-scroll-view"
        >
          {TERMS_CONTENT.map((section, index) => (
            <View key={index} style={styles.section}>
              <AppText type="bodyMedium" style={styles.sectionTitle}>
                {section.title}
              </AppText>
              <AppText type="body" color="secondary">
                {section.content}
              </AppText>
            </View>
          ))}
          <View style={styles.scrollPadding} />
        </ScrollView>
      </AppCard>

      {!hasScrolledToBottom ? (
        <AppText
          type="caption"
          color="secondary"
          style={styles.scrollHint}
        >
          Scroll to the bottom to enable agreement
        </AppText>
      ) : null}

      <View
        style={[
          styles.footer,
          { paddingBottom: insets.bottom + Spacing.lg },
        ]}
      >
        <Pressable
          onPress={toggleCheck}
          style={[
            styles.checkboxRow,
            { opacity: hasScrolledToBottom ? 1 : 0.5 },
          ]}
          disabled={!hasScrolledToBottom}
          testID="terms-checkbox"
          accessibilityRole="checkbox"
          accessibilityState={{ checked: isChecked }}
        >
          <View
            style={[
              styles.checkbox,
              {
                borderColor: isChecked ? theme.primary : theme.divider,
                backgroundColor: isChecked ? theme.primary : "transparent",
              },
            ]}
          >
            {isChecked ? (
              <Feather name="check" size={16} color={theme.buttonText} />
            ) : null}
          </View>
          <AppText type="body">I agree to the Terms and Conditions</AppText>
        </Pressable>

        <AppButton
          onPress={handleContinue}
          disabled={!isChecked}
          style={styles.continueButton}
          testID="terms-continue-button"
        >
          Continue
        </AppButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.screenPadding,
    paddingBottom: Spacing.lg,
  },
  subtitle: {
    marginTop: Spacing.xs,
  },
  termsCard: {
    flex: 1,
    marginHorizontal: Spacing.screenPadding,
    padding: 0,
    overflow: "hidden",
  },
  scrollView: {
    flex: 1,
    padding: Spacing.lg,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    marginBottom: Spacing.sm,
  },
  scrollPadding: {
    height: Spacing.xl,
  },
  scrollHint: {
    textAlign: "center",
    marginTop: Spacing.md,
    paddingHorizontal: Spacing.screenPadding,
  },
  footer: {
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: Spacing.lg,
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.lg,
    cursor: "pointer",
  } as any,
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  continueButton: {
    width: "100%",
  },
});
