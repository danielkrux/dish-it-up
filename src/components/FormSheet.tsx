import { ActivityIndicator, View } from "react-native";

import { Pressable } from "~/components/Pressable";
import { Sheet, type SheetProps, dismissSheet } from "~/components/Sheet";
import Text from "~/components/Text";
import { useAppTheme } from "~/hooks/useThemeConfig";

export type FormSheetProps = Omit<
  SheetProps,
  "header" | "showClose" | "leftAction" | "onClose"
> & {
  cancelLabel?: string;
  submitLabel?: string;
  onCancel?: () => void;
  onSubmit?: () => void | Promise<void>;
  cancelDisabled?: boolean;
  submitDisabled?: boolean;
  submitting?: boolean;
};

export function FormSheet({
  name,
  title,
  subtitle,
  cancelLabel = "Cancel",
  submitLabel = "Save",
  onCancel,
  onSubmit,
  onDismiss,
  cancelDisabled = false,
  submitDisabled = false,
  submitting = false,
  ...props
}: FormSheetProps) {
  const appTheme = useAppTheme();

  function handleCancel() {
    if (onCancel) {
      onCancel();
    } else if (onDismiss) {
      onDismiss();
    } else if (name) {
      dismissSheet(name, true);
    }
  }

  const isSubmitDisabled = Boolean(submitDisabled || submitting);
  const isCancelDisabled = Boolean(cancelDisabled || submitting);

  return (
    <Sheet
      name={name}
      onDismiss={onDismiss}
      header={
        <View className="px-5 pt-4 pb-3 gap-2">
          <View className="flex-row items-center justify-between gap-3">
            <Pressable
              accessibilityRole="button"
              disabled={isCancelDisabled}
              hitSlop={8}
              onPress={handleCancel}
              className="py-2"
            >
              <Text variant="body">{cancelLabel}</Text>
            </Pressable>

            {onSubmit ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={submitLabel}
                accessibilityState={{
                  disabled: isSubmitDisabled,
                  busy: submitting,
                }}
                disabled={isSubmitDisabled}
                hitSlop={4}
                onPress={onSubmit}
                style={{ borderCurve: "continuous" }}
                className="bg-primary rounded-full px-[18px] py-[10px] min-w-[72px] items-center justify-center"
              >
                {submitting ? (
                  <ActivityIndicator
                    size="small"
                    color={appTheme.colors.onPrimary}
                  />
                ) : (
                  <Text variant="body" weight="bold" tone="onPrimary">
                    {submitLabel}
                  </Text>
                )}
              </Pressable>
            ) : null}
          </View>

          {title ? (
            <Text accessibilityRole="header" variant="title" numberOfLines={2}>
              {title}
            </Text>
          ) : null}

          {subtitle ? (
            <Text variant="caption" tone="secondary" numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      }
      {...props}
    />
  );
}

export default FormSheet;
