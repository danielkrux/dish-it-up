import { Platform, View } from "react-native";
import type { BaseToastProps } from "react-native-toast-message";
import ToastMessage from "react-native-toast-message";

import { Pressable } from "./Pressable";
import Text from "./Text";

export type AppToastProps = {
  actionLabel?: string;
  onAction?: () => void;
};

type ToastProps = BaseToastProps & {
  props?: AppToastProps;
};

function Toast({
  text1,
  text2,
  renderLeadingIcon,
  props: customProps,
}: ToastProps) {
  const hasAction = Boolean(customProps?.actionLabel && customProps?.onAction);

  function handleAction() {
    ToastMessage.hide();
    customProps?.onAction?.();
  }

  return (
    <View
      style={[
        { borderCurve: "continuous" },
        Platform.select({
          ios: {
            shadowColor: "#20160C",
            shadowOpacity: 0.14,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: 6 },
          },
          android: { elevation: 4 },
          default: undefined,
        }),
      ]}
      className="mx-4 mt-4 mt-safe min-h-[48px] flex-row items-center gap-3 rounded-full border border-border bg-surface pl-4 pr-3 py-2.5"
    >
      {renderLeadingIcon ? (
        <View className="shrink-0">{renderLeadingIcon()}</View>
      ) : null}

      <View className="flex-1 min-w-0 justify-center">
        {text1 ? (
          <Text variant="body" weight="bold" numberOfLines={1}>
            {text1}
          </Text>
        ) : null}
        {text2 ? (
          <Text variant="caption" tone="secondary" numberOfLines={2}>
            {text2}
          </Text>
        ) : null}
      </View>

      {hasAction ? (
        <Pressable
          haptic="selection"
          accessibilityRole="button"
          accessibilityLabel={customProps?.actionLabel}
          onPress={handleAction}
          hitSlop={8}
          className="min-h-[36px] shrink-0 justify-center rounded-full bg-primary/15 px-3.5"
        >
          <Text variant="caption" weight="bold" tone="accent">
            {customProps?.actionLabel}
          </Text>
        </Pressable>
      ) : (
        <View className="w-1" />
      )}
    </View>
  );
}

export default Toast;
