import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import MainTabNavigator, { MainTabParamList } from "@/navigation/MainTabNavigator";
import OnboardingNavigator from "@/navigation/OnboardingNavigator";
import TermsScreen from "@/screens/TermsScreen";
import LogFoodScreen from "@/screens/LogFoodScreen";
import FoodSearchScreen from "@/screens/FoodSearchScreen";
import AddWorkoutScreen from "@/screens/AddWorkoutScreen";
import ScanLabelScreen from "@/screens/ScanLabelScreen";
import ThemePickerScreen from "@/screens/ThemePickerScreen";
import CycleOverviewScreen from "@/screens/CycleOverviewScreen";
import AddPeriodScreen from "@/screens/AddPeriodScreen";
import EditMacrosScreen from "@/screens/EditMacrosScreen";
import EditProfileScreen from "@/screens/EditProfileScreen";
import MeasurementsScreen from "@/screens/MeasurementsScreen";
import MeasurementDetailScreen from "@/screens/MeasurementDetailScreen";
import FastScreen from "@/screens/FastScreen";
import ProgressPhotosScreen from "@/screens/ProgressPhotosScreen";
import WeightGoalScreen from "@/screens/WeightGoalScreen";
import MyFoodsScreen from "@/screens/MyFoodsScreen";
import CreateCustomFoodScreen from "@/screens/CreateCustomFoodScreen";
import FoodDetailScreen from "@/screens/FoodDetailScreen";
import MealsScreen from "@/screens/MealsScreen";
import MealDetailScreen from "@/screens/MealDetailScreen";
import EditMealScreen from "@/screens/EditMealScreen";
import FavoritesScreen from "@/screens/FavoritesScreen";
import DraftParserScreen from "@/screens/DraftParserScreen";
import EditWaterGoalScreen from "@/screens/EditWaterGoalScreen";
import VitaminTrackerScreen from "@/screens/VitaminTrackerScreen";
import AddVitaminScreen from "@/screens/AddVitaminScreen";
import HelpScreen from "@/screens/HelpScreen";
import ExportDataScreen from "@/screens/ExportDataScreen";
import DeleteAllDataScreen from "@/screens/DeleteAllDataScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import { useApp } from "@/contexts/AppContext";
import { Workout, FoodItem } from "@/lib/storage";

type FoodParams = {
  name: string;
  servingLabel: string;
  gramsPerServing?: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  confidence: "label" | "community" | "api" | "common" | "manual";
};

type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export type RootStackParamList = {
  Terms: undefined;
  Onboarding: undefined;
  Main: { screen?: keyof MainTabParamList };
  FoodSearch: { mealType?: MealType; date?: string; returnTo?: string; prefillQuery?: string; draftItemId?: string; mealId?: string };
  LogFood: { food?: FoodParams; mealType?: MealType; date?: string; returnTo?: string; mealId?: string; editLogId?: string; editQuantity?: number; editUnit?: string };
  LogMeal: undefined;
  LogMealEntry: { meal: any };
  CreateMeal: undefined;
  AddWorkout: { copyFrom?: Workout } | undefined;
  ScanLabel: { mealType?: MealType; date?: string } | undefined;
  VoiceDraft: { selectedFood?: FoodItem; draftItemId?: string } | undefined;
  ThemePicker: undefined;
  EditProfile: undefined;
  EditMacros: undefined;
  Measurements: undefined;
  MeasurementDetail: { measurementType: string; label: string; unit: string };
  ProgressPhotos: undefined;
  WeightGoal: undefined;
  Fasting: undefined;
  CycleOverview: undefined;
  AddPeriod: undefined;
  ExportData: undefined;
  DeleteAllData: undefined;
  ViewTerms: undefined;
  Help: undefined;
  MyFoods: undefined;
  CreateCustomFood: { food?: FoodItem };
  FoodDetail: { food: FoodItem };
  Meals: undefined;
  MealDetail: { mealId: string };
  EditMeal: { mealId?: string; isNew?: boolean; selectedFood?: FoodItem };
  Favorites: undefined;
  DraftParser: { selectedFood?: FoodItem; draftItemId?: string };
  EditWaterGoal: undefined;
  Vitamins: undefined;
  AddVitamin: { vitamin?: any } | undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStackNavigator() {
  const screenOptions = useScreenOptions();
  const { termsAccepted, onboardingComplete, isLoading } = useApp();

  if (isLoading) {
    return null;
  }

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      {!termsAccepted ? (
        <Stack.Screen
          name="Terms"
          component={TermsScreen}
          options={{ headerShown: false }}
        />
      ) : !onboardingComplete ? (
        <Stack.Screen
          name="Onboarding"
          component={OnboardingNavigator}
          options={{ headerShown: false }}
        />
      ) : (
        <>
          <Stack.Screen
            name="Main"
            component={MainTabNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="FoodSearch"
            component={FoodSearchScreen}
            options={{
              title: "Search Food",
              presentation: "modal",
            }}
          />
          <Stack.Screen
            name="LogFood"
            component={LogFoodScreen}
            options={({ route }) => ({
              title: (route.params as any)?.editLogId ? "Edit Food" : "Log Food",
              presentation: "card",
            })}
          />
          <Stack.Screen
            name="AddWorkout"
            component={AddWorkoutScreen}
            options={{
              title: "Add Workout",
              presentation: "modal",
            }}
          />
          <Stack.Screen
            name="ScanLabel"
            component={ScanLabelScreen}
            options={{
              title: "Add from Label",
              presentation: "modal",
            }}
          />
          <Stack.Screen
            name="ThemePicker"
            component={ThemePickerScreen}
            options={{
              title: "Theme",
              presentation: "card",
            }}
          />
          <Stack.Screen
            name="VoiceDraft"
            component={DraftParserScreen}
            options={{
              title: "Voice Draft",
              presentation: "modal",
            }}
          />
          <Stack.Screen
            name="LogMeal"
            component={PlaceholderScreen}
            options={{
              title: "Log Meal",
              presentation: "modal",
            }}
          />
          <Stack.Screen
            name="LogMealEntry"
            component={PlaceholderScreen}
            options={{
              title: "Log Meal",
              presentation: "modal",
            }}
          />
          <Stack.Screen
            name="CreateMeal"
            component={EditMealScreen}
            options={{
              title: "Create Meal",
              presentation: "modal",
            }}
          />
          <Stack.Screen
            name="EditProfile"
            component={EditProfileScreen}
            options={{
              title: "Edit Profile",
              presentation: "modal",
            }}
          />
          <Stack.Screen
            name="EditMacros"
            component={EditMacrosScreen}
            options={{
              title: "Macro Targets",
              presentation: "modal",
            }}
          />
          <Stack.Screen
            name="EditWaterGoal"
            component={EditWaterGoalScreen}
            options={{
              title: "Water Goal",
              presentation: "modal",
            }}
          />
          <Stack.Screen
            name="Vitamins"
            component={VitaminTrackerScreen}
            options={{
              title: "Vitamins",
              presentation: "card",
            }}
          />
          <Stack.Screen
            name="AddVitamin"
            component={AddVitaminScreen}
            options={({ route }) => ({
              title: (route.params as any)?.vitamin ? "Edit Vitamin" : "Add Vitamin",
              presentation: "modal",
            })}
          />
          <Stack.Screen
            name="Measurements"
            component={MeasurementsScreen}
            options={{
              title: "Measurements",
              presentation: "card",
            }}
          />
          <Stack.Screen
            name="MeasurementDetail"
            component={MeasurementDetailScreen}
            options={({ route }) => ({
              title: (route.params as any)?.label || "Details",
              presentation: "card",
            })}
          />
          <Stack.Screen
            name="ProgressPhotos"
            component={ProgressPhotosScreen}
            options={{
              title: "Progress Photos",
              presentation: "card",
            }}
          />
          <Stack.Screen
            name="WeightGoal"
            component={WeightGoalScreen}
            options={{
              title: "Weight Goal",
              presentation: "card",
            }}
          />
          <Stack.Screen
            name="Fasting"
            component={FastScreen}
            options={{
              title: "Fasting",
              presentation: "card",
            }}
          />
          <Stack.Screen
            name="CycleOverview"
            component={CycleOverviewScreen}
            options={{
              title: "Cycle",
              presentation: "card",
            }}
          />
          <Stack.Screen
            name="AddPeriod"
            component={AddPeriodScreen}
            options={{
              title: "Add Period",
              presentation: "modal",
            }}
          />
          <Stack.Screen
            name="MyFoods"
            component={MyFoodsScreen}
            options={{
              title: "My Foods",
              presentation: "card",
            }}
          />
          <Stack.Screen
            name="CreateCustomFood"
            component={CreateCustomFoodScreen}
            options={{
              title: "Add Custom Food",
              presentation: "modal",
            }}
          />
          <Stack.Screen
            name="FoodDetail"
            component={FoodDetailScreen}
            options={{
              title: "Food Details",
              presentation: "card",
            }}
          />
          <Stack.Screen
            name="Meals"
            component={MealsScreen}
            options={{
              title: "Meals",
              presentation: "card",
            }}
          />
          <Stack.Screen
            name="MealDetail"
            component={MealDetailScreen}
            options={{
              title: "Meal Details",
              presentation: "card",
            }}
          />
          <Stack.Screen
            name="EditMeal"
            component={EditMealScreen}
            options={{
              title: "Edit Meal",
              presentation: "modal",
            }}
          />
          <Stack.Screen
            name="Favorites"
            component={FavoritesScreen}
            options={{
              title: "Favorites",
              presentation: "card",
            }}
          />
          <Stack.Screen
            name="DraftParser"
            component={DraftParserScreen}
            options={{
              title: "Review Items",
              presentation: "modal",
            }}
          />
          <Stack.Screen
            name="ExportData"
            component={ExportDataScreen}
            options={{
              title: "Export Data",
              presentation: "modal",
            }}
          />
          <Stack.Screen
            name="DeleteAllData"
            component={DeleteAllDataScreen}
            options={{
              title: "Delete Data",
              presentation: "modal",
            }}
          />
          <Stack.Screen
            name="ViewTerms"
            component={ViewTermsScreen}
            options={{
              title: "Terms",
              presentation: "card",
            }}
          />
          <Stack.Screen
            name="Help"
            component={HelpScreen}
            options={{
              title: "Help",
              presentation: "card",
            }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}

import { View, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { useTheme } from "@/hooks/useTheme";
import { Spacing } from "@/constants/theme";

function PlaceholderScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: theme.background,
        paddingTop: headerHeight + Spacing.lg,
        paddingHorizontal: Spacing.screenPadding,
      }}
    >
      <AppText type="body" color="secondary">
        This feature is coming soon.
      </AppText>
    </View>
  );
}

function VoiceDraftPlaceholder() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: theme.background,
        paddingTop: headerHeight + Spacing.lg,
        paddingHorizontal: Spacing.screenPadding,
        alignItems: "center",
      }}
    >
      <AppCard style={{ width: "100%", alignItems: "center", paddingVertical: Spacing["4xl"] }}>
        <View
          style={{
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: theme.primary + "15",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: Spacing.xl,
          }}
        >
          <View
            style={{
              width: 60,
              height: 60,
              borderRadius: 30,
              backgroundColor: theme.primary,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Feather name="mic" size={28} color={theme.buttonText} />
          </View>
        </View>
        <AppText type="sectionTitle" style={{ marginBottom: Spacing.sm }}>
          Voice Brain Dump
        </AppText>
        <AppText type="body" color="secondary" style={{ textAlign: "center" }}>
          Speech-to-text requires native device capabilities. Try in Expo Go on your device.
        </AppText>
      </AppCard>
    </View>
  );
}

import { Feather } from "@expo/vector-icons";

const TERMS_CONTENT = [
  {
    title: "1. Privacy First",
    content:
      "Your privacy is our top priority. MacroMuse is designed to keep your personal health data under your control at all times.",
  },
  {
    title: "2. Local Storage Default",
    content:
      "All your personal health logs are stored locally on your device. We do not store your health logs in the cloud.",
  },
  {
    title: "3. Optional Community Food Contribution",
    content:
      "If you choose to contribute, we may store anonymized food metadata. This is completely optional and off by default.",
  },
  {
    title: "4. Ad-Free Experience",
    content:
      "MacroMuse is currently ad-free. We do not display any advertisements within the app and we do not use your health data for ad targeting. If this ever changes, we will update these terms in advance.",
  },
  {
    title: "5. No Medical Advice Disclaimer",
    content:
      "MacroMuse is a wellness tracking tool, not a medical device. Always consult with a healthcare provider.",
  },
  {
    title: "6. Export and Delete",
    content:
      "You can export and delete all your local data at any time.",
  },
  {
    title: "7. Age Requirement",
    content:
      "You must be at least 13 years old to use MacroMuse.",
  },
  {
    title: "8. Contact",
    content:
      "Questions? Contact us at morganapps.co@gmail.com",
  },
];

function ViewTermsScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.lg,
        paddingHorizontal: Spacing.screenPadding,
        paddingBottom: insets.bottom + Spacing.xl,
      }}
    >
      {TERMS_CONTENT.map((section, index) => (
        <View key={index} style={{ marginBottom: Spacing.xl }}>
          <AppText type="bodyMedium" style={{ marginBottom: Spacing.sm }}>
            {section.title}
          </AppText>
          <AppText type="body" color="secondary">
            {section.content}
          </AppText>
        </View>
      ))}
    </ScrollView>
  );
}
