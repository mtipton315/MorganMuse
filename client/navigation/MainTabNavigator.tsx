import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { Platform, StyleSheet } from "react-native";

import HomeScreen from "@/screens/HomeScreen";
import FoodScreen from "@/screens/FoodScreen";
import MoveScreen from "@/screens/MoveScreen";
import FastScreen from "@/screens/FastScreen";
import SettingsScreen from "@/screens/SettingsScreen";
import { useTheme } from "@/hooks/useTheme";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import { Spacing } from "@/constants/theme";

export type MainTabParamList = {
  HomeTab: undefined;
  FoodTab: undefined;
  MoveTab: undefined;
  FastTab: undefined;
  SettingsTab: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function MainTabNavigator() {
  const { theme, isDark } = useTheme();
  const screenOptions = useScreenOptions();

  return (
    <Tab.Navigator
      initialRouteName="HomeTab"
      screenOptions={{
        ...screenOptions,
        tabBarActiveTintColor: theme.tabActive,
        tabBarInactiveTintColor: theme.tabInactive,
        tabBarStyle: {
          position: "absolute",
          backgroundColor: Platform.select({
            ios: "transparent",
            android: theme.card,
            web: theme.card,
          }),
          borderTopWidth: 1,
          borderTopColor: theme.divider,
          height: Spacing.tabBarHeight,
          elevation: 0,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "500",
          marginTop: 4,
        },
        tabBarIconStyle: {
          marginTop: 4,
        },
        tabBarBackground: () =>
          Platform.OS === "ios" ? (
            <BlurView
              intensity={100}
              tint={isDark ? "dark" : "light"}
              style={StyleSheet.absoluteFill}
            />
          ) : null,
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => (
            <Feather name="home" size={24} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="FoodTab"
        component={FoodScreen}
        options={{
          title: "Food",
          tabBarIcon: ({ color, size }) => (
            <Feather name="coffee" size={24} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="MoveTab"
        component={MoveScreen}
        options={{
          title: "Move",
          tabBarIcon: ({ color, size }) => (
            <Feather name="activity" size={24} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="FastTab"
        component={FastScreen}
        options={{
          title: "Fast",
          tabBarIcon: ({ color, size }) => (
            <Feather name="clock" size={24} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsScreen}
        options={{
          title: "Settings",
          tabBarIcon: ({ color, size }) => (
            <Feather name="settings" size={24} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}
