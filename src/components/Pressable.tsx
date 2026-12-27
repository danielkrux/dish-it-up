import { impactAsync, ImpactFeedbackStyle, selectionAsync } from "expo-haptics";
import { useState } from "react";
import {
  Platform,
  Pressable as RNPressable,
  type GestureResponderEvent,
  type PressableProps as RNPressableProps,
  type PressableStateCallbackType,
  type StyleProp,
  type ViewStyle,
} from "react-native";

export type PressableProps = Omit<RNPressableProps, "style"> & {
  className?: string;
  pressedOpacity?: number;
  haptic?: boolean | "light" | "selection";
  style?:
    | StyleProp<ViewStyle>
    | ((state: PressableStateCallbackType) => StyleProp<ViewStyle>);
};

export function Pressable({
  pressedOpacity = 0.78,
  haptic = false,
  disabled,
  onPress,
  onPressIn,
  onPressOut,
  className,
  style,
  ...props
}: PressableProps) {
  const [pressed, setPressed] = useState(false);

  function handlePress(event: GestureResponderEvent) {
    if (haptic && Platform.OS !== "web") {
      if (haptic === "selection") {
        selectionAsync().catch(() => {});
      } else {
        impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
      }
    }
    onPress?.(event);
  }

  function handlePressIn(event: GestureResponderEvent) {
    setPressed(true);
    onPressIn?.(event);
  }

  function handlePressOut(event: GestureResponderEvent) {
    setPressed(false);
    onPressOut?.(event);
  }

  const resolvedStyle =
    typeof style === "function" ? style({ pressed, hovered: false }) : style;

  return (
    <RNPressable
      disabled={disabled}
      onPress={onPress ? handlePress : undefined}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      className={className}
      style={[
        {
          opacity: disabled ? 0.45 : pressed ? pressedOpacity : 1,
        },
        resolvedStyle,
      ]}
      {...props}
    />
  );
}

export default Pressable;
