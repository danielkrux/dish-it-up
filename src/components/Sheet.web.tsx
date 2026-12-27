import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";

import { Dialog, DialogContent } from "~/components/Dialog/Dialog";
import { SheetCloseButton } from "~/components/SheetCloseButton";
import Text from "~/components/Text";

export async function presentSheet(_name: string, _index?: number) {
  // Controlled via `open` prop on web fallback.
}

export async function dismissSheet(_name: string, _animated = true) {
  // Controlled via `onDismiss` prop on web fallback.
}

export type SheetProps = {
  name?: string;
  open?: boolean;
  onDismiss?: () => void;
  title?: string;
  subtitle?: string | null;
  showClose?: boolean;
  leftAction?: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  onClose?: () => void;
  scrollable?: boolean;
  detents?: ("auto" | "peek" | number)[];
  backgroundColor?: string;
  grabber?: boolean;
  children?: ReactNode;
  testID?: string;
};

export function Sheet({
  open = false,
  onDismiss,
  title,
  subtitle,
  showClose = true,
  leftAction,
  header,
  footer,
  onClose,
  scrollable = false,
  children,
}: SheetProps) {
  function handleClose() {
    if (onClose) onClose();
    else onDismiss?.();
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
  ) : null;

  return (
    <Dialog open={open}>
      <DialogContent
        onClose={handleClose}
        className="bg-background p-0 overflow-hidden max-h-[85vh] w-full max-w-lg"
      >
        {header !== undefined ? header : defaultHeader}
        {scrollable ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}
          >
            {children}
          </ScrollView>
        ) : (
          <View className="px-5 pb-5">{children}</View>
        )}
        {footer ? (
          <View className="border-t border-border bg-background px-5 py-3">
            {footer}
          </View>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

export default Sheet;
