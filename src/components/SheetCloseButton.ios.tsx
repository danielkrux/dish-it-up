import { Host } from "@expo/ui";
import { Button as SwiftUIButton } from "@expo/ui/swift-ui";
import {
  buttonBorderShape,
  buttonStyle,
  controlSize,
  labelStyle,
} from "@expo/ui/swift-ui/modifiers";

export function SheetCloseButton({ onPress }: { onPress: () => void }) {
  return (
    <Host matchContents>
      <SwiftUIButton
        label="Close"
        systemImage="xmark"
        onPress={onPress}
        modifiers={[
          buttonStyle("glass"),
          buttonBorderShape("circle"),
          labelStyle("iconOnly"),
          controlSize("large"),
        ]}
      />
    </Host>
  );
}

export default SheetCloseButton;
