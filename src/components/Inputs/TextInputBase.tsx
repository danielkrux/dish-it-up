import { BottomSheetTextInput } from "@gorhom/bottom-sheet";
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
  bottomSheet?: boolean;
  value?: string | null;
  label?: string;
  error?: string;
};

const InputBase = forwardRef<RNTextInput, InputBaseProps>(
  (
    {
      bottomSheet,
      containerClassName,
      inputContainerClassName,
      value,
      onFocus,
      onBlur,
      label,
      error,
      ...props
    },
    ref,
  ) => {
    const appTheme = useAppTheme();
    const innerRef = useRef(null);
    // biome-ignore lint/style/noNonNullAssertion: imperative handle exposes inner TextInput ref
    useImperativeHandle(ref, () => innerRef.current!);

    const InputComponent = bottomSheet ? BottomSheetTextInput : RNTextInput;

    return (
      <View className={cn("self-stretch", containerClassName)}>
        {label ? <Label>{label}</Label> : null}
        <View
          style={{ borderCurve: "continuous" }}
          className={cn(
            "bg-surface border border-border rounded-[15px]",
            error && "border-danger",
            inputContainerClassName,
          )}
        >
          <InputComponent
            ref={innerRef}
            value={value ?? undefined}
            onFocus={onFocus}
            onBlur={onBlur}
            {...props}
            className={cn(
              "font-body text-base px-3.5 py-3 text-foreground min-h-[48px]",
              props.className,
            )}
            placeholderTextColor={appTheme.colors.muted}
            cursorColor={appTheme.colors.primary}
            selectionColor={appTheme.colors.primary}
          />
        </View>
        {error ? (
          <Text variant="footnote" tone="danger" className="mt-1.5 ml-0.5">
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
