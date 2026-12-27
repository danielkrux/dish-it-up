import type { ImageSourcePropType, StyleProp, ViewStyle } from "react-native";
import type { SFSymbol } from "sf-symbols-typescript";

import type { IconName } from "~/components/Icon";

export type SegmentedOption<T extends string> = {
  value: T;
  label: string;
  sfSymbol?: SFSymbol;
  icon?: IconName;
  androidIcon?: ImageSourcePropType;
};

export type SegmentedPickerProps<T extends string> = {
  value: T;
  options: readonly SegmentedOption<T>[];
  onChange: (value: T) => void;
  iconOnly?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  className?: string;
  style?: StyleProp<ViewStyle>;
};
