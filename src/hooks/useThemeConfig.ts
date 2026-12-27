import type { Theme } from "expo-router";
import * as SystemUI from "expo-system-ui";
import {
  colorScheme as nativeWindColorScheme,
  useColorScheme as useNativeWindColorScheme,
} from "nativewind";
import { useEffect, useMemo } from "react";
import {
  Appearance,
  AppState,
  Platform,
  useColorScheme as useSystemColorScheme,
} from "react-native";

import {
  getNavigationTheme,
  sagePalette,
  type ThemeColorScheme,
  type ThemePalette,
} from "~/theme/colors";
import { applyColorScheme, useSelectedTheme } from "./useSelectedTheme";

export type AppTheme = {
  colorScheme: ThemeColorScheme;
  isDark: boolean;
  colors: ThemePalette;
  navigationTheme: Theme;
};

function resolveScheme(
  selectedTheme: "light" | "dark" | "system",
  systemScheme: "light" | "dark" | null | undefined,
  nwScheme: "light" | "dark" | undefined,
): ThemeColorScheme {
  if (selectedTheme === "light" || selectedTheme === "dark") {
    return selectedTheme;
  }
  if (systemScheme === "dark" || systemScheme === "light") {
    return systemScheme;
  }
  return nwScheme === "dark" ? "dark" : "light";
}

export function useAppTheme(): AppTheme {
  const { selectedTheme } = useSelectedTheme();
  const systemScheme = useSystemColorScheme();
  const { colorScheme: nwScheme } = useNativeWindColorScheme();

  const resolvedScheme = resolveScheme(selectedTheme, systemScheme, nwScheme);

  return useMemo(
    () => ({
      colorScheme: resolvedScheme,
      isDark: resolvedScheme === "dark",
      colors: sagePalette[resolvedScheme],
      navigationTheme: getNavigationTheme(resolvedScheme),
    }),
    [resolvedScheme],
  );
}

/**
 * Call once at the root layout to keep NativeWind, native appearance, system window
 * background, and web theme-color meta tag in sync across foregrounding and changes.
 */
export function useThemeSync() {
  const { selectedTheme } = useSelectedTheme();
  const appTheme = useAppTheme();

  useEffect(() => {
    applyColorScheme(selectedTheme);
  }, [selectedTheme]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") return;
      if (selectedTheme === "system") {
        nativeWindColorScheme.set("system");
        // Reading current native appearance ensures observers refresh after foregrounding.
        Appearance.getColorScheme();
      } else {
        applyColorScheme(selectedTheme);
      }
    });
    return () => subscription.remove();
  }, [selectedTheme]);

  useEffect(() => {
    if (Platform.OS === "web") {
      document
        ?.querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", appTheme.colors.background);
      return;
    }

    SystemUI.setBackgroundColorAsync(appTheme.colors.background).catch(() => {
      // Ignore unsupported environments.
    });
  }, [appTheme.colors.background]);
}

export function useThemeConfig(): Theme {
  return useAppTheme().navigationTheme;
}
