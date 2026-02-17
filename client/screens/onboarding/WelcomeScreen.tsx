import React from "react";
import { StyleSheet, View, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";

import { AppText } from "@/components/AppText";
import { AppButton } from "@/components/AppButton";
import { useTheme } from "@/hooks/useTheme";
import { Spacing } from "@/constants/theme";
import { OnboardingStackParamList } from "@/navigation/OnboardingNavigator";

type NavigationProp = NativeStackNavigationProp<OnboardingStackParamList, "Welcome">;

export default function WelcomeScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();

  return (
    <View
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <View style={[styles.content, { paddingTop: insets.top + Spacing["4xl"] }]}>
        <View style={[styles.iconContainer, { backgroundColor: theme.primary + "12" }]}>
          <Image
            source={require("../../../assets/images/icon.png")}
            style={styles.icon}
            resizeMode="contain"
          />
        </View>
        <AppText type="titleLarge" style={styles.title}>
          Welcome to MorganMuse
        </AppText>
        <AppText type="body" color="secondary" style={styles.subtitle}>
          Your all-in-one macro and wellness tracker. Track food, fasting, workouts, and more — all with privacy first.
        </AppText>
      </View>

      <View
        style={[
          styles.footer,
          { paddingBottom: insets.bottom + Spacing.lg },
        ]}
      >
        <AppButton
          onPress={() => navigation.navigate("ThemeSelection")}
          style={styles.button}
        >
          Get Started
        </AppButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.screenPadding,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing["3xl"],
  },
  icon: {
    width: 80,
    height: 80,
  },
  title: {
    textAlign: "center",
    marginBottom: Spacing.md,
  },
  subtitle: {
    textAlign: "center",
    maxWidth: 300,
  },
  footer: {
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: Spacing.lg,
  },
  button: {
    width: "100%",
  },
});
