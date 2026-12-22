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
  headline: "font-body-bold text-ds-headline",
  body: "font-body text-ds-body",
  caption: "font-body text-ds-caption",
  footnote: "font-body text-ds-footnote",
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
