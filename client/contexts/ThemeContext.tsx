import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ThemeName, Themes, ThemeColors } from "@/constants/theme";

interface ThemeContextType {
  themeName: ThemeName;
  theme: ThemeColors;
  setThemeName: (name: ThemeName) => void;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = "@macromuse_theme";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeName, setThemeNameState] = useState<ThemeName>("midnight");

  useEffect(() => {
    loadTheme();
  }, []);

  const loadTheme = async () => {
    try {
      const stored = await AsyncStorage.getItem(THEME_STORAGE_KEY);
      if (stored && (stored === "midnight" || stored === "rose" || stored === "maison")) {
        setThemeNameState(stored as ThemeName);
      }
    } catch (error) {
      console.error("Error loading theme:", error);
    }
  };

  const setThemeName = async (name: ThemeName) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, name);
      setThemeNameState(name);
    } catch (error) {
      console.error("Error saving theme:", error);
    }
  };

  const theme = Themes[themeName];

  return (
    <ThemeContext.Provider
      value={{
        themeName,
        theme,
        setThemeName,
        isDark: false,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

const defaultThemeContext: ThemeContextType = {
  themeName: "midnight",
  theme: Themes.midnight,
  setThemeName: () => {},
  isDark: false,
};

export function useAppTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    return defaultThemeContext;
  }
  return context;
}
