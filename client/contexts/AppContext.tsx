import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface UserProfile {
  displayName: string;
  sex: "woman" | "man" | "prefer_not_to_say";
  weight: number;
  weightUnit: "lb" | "kg";
}

export interface MacroTargets {
  protein: number;
  carbs: number | null;
  fat: number | null;
  calories: number | null;
}

export interface AppSettings {
  cycleTrackingEnabled: boolean;
  weightGoalEnabled: boolean;
  communityContributionEnabled: boolean;
  appLockEnabled: boolean;
  fastingRemindersEnabled: boolean;
  keepLabelPhotoEnabled: boolean;
  cycleTipsEnabled: boolean;
  waterTrackingEnabled: boolean;
  waterGoalOz: number | null;
  vitaminTrackingEnabled: boolean;
  adsEnabled: boolean;
  challengeEnabled: boolean;
}

interface AppContextType {
  termsAccepted: boolean;
  setTermsAccepted: (value: boolean) => void;
  onboardingComplete: boolean;
  setOnboardingComplete: (value: boolean) => void;
  profile: UserProfile | null;
  setProfile: (profile: UserProfile) => void;
  macroTargets: MacroTargets | null;
  setMacroTargets: (targets: MacroTargets) => void;
  settings: AppSettings;
  updateSettings: (updates: Partial<AppSettings>) => void;
  resetApp: () => Promise<void>;
  isLoading: boolean;
}

const defaultSettings: AppSettings = {
  cycleTrackingEnabled: false,
  weightGoalEnabled: false,
  communityContributionEnabled: false,
  appLockEnabled: false,
  fastingRemindersEnabled: false,
  keepLabelPhotoEnabled: false,
  cycleTipsEnabled: false,
  waterTrackingEnabled: true,
  waterGoalOz: null,
  vitaminTrackingEnabled: false,
  adsEnabled: false,
  challengeEnabled: false,
};

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEYS = {
  TERMS: "@macromuse_terms",
  ONBOARDING: "@macromuse_onboarding",
  PROFILE: "@macromuse_profile",
  TARGETS: "@macromuse_targets",
  SETTINGS: "@macromuse_settings",
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [termsAccepted, setTermsAcceptedState] = useState(false);
  const [onboardingComplete, setOnboardingCompleteState] = useState(false);
  const [profile, setProfileState] = useState<UserProfile | null>(null);
  const [macroTargets, setMacroTargetsState] = useState<MacroTargets | null>(null);
  const [settings, setSettingsState] = useState<AppSettings>(defaultSettings);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [termsStr, onboardingStr, profileStr, targetsStr, settingsStr] =
        await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.TERMS),
          AsyncStorage.getItem(STORAGE_KEYS.ONBOARDING),
          AsyncStorage.getItem(STORAGE_KEYS.PROFILE),
          AsyncStorage.getItem(STORAGE_KEYS.TARGETS),
          AsyncStorage.getItem(STORAGE_KEYS.SETTINGS),
        ]);

      if (termsStr) setTermsAcceptedState(JSON.parse(termsStr));
      if (onboardingStr) setOnboardingCompleteState(JSON.parse(onboardingStr));
      if (profileStr) setProfileState(JSON.parse(profileStr));
      if (targetsStr) setMacroTargetsState(JSON.parse(targetsStr));
      if (settingsStr) setSettingsState({ ...defaultSettings, ...JSON.parse(settingsStr) });
    } catch (error) {
      console.error("Error loading app data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const setTermsAccepted = async (value: boolean) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.TERMS, JSON.stringify(value));
      setTermsAcceptedState(value);
    } catch (error) {
      console.error("Error saving terms:", error);
    }
  };

  const setOnboardingComplete = async (value: boolean) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING, JSON.stringify(value));
      setOnboardingCompleteState(value);
    } catch (error) {
      console.error("Error saving onboarding:", error);
    }
  };

  const setProfile = async (newProfile: UserProfile) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(newProfile));
      setProfileState(newProfile);
    } catch (error) {
      console.error("Error saving profile:", error);
    }
  };

  const setMacroTargets = async (targets: MacroTargets) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.TARGETS, JSON.stringify(targets));
      setMacroTargetsState(targets);
    } catch (error) {
      console.error("Error saving targets:", error);
    }
  };

  const updateSettings = async (updates: Partial<AppSettings>) => {
    try {
      const newSettings = { ...settings, ...updates };
      await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(newSettings));
      setSettingsState(newSettings);
    } catch (error) {
      console.error("Error saving settings:", error);
    }
  };

  const resetApp = async () => {
    setProfileState(null);
    setMacroTargetsState(null);
    setSettingsState(defaultSettings);
  };

  return (
    <AppContext.Provider
      value={{
        termsAccepted,
        setTermsAccepted,
        onboardingComplete,
        setOnboardingComplete,
        profile,
        setProfile,
        macroTargets,
        setMacroTargets,
        settings,
        updateSettings,
        resetApp,
        isLoading,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}
