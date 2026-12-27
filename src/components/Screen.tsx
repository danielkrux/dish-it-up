import type React from "react";
import { View, type ViewProps } from "react-native";
import { type Edge, SafeAreaView } from "react-native-safe-area-context";

import { cn } from "~/utils/tailwind";

export type ScreenProps = ViewProps & {
  padded?: boolean;
  edges?: readonly Edge[];
  children: React.ReactNode;
};

export function Screen({
  padded = false,
  edges,
  className,
  children,
  ...props
}: ScreenProps) {
  const classes = cn("flex-1 bg-background", padded && "px-5", className);

  if (edges && edges.length > 0) {
    return (
      <SafeAreaView edges={edges} className={classes} {...props}>
        {children}
      </SafeAreaView>
    );
  }

  return (
    <View className={classes} {...props}>
      {children}
    </View>
  );
}

export default Screen;
