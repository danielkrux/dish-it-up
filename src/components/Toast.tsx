import { TouchableOpacity, View } from "react-native";
import type { BaseToastProps } from "react-native-toast-message";

import { cn } from "~/utils/tailwind";
import Text from "./Text";

function Toast({
  text1,
  text2,
  renderLeadingIcon,
  style,
  ...props
}: BaseToastProps) {
  return (
    <TouchableOpacity
      activeOpacity={1}
      {...props}
      className={cn(
        "bg-background  rounded-full flex-row gap-3 items-center mt-4 gap-4 py-3 px-6 mx-4 border border-border mt-safe",
      )}
    >
      <View className="absolute left-6">{renderLeadingIcon?.()}</View>
      <View className="flex-1 ml-10">
        <Text
          variant="body"
          weight="bold"
          numberOfLines={1}
          className={cn({
            "text-center": !text2,
          })}
        >
          {text1}
        </Text>
        {text2 ? (
          <Text variant="caption" tone="secondary" numberOfLines={2}>
            {text2}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

export default Toast;
