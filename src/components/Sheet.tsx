import {
  TrueSheet,
  type DidDismissEvent,
  type DidPresentEvent,
  type TrueSheetProps,
} from "@lodev09/react-native-true-sheet";
import {
  type ComponentRef,
  type ReactNode,
  useEffect,
  useId,
  useRef,
} from "react";
import { Keyboard, ScrollView, View } from "react-native";

import { SheetCloseButton } from "~/components/SheetCloseButton";
import Text from "~/components/Text";
import useSafeAreaInsets from "~/hooks/useSafeAreaInsets";
import { useAppTheme } from "~/hooks/useThemeConfig";

export async function presentSheet(name: string, index?: number) {
  try {
    await TrueSheet.present(name, index);
  } catch {
    // Ignore if already presented or unmounted.
  }
}

export async function dismissSheet(name: string, animated = true) {
  try {
    await TrueSheet.dismiss(name, animated);
  } catch {
    // Ignore if already dismissed.
  }
}

export type SheetProps = Omit<TrueSheetProps, "header" | "footer" | "name"> & {
  name?: string;
  open?: boolean;
  onDismiss?: () => void;
  title?: string;
  subtitle?: string | null;
  showClose?: boolean;
  leftAction?: ReactNode;
  header?: TrueSheetProps["header"];
  footer?: ReactNode;
  onClose?: () => void;
  scrollable?: boolean;
  children?: ReactNode;
};

export function Sheet({
  name,
  open,
  onDismiss,
  title,
  subtitle,
  showClose = true,
  leftAction,
  header,
  footer,
  onClose,
  scrollable = false,
  detents = ["auto"],
  backgroundColor,
  grabber = true,
  scrollableRef,
  onDidPresent,
  onDidDismiss,
  children,
  ...props
}: SheetProps) {
  const generatedName = useId();
  const sheetName = name ?? `sheet-${generatedName}`;
  const sheetRef = useRef<TrueSheet>(null);
  const internalScrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const isPresentedRef = useRef(false);
  const appTheme = useAppTheme();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (open === undefined) return;
    if (open && !isPresentedRef.current) {
      sheetRef.current?.present().catch(() => {});
    } else if (!open && isPresentedRef.current) {
      sheetRef.current?.dismiss().catch(() => {});
    }
  }, [open]);

  function handleClose() {
    Keyboard.dismiss();
    if (onClose) {
      onClose();
    } else if (isPresentedRef.current) {
      sheetRef.current?.dismiss().catch(() => {});
    } else {
      dismissSheet(sheetName, true);
    }
  }

  function handleDidPresent(event: DidPresentEvent) {
    isPresentedRef.current = true;
    onDidPresent?.(event);
  }

  function handleDidDismiss(event: DidDismissEvent) {
    isPresentedRef.current = false;
    Keyboard.dismiss();
    onDismiss?.();
    onDidDismiss?.(event);
  }

  const hasHeader = Boolean(title || subtitle || showClose || leftAction);

  const defaultHeader = hasHeader ? (
    <View className="flex-row items-center px-5 pt-5 pb-3">
      <View className="w-11 items-start">{leftAction ?? null}</View>
      <View className="flex-1 items-center px-1">
        {title ? (
          <Text
            accessibilityRole="header"
            variant="heading"
            numberOfLines={2}
            className="text-center"
          >
            {title}
          </Text>
        ) : null}
        {subtitle ? (
          <Text
            variant="caption"
            tone="secondary"
            numberOfLines={2}
            className="text-center mt-0.5"
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View className="w-11 items-end">
        {showClose ? <SheetCloseButton onPress={handleClose} /> : null}
      </View>
    </View>
  ) : undefined;

  const footerElement = footer ? (
    <View
      className="border-t border-border bg-background px-5 pt-3"
      style={{ paddingBottom: Math.max(insets.bottom, 16) }}
    >
      {footer}
    </View>
  ) : undefined;

  return (
    <TrueSheet
      ref={sheetRef}
      name={sheetName}
      detents={detents}
      grabber={grabber}
      backgroundColor={backgroundColor ?? appTheme.colors.background}
      scrollableRef={scrollable ? internalScrollRef : scrollableRef}
      header={header !== undefined ? header : defaultHeader}
      footer={footerElement}
      onDidPresent={handleDidPresent}
      onDidDismiss={handleDidDismiss}
      {...props}
    >
      {scrollable ? (
        <ScrollView
          ref={internalScrollRef}
          keyboardShouldPersistTaps="handled"
          contentInsetAdjustmentBehavior="automatic"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 4,
            paddingBottom: footer ? 24 : Math.max(insets.bottom, 32),
          }}
        >
          {children}
        </ScrollView>
      ) : (
        <View
          className="px-5 pt-1"
          style={{ paddingBottom: footer ? 16 : Math.max(insets.bottom, 28) }}
        >
          {children}
        </View>
      )}
    </TrueSheet>
  );
}

export default Sheet;
