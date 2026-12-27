import React from "react";

import { useAppTheme } from "~/hooks/useThemeConfig";
import { cn } from "~/utils/tailwind";
import Icon, { type IconName } from "./Icon";
import { Pressable } from "./Pressable";
import Text from "./Text";

export type ChipData = {
  label: string | undefined;
  value: string;
  icon?: IconName;
};

export type ChipProps = ChipData & {
  isSelected?: boolean;
  showCheck?: boolean;
  onPress?: (value: string) => void;
  onLongPress?: (value: string) => void;
  className?: string;
};

function Chip({
  label,
  value,
  isSelected,
  showCheck = false,
  icon,
  onPress,
  onLongPress,
  className,
}: ChipProps) {
  const appTheme = useAppTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: Boolean(isSelected) }}
      hitSlop={4}
      onPress={onPress ? () => onPress(value) : undefined}
      onLongPress={onLongPress ? () => onLongPress(value) : undefined}
      pressedOpacity={0.8}
      className={cn(
        "flex-row items-center justify-center rounded-full border gap-1.5 px-3.5 py-1.5 min-h-[37px]",
        isSelected
          ? "bg-primary border-primary"
          : "bg-transparent border-border",
        className,
      )}
    >
      {icon ? (
        <Icon
          size={15}
          name={icon}
          color={isSelected ? appTheme.colors.onPrimary : appTheme.colors.muted}
        />
      ) : null}
      {showCheck && isSelected ? (
        <Icon
          size={15}
          name="Check"
          strokeWidth={2.5}
          color={appTheme.colors.onPrimary}
        />
      ) : null}
      <Text
        className={cn(
          "font-body-bold text-sm leading-5",
          isSelected ? "text-on-primary" : "text-foreground",
        )}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default Chip;
