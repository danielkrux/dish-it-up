import { View } from "react-native";

import Icon from "~/components/Icon";
import { Pressable } from "~/components/Pressable";
import Text from "~/components/Text";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { cn } from "~/utils/tailwind";
import type { SegmentedPickerProps } from "./types";

export function SegmentedPicker<T extends string>({
  value,
  options,
  onChange,
  iconOnly = false,
  disabled = false,
  accessibilityLabel,
  className,
  style,
}: SegmentedPickerProps<T>) {
  const appTheme = useAppTheme();

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      style={[{ borderCurve: "continuous" }, style]}
      className={cn(
        "flex-row items-center rounded-xl bg-surface p-[3px]",
        className,
      )}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: selected, disabled }}
            disabled={disabled}
            onPress={() => {
              if (!selected) onChange(option.value);
            }}
            pressedOpacity={0.85}
            style={{ borderCurve: "continuous" }}
            className={cn(
              "flex-row items-center justify-center rounded-[9px]",
              iconOnly ? "w-[36px] h-[32px]" : "flex-1 min-h-[34px] px-3",
              selected ? "bg-background" : "bg-transparent",
            )}
          >
            {iconOnly && option.icon ? (
              <Icon
                name={option.icon}
                size={17}
                color={
                  selected ? appTheme.colors.accent : appTheme.colors.muted
                }
              />
            ) : (
              <Text
                className={cn(
                  "font-body-bold text-sm leading-5",
                  selected ? "text-foreground" : "text-muted",
                )}
              >
                {option.label}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

export default SegmentedPicker;
export type { SegmentedOption, SegmentedPickerProps } from "./types";
