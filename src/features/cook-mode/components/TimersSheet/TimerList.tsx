import { useState } from "react";
import { View } from "react-native";

import type { CookTimer } from "../../timerTypes";
import TimerRow from "./TimerRow";

export type TimerListProps = {
  timers: CookTimer[];
  currentRecipeId?: string;
  currentStepIndex: number;
  onToggleTimer: (id: string) => void;
  onAdjustTimer: (id: string, deltaSeconds: number) => void;
  onDismissTimer: (id: string) => void;
  onDeleteTimer: (id: string) => void;
  onJumpToTimer: (timer: CookTimer) => void;
};

function TimerList({
  timers,
  currentRecipeId,
  currentStepIndex,
  onToggleTimer,
  onAdjustTimer,
  onDismissTimer,
  onDeleteTimer,
  onJumpToTimer,
}: TimerListProps) {
  const [expandedTimerId, setExpandedTimerId] = useState<string | null>(null);

  return (
    <View className="pb-2">
      {timers.map((timer) => {
        const canJump =
          (currentRecipeId !== undefined &&
            timer.recipeId !== currentRecipeId) ||
          (timer.stepIndex !== null && timer.stepIndex !== currentStepIndex);

        return (
          <TimerRow
            key={timer.id}
            timer={timer}
            canJump={canJump}
            isExpanded={expandedTimerId === timer.id}
            onJump={() => {
              if (canJump) {
                onJumpToTimer(timer);
              }
            }}
            onToggle={() => onToggleTimer(timer.id)}
            onAdjust={(deltaSeconds) => onAdjustTimer(timer.id, deltaSeconds)}
            onDismiss={() => onDismissTimer(timer.id)}
            onDelete={() => {
              setExpandedTimerId(null);
              onDeleteTimer(timer.id);
            }}
            onToggleExpanded={() =>
              setExpandedTimerId((prev) =>
                prev === timer.id ? null : timer.id,
              )
            }
          />
        );
      })}
    </View>
  );
}

export default TimerList;
