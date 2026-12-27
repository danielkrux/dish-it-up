import type { ReactNode } from "react";
import { View } from "react-native";

import Icon, { type IconName } from "~/components/Icon";
import { Pressable } from "~/components/Pressable";
import Text from "~/components/Text";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { cn } from "~/utils/tailwind";

export function ListSection({
  title,
  children,
  className,
}: {
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <View className={className}>
      {title ? (
        <Text variant="subheading" className="mb-2.5">
          {title}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

export function ListGroup({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <View className={cn("gap-2", className)}>{children}</View>;
}

export type ListItemProps = {
  icon?: IconName;
  label: string;
  subtitle?: string;
  tone?: "default" | "danger";
  showChevron?: boolean;
  right?: ReactNode;
  onPress?: () => void;
  className?: string;
};

export function ListItem({
  icon,
  label,
  subtitle,
  tone = "default",
  showChevron = false,
  right,
  onPress,
  className,
}: ListItemProps) {
  const appTheme = useAppTheme();
  const isDanger = tone === "danger";
  const iconColor = isDanger
    ? appTheme.colors.danger
    : appTheme.colors.foreground;

  const content = (
    <View
      style={{ borderCurve: "continuous" }}
      className={cn(
        "flex-row items-center gap-3.5 rounded-[15px] bg-surface px-4 py-3.5 min-h-[54px]",
        className,
      )}
    >
      {icon ? <Icon name={icon} size={21} color={iconColor} /> : null}
      <View className="flex-1 gap-0.5">
        <Text
          variant="body"
          weight="bold"
          tone={isDanger ? "danger" : "primary"}
        >
          {label}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="secondary">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
      {showChevron && !right ? (
        <Icon name="ChevronRight" size={18} color={appTheme.colors.muted} />
      ) : null}
    </View>
  );

  if (!onPress) {
    return content;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${label}, ${subtitle}` : label}
      onPress={onPress}
    >
      {content}
    </Pressable>
  );
}
