import type { Stack } from "expo-router";
import type React from "react";
import { Platform } from "react-native";

import type { AppTheme } from "~/hooks/useThemeConfig";
import { fontFamilies } from "./typography";

export type StackScreenOptions = Exclude<
  React.ComponentProps<typeof Stack.Screen>["options"],
  ((props: any) => any) | undefined
>;

export type HeaderVariant = "default" | "tab" | "transparent";

export function getHeaderOptions(
  appTheme: AppTheme,
  {
    variant = "default",
    title,
    ...overrides
  }: StackScreenOptions & { variant?: HeaderVariant } = {},
): StackScreenOptions {
  const isTransparent =
    (variant === "tab" || variant === "transparent") && Platform.OS === "ios";
  const fontSize = variant === "tab" ? 32 : 22;

  return {
    headerShadowVisible: false,
    headerTransparent: isTransparent,
    headerBackButtonDisplayMode: "minimal",
    scrollEdgeEffects: { top: "soft" },
    headerTintColor: appTheme.colors.foreground,
    headerTitleStyle: {
      fontFamily: fontFamilies.display,
      fontSize,
      color: appTheme.colors.foreground,
    },
    ...(title !== undefined ? { title, headerTitle: title } : {}),
    ...overrides,
  };
}
