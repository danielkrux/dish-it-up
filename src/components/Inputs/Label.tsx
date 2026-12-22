import React from "react";

import { cn } from "~/utils/tailwind";
import Text from "../Text";

export type LabelProps = { children?: string; className?: string };

function Label({ children, className, ...props }: LabelProps) {
  if (!children) return null;

  return (
    <Text
      variant="caption"
      weight="bold"
      tone="primary"
      {...props}
      className={cn("text-[15px] leading-[20px] mb-1.5 ml-0.5", className)}
    >
      {children}
    </Text>
  );
}

export default Label;
