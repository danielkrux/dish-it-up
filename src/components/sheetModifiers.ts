import type { BottomSheetProps } from "@expo/ui";

import type { ThemeColorScheme } from "~/theme/colors";

export function getSheetModifiers(
  _colorScheme: ThemeColorScheme,
): BottomSheetProps["modifiers"] {
  return undefined;
}
