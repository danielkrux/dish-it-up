import {
  DarkTheme as _DarkTheme,
  DefaultTheme,
  type Theme,
} from "expo-router";

export type ThemeColorScheme = "light" | "dark";

export const sagePalette = {
  light: {
    background: "#F6EBD5",
    surface: "#EBDDC2",
    foreground: "#30251C",
    muted: "#655840",
    border: "#D6C5A6",
    primary: "#38704B",
    onPrimary: "#FFFFFF",
    accent: "#326443",
    highlight: "#FFEAAB",
    highlightSurface: "#FFF4D5",
    highlightForeground: "#704712",
    ready: "#FFDF91",
    onReady: "#563609",
    danger: "#B52420",
    onDanger: "#FFFFFF",
  },
  dark: {
    background: "#211F1D",
    surface: "#34302D",
    foreground: "#FFF7E9",
    muted: "#C9BFB4",
    border: "#49433E",
    primary: "#AFBF75",
    onPrimary: "#22280F",
    accent: "#C2CE8E",
    highlight: "#74531F",
    highlightSurface: "#392F21",
    highlightForeground: "#FFE29B",
    ready: "#59401C",
    onReady: "#FFE2A1",
    danger: "#FF9284",
    onDanger: "#361008",
  },
} as const;

export type ThemePalette = Record<keyof typeof sagePalette.light, string>;

export function getNavigationTheme(scheme: ThemeColorScheme): Theme {
  const palette = sagePalette[scheme];
  const base = scheme === "dark" ? _DarkTheme : DefaultTheme;

  return {
    ...base,
    dark: scheme === "dark",
    colors: {
      ...base.colors,
      primary: palette.primary,
      background: palette.background,
      card: palette.surface,
      text: palette.foreground,
      border: palette.border,
      notification: palette.danger,
    },
  };
}

// Legacy palette retained for unmigrated screens during the migration.
export const colors = {
  white: "#ffffff",
  primary: {
    50: "#f4f9f7",
    100: "#daede5",
    200: "#b5dacb",
    300: "#89bfac",
    400: "#68a691",
    500: "#468671",
    600: "#366b5b",
    700: "#2e574b",
    800: "#28473e",
    900: "#253c35",
    950: "#11221e",
  } as const,
  gray: {
    50: "#f7f8f7",
    100: "#eef0f0",
    200: "#dadddc",
    300: "#a7aeac",
    400: "#949c99",
    500: "#77807e",
    600: "#606967",
    700: "#4f5553",
    800: "#434947",
    900: "#3b3f3e",
    950: "#272a29",
  } as const,
  black: {
    900: "#000000",
    800: "#1C1C1C",
    700: "#383838",
    600: "#555555",
    500: "#717171",
    400: "#8D8D8D",
    300: "#AAAAAA",
    200: "#C6C6C6",
    100: "#F4F4F4",
  } as const,
  red: {
    900: "#4A0000",
    800: "#660000",
    700: "#800000",
    600: "#9B0000",
    500: "#B60000",
    400: "#D20000",
    300: "#ED0000",
    200: "#FF1C1C",
    100: "#FF3838",
  },
} as const;
