import { colorScheme } from "nativewind";
import { useCallback } from "react";
import { Appearance, Platform } from "react-native";
import { useMMKVString } from "react-native-mmkv";

import { storage } from "~/utils/storage";

const SELECTED_THEME = "SELECTED_THEME";
export type ColorSchemeType = "light" | "dark" | "system";

function normalizePreference(value?: string): ColorSchemeType {
  if (value === "light" || value === "dark" || value === "system") {
    return value;
  }
  return "system";
}

export function applyColorScheme(preference: ColorSchemeType) {
  colorScheme.set(preference);
  if (Platform.OS !== "web" && typeof Appearance.setColorScheme === "function") {
    Appearance.setColorScheme(
      preference === "system" ? "unspecified" : preference,
    );
  }
}

/**
 * Persists and updates the user's selected theme preference (`light`, `dark`, or `system`).
 * Use `useAppTheme()` when reading resolved colors for rendering.
 */
export const useSelectedTheme = () => {
  const [theme, _setTheme] = useMMKVString(SELECTED_THEME, storage);

  const setSelectedTheme = useCallback(
    (next: ColorSchemeType) => {
      _setTheme(next);
      applyColorScheme(next);
    },
    [_setTheme],
  );

  const selectedTheme = normalizePreference(theme);
  return { selectedTheme, setSelectedTheme } as const;
};

/**
 * Call once at app startup to align NativeWind and native Appearance with the saved preference.
 */
export const loadSelectedTheme = () => {
  try {
    const preference = normalizePreference(storage.getString(SELECTED_THEME));
    applyColorScheme(preference);
  } catch {
    // Ignore storage access errors during test/SSR initialization.
  }
};
