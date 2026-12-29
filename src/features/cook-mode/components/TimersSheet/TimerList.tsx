import { View } from "react-native";

import Text from "~/components/Text";
import type { CookTimer } from "../../timerTypes";
import { isTimerStepReachable } from "../../timerUtils";
import TimerRow from "./TimerRow";

export type TimerListProps = {
  timers: CookTimer[];
  currentRecipeId?: string;
  currentStepIndex: number;
  totalSteps: number;
  onToggleTimer: (id: string) => void;
  onAdjustTimer: (id: string, deltaSeconds: number) => void;
  onRestartTimer: (id: string) => void;
  onDismissTimer: (id: string) => void;
  onDeleteTimer: (id: string) => void;
  onJumpToTimer: (timer: CookTimer) => void;
};

function TimerList({
  timers,
  currentRecipeId,
  currentStepIndex,
  totalSteps,
  onToggleTimer,
  onAdjustTimer,
  onRestartTimer,
  onDismissTimer,
  onDeleteTimer,
  onJumpToTimer,
}: TimerListProps) {
  if (timers.length === 0) {
    return (
      <View className="items-center py-6">
        <Text variant="body" tone="secondary">
          No active timers
        </Text>
      </View>
    );
  }

  const showRecipeName =
    new Set(timers.map((t) => t.recipeId)).size > 1 ||
    (currentRecipeId !== undefined &&
      timers.some((t) => t.recipeId !== currentRecipeId));

  return (
    <View className="gap-3">
      {timers.map((timer) => {
        const canJump = isTimerStepReachable(
          timer,
          currentRecipeId,
          currentStepIndex,
          totalSteps,
        );

        return (
          <TimerRow
            key={timer.id}
            timer={timer}
            canJump={canJump}
            showRecipeName={showRecipeName}
            showDivider
            onJump={() => {
              if (canJump) {
                onJumpToTimer(timer);
              }
            }}
            onToggle={() => onToggleTimer(timer.id)}
            onAdjust={(deltaSeconds) => onAdjustTimer(timer.id, deltaSeconds)}
            onRestart={() => onRestartTimer(timer.id)}
            onDismiss={() => onDismissTimer(timer.id)}
            onDelete={() => onDeleteTimer(timer.id)}
          />
        );
      })}
    </View>
  );
}

export default TimerList;
