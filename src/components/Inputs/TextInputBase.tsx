import { forwardRef, useImperativeHandle, useRef } from "react";
import {
  Animated,
  TextInput as RNTextInput,
  type TextInputProps as RNTextInputProps,
  View,
} from "react-native";

import { useAppTheme } from "~/hooks/useThemeConfig";
import createClassComponent from "~/utils/createClassComponent";
import { cn } from "~/utils/tailwind";
import Text from "../Text";
import Label from "./Label";

export type InputBaseProps = Omit<RNTextInputProps, "value"> & {
  containerClassName?: string;
  inputContainerClassName?: string;
  value?: string | null;
  label?: string;
  error?: string;
  labelRight?: React.ReactNode;
};

const InputBase = forwardRef<RNTextInput, InputBaseProps>(
  (
    {
      containerClassName,
      inputContainerClassName,
      value,
      onFocus,
      onBlur,
      label,
      error,
      labelRight,
      ...props
    },
    ref,
  ) => {
    const appTheme = useAppTheme();
    const innerRef = useRef(null);

    useImperativeHandle(ref, () => innerRef.current!);

    const isMultiline = Boolean(props.multiline);

    return (
      <View className={cn("self-stretch", containerClassName)}>
        {label || labelRight ? (
          <View className="flex-row justify-between items-center mb-1.5">
            {label ? <Label>{label}</Label> : null}
            {labelRight}
          </View>
        ) : null}
        <View
          style={{ borderCurve: "continuous" }}
          className={cn(
            "bg-surface border border-border rounded-[15px]",
            error && "border-danger",
            inputContainerClassName,
          )}
        >
          <RNTextInput
            ref={innerRef}
            value={value ?? undefined}
            onFocus={onFocus}
            onBlur={onBlur}
            {...props}
            className={cn(
              "font-body px-3.5 text-foreground min-h-[48px]",
              isMultiline ? "text-base py-3" : "py-0",
              props.className,
            )}
            style={[
              !isMultiline && { fontSize: 16, includeFontPadding: false },
              props.style,
            ]}
            placeholderTextColor={appTheme.colors.muted}
            cursorColor={appTheme.colors.primary}
            selectionColor={appTheme.colors.primary}
          />
        </View>
        {error ? (
          <Text variant="caption" tone="danger" className="mt-1.5 ml-0.5">
            {error}
          </Text>
        ) : null}
      </View>
    );
  },
);

InputBase.displayName = "InputBase";

export default InputBase;

export const AnimatedTextInput = Animated.createAnimatedComponent(
  createClassComponent(InputBase),
);
