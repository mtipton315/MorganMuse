import { Platform } from "react-native";

export type ThemeName = "midnight" | "rose" | "maison";

export interface ThemeColors {
  primary: string;
  secondary: string;
  background: string;
  card: string;
  textPrimary: string;
  textSecondary: string;
  success: string;
  warning: string;
  divider: string;
  shadow: string;
  tabInactive: string;
  tabActive: string;
  buttonText: string;
  text: string;
  link: string;
  backgroundRoot: string;
  backgroundDefault: string;
  backgroundSecondary: string;
  backgroundTertiary: string;
  tabIconDefault: string;
  tabIconSelected: string;
  accent: string;
}

export const Themes: Record<ThemeName, ThemeColors> = {
  midnight: {
    primary: "#0A2A66",
    secondary: "#2F6FED",
    background: "#F6F8FC",
    card: "#FFFFFF",
    textPrimary: "#0B1220",
    textSecondary: "#556070",
    success: "#1C7C54",
    warning: "#B86B00",
    divider: "#E3E8F2",
    shadow: "rgba(10, 42, 102, 0.10)",
    tabInactive: "#8A95A6",
    tabActive: "#0A2A66",
    buttonText: "#FFFFFF",
    text: "#0B1220",
    link: "#2F6FED",
    backgroundRoot: "#F6F8FC",
    backgroundDefault: "#FFFFFF",
    backgroundSecondary: "#F0F3F8",
    backgroundTertiary: "#E3E8F2",
    tabIconDefault: "#8A95A6",
    tabIconSelected: "#0A2A66",
    accent: "#3D4552",
  },
  rose: {
    primary: "#E64B8A",
    secondary: "#FF8BB6",
    background: "#FFF6FA",
    card: "#FFFFFF",
    textPrimary: "#1B1220",
    textSecondary: "#6B5A66",
    success: "#1C7C54",
    warning: "#B86B00",
    divider: "#F0DDE7",
    shadow: "rgba(230, 75, 138, 0.12)",
    tabInactive: "#B8A0AD",
    tabActive: "#E64B8A",
    buttonText: "#FFFFFF",
    text: "#1B1220",
    link: "#E64B8A",
    backgroundRoot: "#FFF6FA",
    backgroundDefault: "#FFFFFF",
    backgroundSecondary: "#FFF0F6",
    backgroundTertiary: "#F0DDE7",
    tabIconDefault: "#B8A0AD",
    tabIconSelected: "#E64B8A",
    accent: "#B8A0D4",
  },
  maison: {
    primary: "#1A1A1A",
    secondary: "#C9B38A",
    background: "#FBF7EF",
    card: "#FFFFFF",
    textPrimary: "#151515",
    textSecondary: "#5C564F",
    success: "#2A6F56",
    warning: "#9A6B2F",
    divider: "#E8DFD1",
    shadow: "rgba(26, 26, 26, 0.10)",
    tabInactive: "#9B948B",
    tabActive: "#1A1A1A",
    buttonText: "#FFFFFF",
    text: "#151515",
    link: "#1A1A1A",
    backgroundRoot: "#FBF7EF",
    backgroundDefault: "#FFFFFF",
    backgroundSecondary: "#F5F0E6",
    backgroundTertiary: "#E8DFD1",
    tabIconDefault: "#9B948B",
    tabIconSelected: "#1A1A1A",
    accent: "#A89680",
  },
};

export const Colors = {
  light: Themes.midnight,
  dark: Themes.midnight,
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 32,
  "4xl": 40,
  "5xl": 48,
  inputHeight: 48,
  buttonHeight: 48,
  tabBarHeight: 64,
  cardPadding: 16,
  cardRadius: 16,
  screenPadding: 16,
};

export const BorderRadius = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  "2xl": 32,
  "3xl": 40,
  full: 9999,
};

export const Typography = {
  titleLarge: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "700" as const,
    fontFamily: "Inter_700Bold",
  },
  sectionTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "600" as const,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.2,
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "400" as const,
    fontFamily: "Inter_400Regular",
  },
  bodyMedium: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "500" as const,
    fontFamily: "Inter_500Medium",
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "400" as const,
    fontFamily: "Inter_400Regular",
  },
  micro: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "400" as const,
    fontFamily: "Inter_400Regular",
  },
  button: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600" as const,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.4,
  },
  h1: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: "700" as const,
    fontFamily: "Inter_700Bold",
  },
  h2: {
    fontSize: 28,
    lineHeight: 36,
    fontWeight: "700" as const,
    fontFamily: "Inter_700Bold",
  },
  h3: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: "600" as const,
    fontFamily: "Inter_600SemiBold",
  },
  h4: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: "600" as const,
    fontFamily: "Inter_600SemiBold",
  },
  small: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "400" as const,
    fontFamily: "Inter_400Regular",
  },
  link: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "400" as const,
    fontFamily: "Inter_400Regular",
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: "system-ui",
    serif: "ui-serif",
    rounded: "ui-rounded",
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded:
      "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
