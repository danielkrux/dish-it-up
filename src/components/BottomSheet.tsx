import GHBottomSheet, {
  type BottomSheetBackgroundProps,
  type BottomSheetProps,
} from "@gorhom/bottom-sheet";
import clsx from "clsx";
import React, { useCallback } from "react";
import { View } from "react-native";

export type Props = Omit<
  BottomSheetProps,
  "backgroundStyle" | "handleStyle" | "handleIndicatorStyle"
> & {
  backgroundClassName?: string;
  handleClassName?: string;
  handleIndicatorClassName?: string;
};

function BottomSheet({
  backgroundClassName,
  handleClassName,
  handleIndicatorClassName,
  ...props
}: Props) {
  const renderBackground = useCallback(
    ({ style }: BottomSheetBackgroundProps) => (
      <View style={style} className={backgroundClassName} />
    ),
    [backgroundClassName]
  );

  const renderHandle = useCallback(
    () => (
      <Handle
        className={handleClassName}
        handleClassName={handleIndicatorClassName}
      />
    ),
    [handleClassName, handleIndicatorClassName]
  );

  return (
    <GHBottomSheet
      backgroundComponent={renderBackground}
      handleComponent={renderHandle}
      {...props}
    />
  );
}

export default BottomSheet;

function Handle({
  className,
  handleClassName,
}: {
  className?: string;
  handleClassName?: string;
}) {
  return (
    <View className={clsx("justify-center items-center pt-3 pb-1", className)}>
      <View
        className={clsx(
          "w-11 py-1 rounded-full bg-gray-100 dark:bg-gray-900",
          handleClassName
        )}
      />
    </View>
  );
}
