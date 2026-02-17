import React, { useState, useRef } from "react";
import { View, StyleSheet, Platform } from "react-native";
import { createBottomTabNavigator, BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import HomeScreen from "@/screens/HomeScreen";
import DiaryScreen from "@/screens/DiaryScreen";
import MoveScreen from "@/screens/MoveScreen";
import ChallengeScreen from "@/screens/ChallengeScreen";
import MoreScreen from "@/screens/MoreScreen";
import { FloatingActionButton } from "@/components/FloatingActionButton";
import { PlusMenuSheet } from "@/components/PlusMenuSheet";
import { useTheme } from "@/hooks/useTheme";
import { useApp } from "@/contexts/AppContext";
import { Spacing } from "@/constants/theme";

export type MainTabParamList = {
  DashboardTab: undefined;
  DiaryTab: undefined;
  MoveTab: undefined;
  ChallengeTab: undefined;
  MoreTab: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function MainTabNavigator() {
  const { theme, isDark } = useTheme();
  const { settings } = useApp();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<BottomTabNavigationProp<MainTabParamList>>();
  const [showPlusMenu, setShowPlusMenu] = useState(false);

  const tabBarHeight = Spacing.tabBarHeight + insets.bottom;
  const fabOverlap = 28;

  return (
    <View style={styles.container}>
      <Tab.Navigator
        initialRouteName="DashboardTab"
        screenOptions={{
          headerTitleAlign: "center",
          headerTintColor: theme.text,
          headerStyle: {
            backgroundColor: theme.backgroundRoot,
          },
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
            height: tabBarHeight,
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
          name="DashboardTab"
          component={HomeScreen}
          options={{
            title: "Dashboard",
            tabBarIcon: ({ color }) => (
              <Feather name="home" size={24} color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="DiaryTab"
          component={DiaryScreen}
          options={{
            title: "Diary",
            tabBarIcon: ({ color }) => (
              <Feather name="book" size={24} color={color} />
            ),
          }}
        />
        {settings.challengeEnabled ? (
          <Tab.Screen
            name="ChallengeTab"
            component={ChallengeScreen}
            options={{
              title: "Challenge",
              tabBarIcon: ({ color }) => (
                <Feather name="award" size={24} color={color} />
              ),
            }}
          />
        ) : (
          <Tab.Screen
            name="MoveTab"
            component={MoveScreen}
            options={{
              title: "Move",
              tabBarIcon: ({ color }) => (
                <Feather name="activity" size={24} color={color} />
              ),
            }}
          />
        )}
        <Tab.Screen
          name="MoreTab"
          component={MoreScreen}
          options={{
            title: "More",
            tabBarIcon: ({ color }) => (
              <Feather name="more-horizontal" size={24} color={color} />
            ),
          }}
        />
      </Tab.Navigator>

      <View
        style={[
          styles.fabContainer,
          {
            bottom: tabBarHeight - fabOverlap,
          },
        ]}
      >
        <FloatingActionButton onPress={() => setShowPlusMenu(true)} />
      </View>

      <PlusMenuSheet
        visible={showPlusMenu}
        onClose={() => setShowPlusMenu(false)}
        onWaterAdded={() => {
          navigation.navigate("DashboardTab" as any);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  fabContainer: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 100,
  },
});
