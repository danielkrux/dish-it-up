import { memo, useMemo } from "react";
import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import Icon from "~/components/Icon";
import { Pressable } from "~/components/Pressable";
import Text from "~/components/Text";
import type { Ingredient } from "~/features/recipe/recipe.types";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { buildInstructionSegments } from "../timerMatcher";
import type { CookTimer, ParsedStepTimer } from "../timerTypes";
import {
  type StepIngredientMatch,
  matchStepIngredientsDeterministic,
} from "../utils";

export type InstructionProps = {
  instruction: string;
  ingredients?: Ingredient[];
  match?: StepIngredientMatch;
  timers?: ParsedStepTimer[];
  timersByDefId?: Record<string, CookTimer>;
  timersEnabled?: boolean;
  onPressTimer?: (timer: ParsedStepTimer) => void;
};

function TimerProgressRing({
  remainingSeconds,
  totalSeconds,
  color,
}: {
  remainingSeconds: number;
  totalSeconds: number;
  color: string;
}) {
  const ratio =
    totalSeconds > 0
      ? Math.max(0, Math.min(1, remainingSeconds / totalSeconds))
      : 0;
  const radius = 7;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - ratio);

  return (
    <Svg width={17} height={17} viewBox="0 0 18 18">
      <Circle
        cx={9}
        cy={9}
        r={radius}
        stroke={color}
        strokeOpacity={0.28}
        strokeWidth={2.5}
        fill="none"
      />
      <Circle
        cx={9}
        cy={9}
        r={radius}
        stroke={color}
        strokeWidth={2.5}
        fill="none"
        strokeDasharray={`${circumference} ${circumference}`}
        strokeDashoffset={strokeDashoffset}
        strokeLinecap="round"
        origin="9, 9"
        rotation={-90}
      />
    </Svg>
  );
}

function InlineTimerChip({
  label,
  timer,
  activeTimer,
  onPress,
}: {
  label: string;
  timer: ParsedStepTimer;
  activeTimer?: CookTimer;
  onPress?: (timer: ParsedStepTimer) => void;
}) {
  const appTheme = useAppTheme();
  const status = activeTimer?.status;

  const isRunning = status === "running";
  const isPaused = status === "paused";
  const isDone = status === "done";

  const backgroundColor = isDone
    ? appTheme.colors.ready
    : isRunning
      ? appTheme.colors.primary
      : isPaused
        ? appTheme.colors.surface
        : `${appTheme.colors.primary}22`;

  const borderColor = isDone
    ? appTheme.colors.ready
    : isRunning
      ? appTheme.colors.primary
      : isPaused
        ? appTheme.colors.border
        : `${appTheme.colors.primary}5E`;

  const foregroundColor = isDone
    ? appTheme.colors.onReady
    : isRunning
      ? appTheme.colors.onPrimary
      : isPaused
        ? appTheme.colors.muted
        : appTheme.colors.accent;

  const accessibilityLabel = activeTimer
    ? `Manage timer ${timer.label}, ${label}, ${status}`
    : `Start timer for ${label}`;

  return (
    <Pressable
      haptic="selection"
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={() => onPress?.(timer)}
      pressedOpacity={0.82}
      hitSlop={4}
      style={{
        borderCurve: "continuous",
        backgroundColor,
        borderColor,
        borderWidth: 1.5,
        borderRadius: 12,
        paddingHorizontal: 8,
        paddingVertical: 1,
        marginHorizontal: 2,
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        transform: [{ translateY: 3 }],
      }}
    >
      {isRunning && activeTimer ? (
        <TimerProgressRing
          remainingSeconds={activeTimer.remainingSeconds}
          totalSeconds={activeTimer.totalSeconds}
          color={foregroundColor}
        />
      ) : (
        <Icon
          name={isDone ? "Check" : isPaused ? "Pause" : "Timer"}
          size={15}
          strokeWidth={2.2}
          color={foregroundColor}
        />
      )}
      <Text
        style={{
          color: foregroundColor,
          fontSize: 21,
          lineHeight: 28,
        }}
        className="font-body-bold"
      >
        {label}
      </Text>
    </Pressable>
  );
}

function Instruction({
  instruction,
  ingredients,
  match,
  timers = [],
  timersByDefId,
  timersEnabled = false,
  onPressTimer,
}: InstructionProps) {
  const segments = useMemo(() => {
    const resolvedMatch =
      match ?? matchStepIngredientsDeterministic(instruction, ingredients);
    return buildInstructionSegments(
      instruction,
      resolvedMatch.phrases,
      timersEnabled ? timers : [],
    );
  }, [ingredients, instruction, match, timers, timersEnabled]);

  return (
    <View className="mb-7">
      <Text
        accessibilityLiveRegion="polite"
        className="font-body text-[25px] leading-[38px] text-foreground"
      >
        {segments.map((segment, segIndex) => {
          if (segment.type === "ingredient") {
            return (
              <Text
                key={`seg-${segIndex}`}
                className="bg-highlight text-foreground font-body-bold text-[25px] leading-[38px]"
              >
                {segment.text}
              </Text>
            );
          }

          if (segment.type === "timer") {
            return (
              <InlineTimerChip
                key={`seg-${segIndex}-${segment.timer.id}`}
                label={segment.text}
                timer={segment.timer}
                activeTimer={timersByDefId?.[segment.timer.id]}
                onPress={onPressTimer}
              />
            );
          }

          return segment.text;
        })}
      </Text>
    </View>
  );
}

export default memo(Instruction);
