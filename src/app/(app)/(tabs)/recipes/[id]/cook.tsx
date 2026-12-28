import { impactAsync, ImpactFeedbackStyle } from "expo-haptics";
import { useKeepAwake } from "expo-keep-awake";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Platform, ScrollView, View } from "react-native";
import Toast from "react-native-toast-message";

import Button from "~/components/Button";
import IconButton from "~/components/IconButton";
import Text from "~/components/Text";
import CookHeader from "~/features/cook-mode/components/CookHeader";
import IngredientsList from "~/features/cook-mode/components/IngredientsList";
import Instruction from "~/features/cook-mode/components/Instruction";
import RangeTimerSheet from "~/features/cook-mode/components/RangeTimerSheet";
import TimerDoneBanner from "~/features/cook-mode/components/TimerDoneBanner";
import TimersSheet, {
  type TimersSheetView,
} from "~/features/cook-mode/components/TimersSheet";
import TimerStrip from "~/features/cook-mode/components/TimerStrip";
import useCookModeMatches from "~/features/cook-mode/hooks/useCookModeMatches";
import useCookStepTimers from "~/features/cook-mode/hooks/useCookStepTimers";
import { useCookTimers } from "~/features/cook-mode/hooks/useCookTimers";
import type {
  CookTimer,
  ParsedStepTimer,
  RangeTimerDraft,
} from "~/features/cook-mode/timerTypes";
import LogRecipe from "~/features/recipe/components/LogRecipe";
import useFetchRecipe from "~/features/recipe/hooks/useFetchRecipe";
import { isTablet } from "~/theme";

function Cook() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = params.id;
  const { data } = useFetchRecipe(id);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [completedIds, setCompletedIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [showAllIngredients, setShowAllIngredients] = useState(false);
  const [logSheetOpen, setLogSheetOpen] = useState(false);

  const [timersSheetOpen, setTimersSheetOpen] = useState(false);
  const [timersSheetView, setTimersSheetView] =
    useState<TimersSheetView>("list");
  const [rangeDraft, setRangeDraft] = useState<RangeTimerDraft | null>(null);

  const stepMatches = useCookModeMatches(data);
  const stepTimersByStep = useCookStepTimers(data);
  const cookTimers = useCookTimers();

  useKeepAwake();

  const instructions = data?.instructions ?? [];
  const totalSteps = instructions.length;
  const isLastStep = totalSteps > 0 && currentIndex >= totalSteps - 1;
  const currentInstruction = instructions[currentIndex] ?? "";
  const currentStepTimers = stepTimersByStep[currentIndex] ?? [];

  const toggleIngredient = useCallback((ingredientId: string) => {
    setCompletedIds((prev) => {
      const next = new Set(prev);
      if (next.has(ingredientId)) {
        next.delete(ingredientId);
      } else {
        next.add(ingredientId);
      }
      return next;
    });
  }, []);

  const goToStep = useCallback((nextIndex: number) => {
    if (Platform.OS !== "web") {
      impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
    }
    setCurrentIndex(nextIndex);
  }, []);

  function handlePrevious() {
    if (currentIndex > 0) {
      goToStep(currentIndex - 1);
    }
  }

  function handleNext() {
    if (isLastStep || totalSteps === 0) {
      setLogSheetOpen(true);
      return;
    }
    goToStep(currentIndex + 1);
  }

  function handleLogSave() {
    router.back();
    Toast.show({
      type: "success",
      text1: "Recipe logged!",
    });
  }

  function handleOpenTimersSheet() {
    setTimersSheetView(cookTimers.timers.length > 0 ? "list" : "custom");
    setTimersSheetOpen(true);
  }

  const handlePressStepTimer = useCallback(
    (timerDef: ParsedStepTimer) => {
      const existing = cookTimers.timersByDefId[timerDef.id];
      if (existing) {
        setTimersSheetView("list");
        setTimersSheetOpen(true);
        return;
      }

      if (timerDef.choices.length > 0) {
        setRangeDraft({
          timer: timerDef,
          selectedMinutes: timerDef.choices[0],
        });
        return;
      }

      if (!data) return;
      void cookTimers.startTimer({
        defId: timerDef.id,
        recipeId: data.id,
        recipeName: data.name,
        stepIndex: timerDef.stepIndex,
        label: timerDef.label,
        durationSeconds: timerDef.minSeconds,
      });
    },
    [cookTimers, data],
  );

  function handleConfirmRangeTimer() {
    if (!rangeDraft || !data) return;
    const { timer, selectedMinutes } = rangeDraft;
    setRangeDraft(null);
    void cookTimers.startTimer({
      defId: timer.id,
      recipeId: data.id,
      recipeName: data.name,
      stepIndex: timer.stepIndex,
      label: timer.label,
      durationSeconds: selectedMinutes * 60,
    });
  }

  function handleJumpToTimer(timer: CookTimer) {
    if (
      timer.recipeId === data?.id &&
      timer.stepIndex !== null &&
      timer.stepIndex >= 0 &&
      timer.stepIndex < totalSteps
    ) {
      goToStep(timer.stepIndex);
    }
  }

  const showDoneBanner =
    cookTimers.isSupported && cookTimers.doneTimers.length > 0;
  const showTimerStrip =
    cookTimers.isSupported &&
    !showDoneBanner &&
    cookTimers.leadTimer !== null &&
    cookTimers.leadTimer.status !== "done";

  return (
    <View className="flex-1 bg-background pt-safe">
      <CookHeader
        recipeName={data?.name}
        currentIndex={currentIndex}
        totalSteps={totalSteps}
        timersEnabled={cookTimers.isSupported}
        timerCount={cookTimers.timers.length}
        onExit={() => router.back()}
        onJumpToStep={goToStep}
        onOpenTimers={handleOpenTimersSheet}
        onFinishCooking={() => setLogSheetOpen(true)}
      />

      {isTablet ? (
        <View className="flex-1 flex-row gap-8 px-6">
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ paddingTop: 16, paddingBottom: 32 }}
            showsVerticalScrollIndicator={false}
          >
            {currentInstruction ? (
              <Instruction
                instruction={currentInstruction}
                ingredients={data?.ingredients}
                match={stepMatches[currentIndex]}
                timers={currentStepTimers}
                timersByDefId={cookTimers.timersByDefId}
                timersEnabled={cookTimers.isSupported}
                onPressTimer={handlePressStepTimer}
              />
            ) : (
              <Text variant="body" tone="secondary">
                No cooking instructions for this recipe yet.
              </Text>
            )}
          </ScrollView>
          <ScrollView
            className="flex-[0.65]"
            contentContainerStyle={{ paddingTop: 16, paddingBottom: 32 }}
            showsVerticalScrollIndicator={false}
          >
            <IngredientsList
              currentInstruction={currentInstruction}
              ingredients={data?.ingredients}
              matchedIngredientIds={stepMatches[currentIndex]?.ingredientIds}
              completedIds={completedIds}
              onToggleIngredient={toggleIngredient}
              expanded
              showToggle={false}
              onToggleExpanded={() => {}}
            />
          </ScrollView>
        </View>
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 12,
            paddingBottom: 120,
          }}
          showsVerticalScrollIndicator={false}
        >
          {currentInstruction ? (
            <Instruction
              instruction={currentInstruction}
              ingredients={data?.ingredients}
              match={stepMatches[currentIndex]}
              timers={currentStepTimers}
              timersByDefId={cookTimers.timersByDefId}
              timersEnabled={cookTimers.isSupported}
              onPressTimer={handlePressStepTimer}
            />
          ) : (
            <Text variant="body" tone="secondary" className="mb-6">
              No cooking instructions for this recipe yet.
            </Text>
          )}
          <IngredientsList
            currentInstruction={currentInstruction}
            ingredients={data?.ingredients}
            matchedIngredientIds={stepMatches[currentIndex]?.ingredientIds}
            completedIds={completedIds}
            onToggleIngredient={toggleIngredient}
            expanded={showAllIngredients}
            onToggleExpanded={() => setShowAllIngredients((prev) => !prev)}
          />
        </ScrollView>
      )}

      {showDoneBanner ? (
        <TimerDoneBanner
          doneTimers={cookTimers.doneTimers}
          onJumpToTimer={handleJumpToTimer}
          onSnooze={(timer) => {
            void cookTimers.snoozeTimer(timer.id, 120);
          }}
          onDismiss={(timer) => {
            void cookTimers.dismissTimer(timer.id);
          }}
        />
      ) : showTimerStrip && cookTimers.leadTimer ? (
        <TimerStrip
          leadTimer={cookTimers.leadTimer}
          totalCount={cookTimers.timers.length}
          onPress={handleOpenTimersSheet}
        />
      ) : null}

      <View className="mx-4 flex-row gap-4 pt-2 pb-safe">
        {currentIndex > 0 ? (
          <IconButton
            icon="ArrowLeft"
            size="lg"
            accessibilityLabel="Previous step"
            className="border border-border"
            onPress={handlePrevious}
          />
        ) : null}
        <Button
          label={
            isLastStep || totalSteps === 0 ? "Finish cooking" : "Next step"
          }
          icon={isLastStep || totalSteps === 0 ? "Check" : "ArrowRight"}
          iconPosition={isLastStep || totalSteps === 0 ? "left" : "right"}
          variant="primary"
          fullWidth={false}
          className="flex-1"
          onPress={handleNext}
        />
      </View>

      {cookTimers.isSupported ? (
        <>
          <TimersSheet
            open={timersSheetOpen}
            initialView={timersSheetView}
            onDismiss={() => setTimersSheetOpen(false)}
            timers={cookTimers.timers}
            currentRecipeId={data?.id}
            currentStepIndex={currentIndex}
            onToggleTimer={(timerId) => {
              void cookTimers.toggleTimer(timerId);
            }}
            onAdjustTimer={(timerId, delta) => {
              void cookTimers.adjustTimer(timerId, delta);
            }}
            onDismissTimer={(timerId) => {
              void cookTimers.dismissTimer(timerId);
            }}
            onDeleteTimer={(timerId) => {
              void cookTimers.deleteTimer(timerId);
            }}
            onJumpToTimer={handleJumpToTimer}
            onStartCustomTimer={async ({ durationSeconds, label }) => {
              if (!data) return false;
              return cookTimers.startTimer({
                defId: null,
                recipeId: data.id,
                recipeName: data.name,
                stepIndex: null,
                label,
                durationSeconds,
              });
            }}
          />

          <RangeTimerSheet
            open={rangeDraft !== null}
            draft={rangeDraft}
            onSelectMinutes={(selectedMinutes) =>
              setRangeDraft((prev) =>
                prev ? { ...prev, selectedMinutes } : null,
              )
            }
            onConfirm={handleConfirmRangeTimer}
            onDismiss={() => setRangeDraft(null)}
          />
        </>
      ) : null}

      <LogRecipe
        open={logSheetOpen}
        onDismiss={() => setLogSheetOpen(false)}
        recipeId={data?.id}
        onSave={handleLogSave}
      />
    </View>
  );
}

export default Cook;
