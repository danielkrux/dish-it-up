import { LinearGradient, type LinearGradientPoint } from "expo-linear-gradient";
import type React from "react";
import type { StyleProp, ViewStyle } from "react-native";

import useSafeAreaInsets from "~/hooks/useSafeAreaInsets";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { cn } from "~/utils/tailwind";
import Button, { type ButtonProps } from "./Button";

export type FloatingFooterProps = {
  children: React.ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
  end?: LinearGradientPoint;
};

export function FloatingFooter({
  children,
  className,
  style,
  end,
}: FloatingFooterProps) {
  const appTheme = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <LinearGradient
      colors={[`${appTheme.colors.background}00`, appTheme.colors.background]}
      end={end}
      className={cn("absolute bottom-0 px-6 w-full pt-12", className)}
      style={[{ paddingBottom: Math.max(insets.bottom + 12, 16) }, style]}
      pointerEvents="box-none"
    >
      {children}
    </LinearGradient>
  );
}

export type FloatingButtonProps = ButtonProps & {
  containerClassName?: string;
  containerStyle?: StyleProp<ViewStyle>;
  gradientEnd?: LinearGradientPoint;
};

export function FloatingButton({
  containerClassName,
  containerStyle,
  gradientEnd,
  variant = "primary",
  fullWidth = true,
  ...buttonProps
}: FloatingButtonProps) {
  return (
    <FloatingFooter
      className={containerClassName}
      style={containerStyle}
      end={gradientEnd}
    >
      <Button variant={variant} fullWidth={fullWidth} {...buttonProps} />
    </FloatingFooter>
  );
}

export default FloatingButton;
