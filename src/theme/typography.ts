export const fontFamilies = {
  display: "Fraunces-Bold",
  body: "DMSans-Regular",
  bodyBold: "DMSans-Bold",
} as const;

export const textVariantClasses = {
  display: "font-display text-ds-display",
  title: "font-display text-ds-title",
  heading: "font-display text-ds-heading",
  subheading: "font-display text-ds-subheading",
  headline: "font-body-bold text-[18px] leading-6",
  body: "font-body text-base leading-6",
  caption: "font-body text-sm leading-5",
  footnote: "font-body text-xs leading-4",
} as const;

export const textToneClasses = {
  primary: "text-foreground",
  secondary: "text-muted",
  muted: "text-muted",
  accent: "text-accent",
  danger: "text-danger",
  onPrimary: "text-on-primary",
  highlight: "text-highlight-foreground",
  inverse: "text-white",
} as const;

export const textWeightClasses = {
  regular: "font-body",
  bold: "font-body-bold",
} as const;

export type TextVariant = keyof typeof textVariantClasses;
export type TextTone = keyof typeof textToneClasses;
export type TextWeight = keyof typeof textWeightClasses;
