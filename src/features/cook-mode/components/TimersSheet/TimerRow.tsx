import { View } from "react-native";

import Icon from "~/components/Icon";
import { Pressable } from "~/components/Pressable";
import Text from "~/components/Text";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { cn } from "~/utils/tailwind";
import { type CookTimer, formatShortClock } from "../../timerTypes";

export type TimerRowProps = {
  timer: CookTimer;
  canJump: boolean;
  isExpanded: boolean;
  onJump: () => void;
  onToggle: () => void;
  onAdjust: (deltaSeconds: number) => void;
  onDismiss: () => void;
  onDelete: () => void;
  onToggleExpanded: () => void;
};

function TimerRow({
  timer,
  canJump,
  isExpanded,
  onJump,
  onToggle,
  onAdjust,
  onDismiss,
  onDelete,
  onToggleExpanded,
}: TimerRowProps) {
  const appTheme = useAppTheme();
  const isDone = timer.status === "done";
  const isPaused = timer.status === "paused";
  const showExpanded = isExpanded && !isDone;

  const subtitleParts = [timer.recipeName];
  if (timer.stepIndex !== null) {
    subtitleParts.push(`Step ${timer.stepIndex + 1}`);
  }
  if (isPaused) subtitleParts.push("Paused");
  if (isDone) subtitleParts.push("Done");

  return (
    <View className="border-b border-border py-4">
      <View className="mb-3 flex-row items-center gap-3">
        <Pressable
          disabled={!canJump}
          accessibilityRole={canJump ? "button" : undefined}
          onPress={onJump}
          pressedOpacity={0.75}
          className="min-h-[44px] flex-1 min-w-0 justify-center"
        >
          <Text
            numberOfLines={2}
            className="font-body-bold text-[17px] leading-5 text-foreground"
          >
            {timer.label}
          </Text>
          <View className="mt-1 flex-row items-center gap-1">
            <Text
              numberOfLines={1}
              className="font-body text-[13px] leading-4 text-muted"
            >
              {subtitleParts.join(" · ")}
            </Text>
            {canJump ? (
              <Icon
                name="ChevronRight"
                size={14}
                color={appTheme.colors.muted}
              />
            ) : null}
          </View>
        </Pressable>

        <Text
          style={{
            fontVariant: ["tabular-nums"],
            color: isDone
              ? appTheme.colors.highlightForeground
              : isPaused
                ? appTheme.colors.muted
                : appTheme.colors.foreground,
          }}
          className="font-body-bold text-[34px] leading-9 tracking-tight"
        >
          {formatShortClock(timer.remainingSeconds)}
        </Text>
      </View>

      <View className="flex-row items-center gap-2.5">
        <Pressable
          haptic="selection"
          accessibilityRole="button"
          accessibilityLabel={
            isDone
              ? `Dismiss ${timer.label}`
              : isPaused
                ? `Resume ${timer.label}`
                : `Pause ${timer.label}`
          }
          onPress={isDone ? onDismiss : onToggle}
          pressedOpacity={0.8}
          style={{ borderCurve: "continuous" }}
          className="min-h-[44px] flex-1 flex-row items-center justify-center gap-1.5 rounded-[14px] bg-primary/15"
        >
          <Icon
            name={isDone ? "Check" : isPaused ? "Play" : "Pause"}
            size={16}
            strokeWidth={2.2}
            color={appTheme.colors.accent}
          />
          <Text className="font-body-bold text-[15px] text-accent">
            {isDone ? "Dismiss" : isPaused ? "Resume" : "Pause"}
          </Text>
        </Pressable>

        <Pressable
          haptic="selection"
          accessibilityRole="button"
          accessibilityLabel={`Add 1 minute to ${timer.label}`}
          onPress={() => onAdjust(60)}
          pressedOpacity={0.8}
          style={{ borderCurve: "continuous" }}
          className="min-h-[44px] flex-1 flex-row items-center justify-center rounded-[14px] bg-primary/15"
        >
          <Text className="font-body-bold text-[15px] text-accent">+1 min</Text>
        </Pressable>

        {!isDone ? (
          <Pressable
            haptic="selection"
            accessibilityRole="button"
            accessibilityLabel={`More options for ${timer.label}`}
            accessibilityState={{ expanded: showExpanded }}
            onPress={onToggleExpanded}
            pressedOpacity={0.75}
            style={{ borderCurve: "continuous" }}
            className={cn(
              "h-[44px] w-[44px] items-center justify-center rounded-[14px]",
              showExpanded ? "bg-surface" : "bg-transparent",
            )}
          >
            <Icon name="Ellipsis" size={20} color={appTheme.colors.muted} />
          </Pressable>
        ) : null}
      </View>

      {showExpanded ? (
        <View className="mt-2 flex-row items-center justify-between">
          <Pressable
            haptic="selection"
            disabled={timer.remainingSeconds <= 60}
            accessibilityRole="button"
            accessibilityLabel={`Subtract 1 minute from ${timer.label}`}
            onPress={() => onAdjust(-60)}
            pressedOpacity={0.75}
            className="min-h-[44px] justify-center px-3"
          >
            <Text
              className={cn(
                "font-body-bold text-[14px] text-accent",
                timer.remainingSeconds <= 60 && "opacity-45",
              )}
            >
              −1 min
            </Text>
          </Pressable>

          <Pressable
            haptic="selection"
            accessibilityRole="button"
            accessibilityLabel={`Delete ${timer.label}`}
            onPress={onDelete}
            pressedOpacity={0.75}
            className="min-h-[44px] justify-center px-3"
          >
            <Text className="font-body-bold text-[14px] text-danger">
              Delete timer
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

export default TimerRow;
