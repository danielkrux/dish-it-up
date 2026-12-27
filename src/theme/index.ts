import { Dimensions, Platform } from "react-native";

export {
  colors,
  getNavigationTheme,
  sagePalette,
  type ThemeColorScheme,
  type ThemePalette,
} from "./colors";
export {
  getHeaderOptions,
  type HeaderVariant,
  type StackScreenOptions,
} from "./navigation";
export {
  fontFamilies,
  textToneClasses,
  textVariantClasses,
  textWeightClasses,
  type TextTone,
  type TextVariant,
  type TextWeight,
} from "./typography";
export { useAppTheme, type AppTheme } from "~/hooks/useThemeConfig";

export const SCREEN_WIDTH = Dimensions.get("window").width;
export const SCREEN_HEIGHT = Dimensions.get("window").height;

export const isTablet = SCREEN_WIDTH > 600;
export const isDesktop = SCREEN_WIDTH > 1024;
export const isWeb = Platform.OS === "web";

export default {
  colors: {
    primary: "#38704B",
    secondary: "#30251C",
    black: "#30251C",
    white: "#FFFFFF",
    background: "#F6EBD5",
    text: "#30251C",
    textMuted: "#655840",
    textLight: "#FFF7E9",
  } as const,
  spacing: {
    xs: 8,
    s: 12,
    m: 16,
    l: 20,
    xl: 24,
  } as const,
  fontSize: {
    xs: 12,
    s: 14,
    m: 16,
    l: 18,
    xl: 22,
    xxl: 32,
  } as const,
};
