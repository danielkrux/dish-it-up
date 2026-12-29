import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import Icon from "~/components/Icon";
import { Pressable } from "~/components/Pressable";
import Text from "~/components/Text";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { cn } from "~/utils/tailwind";
import { type CookTimer, formatShortClock } from "../../timerTypes";
import {
  getTimerRemainingRatio,
  getTimerRowContext,
} from "../../timerUtils";
import TimerRowMenu from "./TimerRowMenu";

const DIAL_SIZE = 54;
const DIAL_RADIUS = 26;
const DIAL_CIRCUMFERENCE = 2 * Math.PI * DIAL_RADIUS;

export type TimerRowProps = {
  timer: CookTimer;
  canJump: boolean;
  showRecipeName: boolean;
  showDivider?: boolean;
  onJump: () => void;
  onToggle: () => void;
  onAdjust: (deltaSeconds: number) => void;
  onRestart: () => void;
  onDismiss: () => void;
  onDelete: () => void;
};

function TimerDialButton({
  timer,
  onPress,
}: {
  timer: CookTimer;
  onPress: () => void;
}) {
  const appTheme = useAppTheme();
  const isDone = timer.status === "done";
  const isPaused = timer.status === "paused";
  const ratio = getTimerRemainingRatio(timer);
  const strokeDashoffset = DIAL_CIRCUMFERENCE * (1 - ratio);

  const accessibilityLabel = isDone
    ? `Dismiss ${timer.label}`
    : isPaused
      ? `Resume ${timer.label}`
      : `Pause ${timer.label}`;

  return (
    <Pressable
      haptic="selection"
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      pressedOpacity={0.8}
      className={cn(
        "h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full",
        isDone ? "bg-ready" : "bg-primary/15",
      )}
    >
      {!isDone ? (
        <Svg
          width={DIAL_SIZE}
          height={DIAL_SIZE}
          viewBox="0 0 56 56"
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          <Circle
            cx={28}
            cy={28}
            r={DIAL_RADIUS}
            stroke={appTheme.colors.accent}
            strokeOpacity={0.16}
            strokeWidth={3}
            fill="none"
          />
          <Circle
            cx={28}
            cy={28}
            r={DIAL_RADIUS}
            stroke={appTheme.colors.accent}
            strokeWidth={3}
            fill="none"
            strokeDasharray={`${DIAL_CIRCUMFERENCE} ${DIAL_CIRCUMFERENCE}`}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            origin="28, 28"
            rotation={-90}
          />
        </Svg>
      ) : null}

      <Icon
        name={isDone ? "Check" : isPaused ? "Play" : "Pause"}
        size={isDone ? 23 : 22}
        strokeWidth={2.4}
        color={isDone ? appTheme.colors.onReady : appTheme.colors.accent}
      />
    </Pressable>
  );
}

function TimerRow({
  timer,
  canJump,
  showRecipeName,
  showDivider = true,
  onJump,
  onToggle,
  onAdjust,
  onRestart,
  onDismiss,
  onDelete,
}: TimerRowProps) {
  const appTheme = useAppTheme();
  const isDone = timer.status === "done";
  const isPaused = timer.status === "paused";
  const context = getTimerRowContext(timer, { showRecipeName });

  return (
    <View className={cn("py-3.5", showDivider && "border-b border-border")}>
      <View className="mb-2 flex-row items-start justify-between gap-2">
        <Pressable
          disabled={!canJump}
          accessibilityRole={canJump ? "button" : undefined}
          accessibilityLabel={
            canJump && timer.stepIndex !== null
              ? `Jump to ${timer.label}, Step ${timer.stepIndex + 1}`
              : undefined
          }
          onPress={onJump}
          className="flex-1 min-w-0 justify-center"
          style={{ opacity: 1 }}
        >
          <Text variant="headline" numberOfLines={2}>
            {timer.label}
          </Text>
          {context ? (
            <View className="mt-0.5 flex-row items-center gap-1">
              <Text
                variant="caption"
                tone={isDone ? "highlight" : "secondary"}
                numberOfLines={1}
              >
                {context}
              </Text>
              {canJump ? (
                <Icon
                  name="ChevronRight"
                  size={14}
                  color={
                    isDone
                      ? appTheme.colors.highlightForeground
                      : appTheme.colors.muted
                  }
                />
              ) : null}
            </View>
          ) : null}
        </Pressable>

        {!isDone ? (
          <TimerRowMenu
            timerLabel={timer.label}
            canSubtractMinute={timer.remainingSeconds > 60}
            onSubtractMinute={() => onAdjust(-60)}
            onRestart={onRestart}
            onDelete={onDelete}
          />
        ) : null}
      </View>

      <View className="flex-row items-center gap-2.5">
        <View className="flex-1 min-w-0">
          <Text
            variant="display"
            weight="bold"
            tone={isDone ? "highlight" : isPaused ? "muted" : "primary"}
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {formatShortClock(timer.remainingSeconds)}
          </Text>
        </View>

        <Pressable
          haptic="selection"
          accessibilityRole="button"
          accessibilityLabel={`Add 1 minute to ${timer.label}`}
          onPress={() => onAdjust(60)}
          pressedOpacity={0.8}
          className="min-h-[44px] shrink-0 items-center justify-center rounded-full bg-primary/15 px-3.5"
        >
          <Text variant="body" weight="bold" tone="accent">
            +1 min
          </Text>
        </Pressable>

        <TimerDialButton
          timer={timer}
          onPress={isDone ? onDismiss : onToggle}
        />
      </View>
    </View>
  );
}

export default TimerRow;
