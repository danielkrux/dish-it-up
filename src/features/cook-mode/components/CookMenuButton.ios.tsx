import { Host } from "@expo/ui";
import { Button as SwiftUIButton, Menu } from "@expo/ui/swift-ui";
import {
  buttonBorderShape,
  buttonStyle,
  controlSize,
  labelStyle,
} from "@expo/ui/swift-ui/modifiers";

export type CookMenuButtonProps = {
  timerCount: number;
  onOpenTimers: () => void;
  onFinishCooking: () => void;
};

function CookMenuButton({
  timerCount,
  onOpenTimers,
  onFinishCooking,
}: CookMenuButtonProps) {
  return (
    <Host matchContents>
      <Menu
        label="Cook options"
        systemImage="ellipsis"
        modifiers={[
          buttonStyle("glass"),
          buttonBorderShape("circle"),
          labelStyle("iconOnly"),
          controlSize("large"),
        ]}
      >
        <SwiftUIButton
          label={timerCount > 0 ? `Timers (${timerCount})` : "New timer"}
          systemImage="timer"
          onPress={onOpenTimers}
        />
        <SwiftUIButton
          label="Finish & log cooking"
          systemImage="checkmark.circle"
          onPress={onFinishCooking}
        />
      </Menu>
    </Host>
  );
}

export default CookMenuButton;
