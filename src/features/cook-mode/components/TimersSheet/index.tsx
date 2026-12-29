import { useState } from "react";

import Button from "~/components/Button";
import IconButton from "~/components/IconButton";
import { Sheet } from "~/components/Sheet";
import type { CookTimer } from "../../timerTypes";
import CustomTimerForm from "./CustomTimerForm";
import TimerList from "./TimerList";

export type TimersSheetView = "list" | "custom";

export type TimersSheetProps = {
  open: boolean;
  initialView: TimersSheetView;
  onDismiss: () => void;
  timers: CookTimer[];
  currentRecipeId?: string;
  currentStepIndex: number;
  onToggleTimer: (id: string) => void;
  onAdjustTimer: (id: string, deltaSeconds: number) => void;
  onDismissTimer: (id: string) => void;
  onDeleteTimer: (id: string) => void;
  onJumpToTimer: (timer: CookTimer) => void;
  onStartCustomTimer: (input: {
    durationSeconds: number;
    label: string;
  }) => Promise<boolean>;
};

function TimersSheet({
  open,
  initialView,
  onDismiss,
  timers,
  currentRecipeId,
  currentStepIndex,
  onToggleTimer,
  onAdjustTimer,
  onDismissTimer,
  onDeleteTimer,
  onJumpToTimer,
  onStartCustomTimer,
}: TimersSheetProps) {
  const [view, setView] = useState<TimersSheetView>(initialView);
  const [sessionId, setSessionId] = useState(0);
  const [prevOpen, setPrevOpen] = useState(false);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setView(timers.length === 0 ? "custom" : initialView);
      setSessionId((prev) => prev + 1);
    }
  }

  const isCustom = view === "custom" || timers.length === 0;
  const canGoBackToList = isCustom && timers.length > 0;

  return (
    <Sheet
      name="cook-timers"
      open={open}
      onDismiss={onDismiss}
      title={isCustom ? "New timer" : "Timers"}
      leftAction={
        canGoBackToList ? (
          <IconButton
            icon="ArrowLeft"
            size="md"
            accessibilityLabel="Back to timers"
            onPress={() => setView("list")}
          />
        ) : undefined
      }
      footer={
        !isCustom ? (
          <Button onPress={() => setView("custom")} fullWidth size="md">
            New timer
          </Button>
        ) : undefined
      }
    >
      {isCustom ? (
        <CustomTimerForm
          key={sessionId}
          onStart={onStartCustomTimer}
          onStarted={onDismiss}
        />
      ) : (
        <TimerList
          key={sessionId}
          timers={timers}
          currentRecipeId={currentRecipeId}
          currentStepIndex={currentStepIndex}
          onToggleTimer={onToggleTimer}
          onAdjustTimer={onAdjustTimer}
          onDismissTimer={onDismissTimer}
          onDeleteTimer={onDeleteTimer}
          onJumpToTimer={(timer) => {
            onJumpToTimer(timer);
            onDismiss();
          }}
        />
      )}
    </Sheet>
  );
}

export default TimersSheet;
