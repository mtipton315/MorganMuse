import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import WelcomeScreen from "@/screens/onboarding/WelcomeScreen";
import ThemeSelectionScreen from "@/screens/onboarding/ThemeSelectionScreen";
import ProfileSetupScreen from "@/screens/onboarding/ProfileSetupScreen";
import MacroTargetsScreen from "@/screens/onboarding/MacroTargetsScreen";
import WeightInputScreen from "@/screens/onboarding/WeightInputScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type OnboardingStackParamList = {
  Welcome: undefined;
  ThemeSelection: undefined;
  ProfileSetup: undefined;
  MacroTargets: {
    displayName: string;
    sex: "woman" | "man" | "prefer_not_to_say";
  };
  WeightInput: {
    displayName: string;
    sex: "woman" | "man" | "prefer_not_to_say";
    protein: number;
    carbs: number | null;
    fat: number | null;
    calories: number | null;
  };
};

const Stack = createNativeStackNavigator<OnboardingStackParamList>();

export default function OnboardingNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator
      screenOptions={{
        ...screenOptions,
        headerShown: false,
      }}
    >
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="ThemeSelection" component={ThemeSelectionScreen} />
      <Stack.Screen name="ProfileSetup" component={ProfileSetupScreen} />
      <Stack.Screen name="MacroTargets" component={MacroTargetsScreen} />
      <Stack.Screen name="WeightInput" component={WeightInputScreen} />
    </Stack.Navigator>
  );
}
