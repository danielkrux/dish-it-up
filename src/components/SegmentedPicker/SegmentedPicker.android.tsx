import { Host } from "@expo/ui";
import { SegmentedControl } from "@expo/ui/community/segmented-control";
import {
  Icon as ComposeIcon,
  SegmentedButton,
  SingleChoiceSegmentedButtonRow,
  Text as ComposeText,
} from "@expo/ui/jetpack-compose";

import { useAppTheme } from "~/hooks/useThemeConfig";
import type { SegmentedPickerProps } from "./types";

export function SegmentedPicker<T extends string>({
  value,
  options,
  onChange,
  iconOnly = false,
  disabled = false,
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
        tintColor={appTheme.colors.primary}
        style={style}
        onChange={(event) => {
          const next = options[event.nativeEvent.selectedSegmentIndex];
          if (next) onChange(next.value);
        }}
      />
    );
  }

  return (
    <Host
      matchContents
      colorScheme={appTheme.colorScheme}
      style={[{ flexShrink: 0 }, style]}
    >
      <SingleChoiceSegmentedButtonRow>
        {options.map((option, index) => (
          <SegmentedButton
            key={option.value}
            selected={index === selectedIndex}
            enabled={!disabled}
            onClick={() => onChange(option.value)}
            colors={{
              activeContainerColor: appTheme.colors.surface,
              activeContentColor: appTheme.colors.accent,
              inactiveContainerColor: appTheme.colors.background,
              inactiveContentColor: appTheme.colors.muted,
              activeBorderColor: appTheme.colors.border,
              inactiveBorderColor: appTheme.colors.border,
            }}
          >
            <SegmentedButton.Label>
              {option.androidIcon ? (
                <ComposeIcon
                  source={option.androidIcon}
                  size={18}
                  contentDescription={option.label}
                />
              ) : (
                <ComposeText>{option.label}</ComposeText>
              )}
            </SegmentedButton.Label>
          </SegmentedButton>
        ))}
      </SingleChoiceSegmentedButtonRow>
    </Host>
  );
}

export default SegmentedPicker;
export type { SegmentedOption, SegmentedPickerProps } from "./types";
