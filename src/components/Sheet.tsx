import { BottomSheet, Host, type SnapPoint } from "@expo/ui";
import type React from "react";
import { Keyboard, ScrollView, View } from "react-native";

import IconButton from "~/components/IconButton";
import Text from "~/components/Text";
import useSafeAreaInsets from "~/hooks/useSafeAreaInsets";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { cn } from "~/utils/tailwind";
import { getSheetModifiers } from "./sheetModifiers";

export type SheetProps = {
  name?: string;
  open: boolean;
  onDismiss: () => void;
  title?: string;
  subtitle?: string;
  snapPoints?: SnapPoint[];
  scrollable?: boolean;
  showDragIndicator?: boolean;
  headerRight?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  testID?: string;
};

export function Sheet({
  name,
  open,
  onDismiss,
  title,
  subtitle,
  snapPoints,
  scrollable = true,
  showDragIndicator = true,
  headerRight,
  footer,
  children,
  className,
  testID,
}: SheetProps) {
  const appTheme = useAppTheme();
  const insets = useSafeAreaInsets();
  const modifiers = getSheetModifiers(appTheme.colorScheme);

  function handleDismiss() {
    Keyboard.dismiss();
    onDismiss();
  }

  const content = scrollable ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingTop: title ? 8 : 4,
        paddingBottom: footer ? 16 : Math.max(insets.bottom, 24),
      }}
    >
      {children}
    </ScrollView>
  ) : (
    <View
      className={cn("px-5", className)}
      style={{
        paddingTop: title ? 8 : 4,
        paddingBottom: footer ? 16 : Math.max(insets.bottom, 24),
      }}
    >
      {children}
    </View>
  );

  return (
    <Host style={{ position: "absolute" }} pointerEvents="none">
      <BottomSheet
        isPresented={open}
        onDismiss={handleDismiss}
        snapPoints={snapPoints}
        showDragIndicator={showDragIndicator}
        containerColor={appTheme.colors.background}
        contentPadding={0}
        modifiers={modifiers}
        testID={testID ?? name}
      >
        <View className="bg-background w-full">
          {title ? (
            <View className="flex-row items-start justify-between gap-3 px-5 pt-4 pb-3">
              <View className="flex-1 gap-0.5">
                <Text variant="heading">{title}</Text>
                {subtitle ? (
                  <Text variant="caption" tone="secondary">
                    {subtitle}
                  </Text>
                ) : null}
              </View>
              <View className="flex-row items-center gap-2">
                {headerRight}
                <IconButton
                  icon="X"
                  size="sm"
                  accessibilityLabel="Close"
                  onPress={handleDismiss}
                />
              </View>
            </View>
          ) : null}
          {content}
          {footer ? (
            <View
              className="border-t border-border px-5 pt-3 bg-background"
              style={{ paddingBottom: Math.max(insets.bottom, 16) }}
            >
              {footer}
            </View>
          ) : null}
        </View>
      </BottomSheet>
    </Host>
  );
}

export default Sheet;
