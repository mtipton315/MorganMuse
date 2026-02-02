import { useAppTheme } from "@/contexts/ThemeContext";

export function useTheme() {
  const { theme, themeName, isDark, setThemeName } = useAppTheme();
  
  return {
    theme,
    themeName,
    isDark,
    setThemeName,
  };
}
