import { Host } from "@expo/ui";
import { Button as SwiftUIButton, Menu } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  buttonStyle,
  disabled,
  foregroundStyle,
  frame,
  labelStyle,
  menuIndicator,
  menuStyle,
} from "@expo/ui/swift-ui/modifiers";

import { useAppTheme } from "~/hooks/useThemeConfig";

export type TimerRowMenuProps = {
  timerLabel: string;
  canSubtractMinute: boolean;
  onSubtractMinute: () => void;
  onRestart: () => void;
  onDelete: () => void;
};

function TimerRowMenu({
  timerLabel,
  canSubtractMinute,
  onSubtractMinute,
  onRestart,
  onDelete,
}: TimerRowMenuProps) {
  const appTheme = useAppTheme();
  const triggerLabel = `More options for ${timerLabel}`;

  return (
    <Host matchContents colorScheme={appTheme.colorScheme}>
      <Menu
        label={triggerLabel}
        systemImage="ellipsis"
        modifiers={[
          menuStyle("button"),
          buttonStyle("plain"),
          labelStyle("iconOnly"),
          menuIndicator("hidden"),
          foregroundStyle(appTheme.colors.muted),
          frame({ width: 44, height: 44 }),
          accessibilityLabel(triggerLabel),
        ]}
      >
        <SwiftUIButton
          label="Subtract 1 min"
          systemImage="minus"
          onPress={onSubtractMinute}
          modifiers={[disabled(!canSubtractMinute)]}
        />
        <SwiftUIButton
          label="Restart"
          systemImage="arrow.counterclockwise"
          onPress={onRestart}
        />
        <SwiftUIButton
          label="Delete timer"
          systemImage="trash"
          role="destructive"
          onPress={onDelete}
        />
      </Menu>
    </Host>
  );
}

export default TimerRowMenu;
