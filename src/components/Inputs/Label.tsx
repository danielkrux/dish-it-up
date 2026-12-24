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
      className={cn("text-sm ml-0.5", className)}
    >
      {children}
    </Text>
  );
}

export default Label;
