import { Text as RNText, type TextProps as RNTextProps } from "react-native";
import Animated from "react-native-reanimated";

import {
  textToneClasses,
  textVariantClasses,
  textWeightClasses,
  type TextTone,
  type TextVariant,
  type TextWeight,
} from "~/theme/typography";
import { cn } from "~/utils/tailwind";
import createClassComponent from "../utils/createClassComponent";

export type TextProps = {
  variant?: TextVariant;
  tone?: TextTone;
  weight?: TextWeight;
  /** @deprecated Prefer `variant`. */
  type?: "header" | "body" | "bodyBold";
  /** @deprecated Prefer `variant`. */
  size?: "2xl" | "xl" | "l" | "m" | "s" | "xs";
} & RNTextProps;

const legacySizeClasses: Record<NonNullable<TextProps["size"]>, string> = {
  "2xl": "text-3xl",
  xl: "text-xl",
  l: "text-lg",
  m: "text-base",
  s: "text-sm",
  xs: "text-xs",
};

const legacyTypeClasses: Record<NonNullable<TextProps["type"]>, string> = {
  body: "font-body",
  bodyBold: "font-body-bold",
  header: "font-display",
};

function Text({
  variant,
  tone,
  weight,
  type = "body",
  size = "m",
  className,
  ...props
}: TextProps) {
  const variantClass = variant
    ? textVariantClasses[variant]
    : cn(legacySizeClasses[size], legacyTypeClasses[type]);

  const toneClass = textToneClasses[tone ?? "primary"];
  const weightClass = weight ? textWeightClasses[weight] : undefined;

  return (
    <RNText
      {...props}
      className={cn(toneClass, variantClass, weightClass, className)}
    />
  );
}

export default Text;

export const AnimatedText = Animated.createAnimatedComponent(
  createClassComponent(Text),
);
