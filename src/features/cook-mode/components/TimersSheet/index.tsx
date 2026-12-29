import { useState } from "react";

import Button from "~/components/Button";
import IconButton from "~/components/IconButton";
import { Sheet } from "~/components/Sheet";
import type { CookTimer, TimerDraftSource } from "../../timerTypes";
import CustomTimerForm from "./CustomTimerForm";
import TimerList from "./TimerList";

export type TimersSheetView = "list" | "custom";

export type TimersSheetProps = {
  open: boolean;
  initialView: TimersSheetView;
  draftSource: TimerDraftSource | null;
  onDismiss: () => void;
  timers: CookTimer[];
  currentRecipeId?: string;
  currentStepIndex: number;
  totalSteps: number;
  availableRecipes?: { id: string; name: string }[];
  onToggleTimer: (id: string) => void;
  onAdjustTimer: (id: string, deltaSeconds: number) => void;
  onRestartTimer: (id: string) => void;
  onDismissTimer: (id: string) => void;
  onDeleteTimer: (id: string) => void;
  onJumpToTimer: (timer: CookTimer) => void;
  onStartTimer: (input: {
    durationSeconds: number;
    label: string;
    draftSource: TimerDraftSource | null;
    recipeId?: string;
  }) => Promise<boolean>;
};

function TimersSheet({
  open,
  initialView,
  draftSource,
  onDismiss,
  timers,
  currentRecipeId,
  currentStepIndex,
  totalSteps,
  availableRecipes,
  onToggleTimer,
  onAdjustTimer,
  onRestartTimer,
  onDismissTimer,
  onDeleteTimer,
  onJumpToTimer,
  onStartTimer,
}: TimersSheetProps) {
  const [view, setView] = useState<TimersSheetView>(initialView);
  const [activeDraftSource, setActiveDraftSource] =
    useState<TimerDraftSource | null>(draftSource);
  const [formKey, setFormKey] = useState(0);
  const [prevOpen, setPrevOpen] = useState(false);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      if (draftSource !== null) {
        setView("custom");
        setActiveDraftSource(draftSource);
      } else {
        setView(timers.length === 0 ? "custom" : initialView);
        setActiveDraftSource(null);
      }
      setFormKey((prev) => prev + 1);
    }
  }

  function handleOpenNewTimer() {
    setActiveDraftSource(null);
    setView("custom");
    setFormKey((prev) => prev + 1);
  }

  function handleDismissTimer(id: string) {
    onDismissTimer(id);
    if (timers.length <= 1) {
      onDismiss();
    }
  }

  const isCustom = view === "custom";
  const canGoBackToList =
    isCustom && timers.length > 0 && activeDraftSource === null;

  return (
    <Sheet
      name="cook-timers"
      open={open}
      onDismiss={onDismiss}
      scrollable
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
          <Button
            label="New timer"
            icon="Plus"
            variant="ghost"
            fullWidth
            size="md"
            onPress={handleOpenNewTimer}
          />
        ) : undefined
      }
    >
      {isCustom ? (
        <CustomTimerForm
          key={formKey}
          draftSource={activeDraftSource}
          availableRecipes={availableRecipes}
          defaultRecipeId={currentRecipeId}
          onStart={onStartTimer}
          onStarted={onDismiss}
        />
      ) : (
        <TimerList
          timers={timers}
          currentRecipeId={currentRecipeId}
          currentStepIndex={currentStepIndex}
          totalSteps={totalSteps}
          onToggleTimer={onToggleTimer}
          onAdjustTimer={onAdjustTimer}
          onRestartTimer={onRestartTimer}
          onDismissTimer={handleDismissTimer}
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
