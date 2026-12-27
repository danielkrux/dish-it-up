import {
  ActivityIndicator,
  type PressableProps as RNPressableProps,
} from "react-native";

import { useAppTheme } from "~/hooks/useThemeConfig";
import { cn } from "~/utils/tailwind";
import Icon, { type IconName } from "./Icon";
import { Pressable } from "./Pressable";
import Text from "./Text";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "subtle"
  | "destructive";

export type ButtonSize = "sm" | "md" | "small" | "large";

export type ButtonProps = {
  label?: string;
  /** @deprecated Prefer `label`. */
  children?: string;
  size?: ButtonSize;
  variant?: ButtonVariant;
  fullWidth?: boolean;
  loading?: boolean;
  icon?: IconName;
  iconPosition?: "left" | "right";
  className?: string;
} & Omit<RNPressableProps, "children">;

const variantContainerClasses: Record<ButtonVariant, string> = {
  primary: "bg-primary",
  secondary: "bg-surface",
  subtle: "bg-highlight-surface",
  ghost: "bg-transparent",
  destructive: "bg-danger",
};

const variantTextClasses: Record<ButtonVariant, string> = {
  primary: "text-on-primary",
  secondary: "text-foreground",
  subtle: "text-highlight-foreground",
  ghost: "text-accent",
  destructive: "text-on-danger",
};

function resolveSize(size: ButtonSize | undefined, isLegacy: boolean) {
  if (size === "small" || size === "sm") return "sm" as const;
  if (size === "large" || size === "md") return "md" as const;
  return isLegacy ? ("sm" as const) : ("md" as const);
}

function Button({
  variant = "primary",
  size,
  label,
  children,
  fullWidth,
  disabled,
  loading,
  style,
  icon,
  iconPosition = "left",
  className,
  accessibilityLabel,
  ...props
}: ButtonProps) {
  const appTheme = useAppTheme();
  const isLegacy = label === undefined;
  const resolvedSize = resolveSize(size, isLegacy);
  const text = label ?? children ?? "";
  const isDisabled = Boolean(disabled || loading);

  const shouldStretch =
    fullWidth !== undefined
      ? fullWidth
      : isLegacy
        ? size === "large"
        : resolvedSize === "md";

  const spinnerColor =
    variant === "primary"
      ? appTheme.colors.onPrimary
      : variant === "destructive"
        ? appTheme.colors.onDanger
        : variant === "subtle"
          ? appTheme.colors.highlightForeground
          : variant === "ghost"
            ? appTheme.colors.accent
            : appTheme.colors.foreground;

  const iconSize = resolvedSize === "sm" ? 15 : 17;

  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? text}
      accessibilityState={{ disabled: isDisabled, busy: Boolean(loading) }}
      disabled={isDisabled}
      pressedOpacity={0.8}
      style={
        typeof style === "function"
          ? (state) => [{ borderCurve: "continuous" }, style(state)]
          : [{ borderCurve: "continuous" }, style]
      }
      className={cn(
        "flex-row items-center justify-center gap-2",
        variantContainerClasses[variant],
        resolvedSize === "sm"
          ? "min-h-[36px] rounded-xl px-3.5 py-2"
          : "min-h-[48px] rounded-2xl px-4 py-3",
        shouldStretch ? "self-stretch" : "self-start",
        className,
      )}
    >
      {loading ? (
        <ActivityIndicator
          className="my-[1px]"
          size="small"
          color={spinnerColor}
        />
      ) : (
        <>
          {icon && iconPosition === "left" ? (
            <Icon
              className={variantTextClasses[variant]}
              strokeWidth={2.2}
              name={icon}
              size={iconSize}
            />
          ) : null}
          <Text
            className={cn(
              "font-body-bold",
              resolvedSize === "sm" ? "text-sm leading-5" : "text-base leading-6",
              variantTextClasses[variant],
            )}
          >
            {text}
          </Text>
          {icon && iconPosition === "right" ? (
            <Icon
              className={variantTextClasses[variant]}
              strokeWidth={2.2}
              name={icon}
              size={iconSize}
            />
          ) : null}
        </>
      )}
    </Pressable>
  );
}

export default Button;
