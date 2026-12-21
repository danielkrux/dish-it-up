import type { SnapPoint } from "@expo/ui";
import type React from "react";
import { View } from "react-native";

import Button from "~/components/Button";
import { Sheet } from "~/components/Sheet";

export type FormSheetProps = {
  name?: string;
  open: boolean;
  onDismiss: () => void;
  title: string;
  subtitle?: string;
  cancelLabel?: string;
  submitLabel?: string;
  onSubmit: () => void | Promise<void>;
  submitDisabled?: boolean;
  submitting?: boolean;
  snapPoints?: SnapPoint[];
  scrollable?: boolean;
  showDragIndicator?: boolean;
  children: React.ReactNode;
  testID?: string;
};

export function FormSheet({
  name,
  open,
  onDismiss,
  title,
  subtitle,
  cancelLabel = "Cancel",
  submitLabel = "Save",
  onSubmit,
  submitDisabled = false,
  submitting = false,
  snapPoints,
  scrollable = true,
  showDragIndicator = true,
  children,
  testID,
}: FormSheetProps) {
  return (
    <Sheet
      name={name}
      open={open}
      onDismiss={onDismiss}
      title={title}
      subtitle={subtitle}
      snapPoints={snapPoints}
      scrollable={scrollable}
      showDragIndicator={showDragIndicator}
      testID={testID}
      footer={
        <View className="flex-row gap-3">
          <Button
            label={cancelLabel}
            variant="secondary"
            fullWidth={false}
            className="flex-1"
            disabled={submitting}
            onPress={onDismiss}
          />
          <Button
            label={submitLabel}
            variant="primary"
            fullWidth={false}
            className="flex-1"
            loading={submitting}
            disabled={submitDisabled || submitting}
            onPress={onSubmit}
          />
        </View>
      }
    >
      {children}
    </Sheet>
  );
}

export default FormSheet;
