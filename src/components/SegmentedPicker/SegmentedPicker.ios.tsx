import { Host } from "@expo/ui";
import { SegmentedControl } from "@expo/ui/community/segmented-control";
import { Image, Picker } from "@expo/ui/swift-ui";
import {
  accessibilityLabel as accessibilityLabelModifier,
  background,
  disabled as disabledModifier,
  environment,
  pickerStyle,
  shapes,
  tag,
} from "@expo/ui/swift-ui/modifiers";

import { useAppTheme } from "~/hooks/useThemeConfig";
import type { SegmentedPickerProps } from "./types";

export function SegmentedPicker<T extends string>({
  value,
  options,
  onChange,
  iconOnly = false,
  disabled = false,
  accessibilityLabel,
  style,
}: SegmentedPickerProps<T>) {
  const appTheme = useAppTheme();
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );

  if (!iconOnly) {
    return (
      <SegmentedControl
        values={options.map((option) => option.label)}
        selectedIndex={selectedIndex}
        enabled={!disabled}
        appearance={appTheme.colorScheme}
        style={style}
        onChange={(event) => {
          const next = options[event.nativeEvent.selectedSegmentIndex];
          if (next) onChange(next.value);
        }}
      />
    );
  }

  const modifiers = [
    pickerStyle("segmented"),
    background(appTheme.colors.surface, shapes.capsule()),
    environment("colorScheme", appTheme.colorScheme),
    ...(disabled ? [disabledModifier()] : []),
    ...(accessibilityLabel
      ? [accessibilityLabelModifier(accessibilityLabel)]
      : []),
  ];

  return (
    <Host matchContents ignoreSafeArea="all" style={[{ flexShrink: 0 }, style]}>
      <Picker
        selection={selectedIndex}
        label={accessibilityLabel ?? ""}
        modifiers={modifiers}
        onSelectionChange={(selection) => {
          if (typeof selection !== "number") return;
          const next = options[selection];
          if (next) onChange(next.value);
        }}
      >
        {options.map((option, index) => (
          <Image
            key={option.value}
            systemName={option.sfSymbol ?? "square"}
            size={15}
            modifiers={[tag(index), accessibilityLabelModifier(option.label)]}
          />
        ))}
      </Picker>
    </Host>
  );
}

export default SegmentedPicker;
export type { SegmentedOption, SegmentedPickerProps } from "./types";
