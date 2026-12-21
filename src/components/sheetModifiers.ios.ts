import type { BottomSheetProps } from "@expo/ui";
import { preferredColorScheme } from "@expo/ui/swift-ui/modifiers";

import type { ThemeColorScheme } from "~/theme/colors";

export function getSheetModifiers(
  colorScheme: ThemeColorScheme,
): BottomSheetProps["modifiers"] {
  return [preferredColorScheme(colorScheme)];
}
