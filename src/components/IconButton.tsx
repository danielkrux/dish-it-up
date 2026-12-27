import { type PressableProps as RNPressableProps } from "react-native";

import { useAppTheme } from "~/hooks/useThemeConfig";
import { cn } from "~/utils/tailwind";
import Icon, { type IconName } from "./Icon";
import { Pressable } from "./Pressable";

export type IconButtonSize = "sm" | "md" | "lg" | "small" | "medium" | "large";
export type IconButtonVariant = "surface" | "primary" | "secondary" | "filled" | "ghost";

export type IconButtonProps = {
  icon: IconName;
  size?: IconButtonSize;
  ghost?: boolean;
  variant?: IconButtonVariant;
  iconClassName?: string;
  iconColor?: string;
  className?: string;
} & RNPressableProps;

const iconSizeMap: Record<IconButtonSize, number> = {
  sm: 16,
  small: 14,
  md: 20,
  medium: 18,
  lg: 22,
  large: 22,
};

const containerSizeClasses: Record<IconButtonSize, string> = {
  sm: "w-9 h-9",
  small: "w-8 h-8",
  md: "w-11 h-11",
  medium: "w-10 h-10",
  lg: "w-12 h-12",
  large: "w-11 h-11",
};

function IconButton({
  icon,
  size = "md",
  ghost,
  variant = "surface",
  iconClassName,
  iconColor,
  className,
  hitSlop,
  ...props
}: IconButtonProps) {
  const appTheme = useAppTheme();
  const effectiveVariant = ghost ? "ghost" : variant;
  const resolvedIconSize = iconSizeMap[size];

  const isSmall = size === "sm" || size === "small";
  const resolvedHitSlop = hitSlop ?? (isSmall ? 6 : undefined);

  const bgClass =
    effectiveVariant === "ghost"
      ? "bg-transparent"
      : effectiveVariant === "filled"
        ? "bg-primary"
        : effectiveVariant === "secondary"
          ? "bg-primary/15"
          : "bg-surface";

  const defaultIconColor =
    effectiveVariant === "filled"
      ? appTheme.colors.onPrimary
      : effectiveVariant === "secondary"
        ? appTheme.colors.accent
        : appTheme.colors.foreground;

  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={resolvedHitSlop}
      pressedOpacity={0.75}
      {...props}
      className={cn(
        "rounded-full items-center justify-center",
        containerSizeClasses[size],
        bgClass,
        className,
      )}
    >
      <Icon
        name={icon}
        size={resolvedIconSize}
        color={iconClassName ? iconColor : (iconColor ?? defaultIconColor)}
        className={iconClassName}
      />
    </Pressable>
  );
}

export default IconButton;
