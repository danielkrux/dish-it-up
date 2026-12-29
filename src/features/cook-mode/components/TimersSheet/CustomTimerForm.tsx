import { Host, Picker } from "@expo/ui";
import { useState } from "react";
import { View } from "react-native";

import Button from "~/components/Button";
import Chip from "~/components/Chip";
import InputBase from "~/components/Inputs/TextInputBase";
import Text from "~/components/Text";
import { useAppTheme } from "~/hooks/useThemeConfig";
import type { TimerDraftSource } from "../../timerTypes";
import {
  DEFAULT_MANUAL_TIMER_SECONDS,
  MIN_TIMER_SECONDS,
  formatDefaultTimerLabel,
  formatSuggestionChipLabel,
} from "../../timerUtils";
import DurationWheelPicker from "./DurationWheelPicker";

export type CustomTimerFormProps = {
  draftSource: TimerDraftSource | null;
  availableRecipes?: { id: string; name: string }[];
  defaultRecipeId?: string;
  onStart: (input: {
    durationSeconds: number;
    label: string;
    draftSource: TimerDraftSource | null;
    recipeId?: string;
  }) => Promise<boolean>;
  onStarted: () => void;
};

function CustomTimerForm({
  draftSource,
  availableRecipes,
  defaultRecipeId,
  onStart,
  onStarted,
}: CustomTimerFormProps) {
  const appTheme = useAppTheme();
  const [durationSeconds, setDurationSeconds] = useState(
    () => draftSource?.initialSeconds ?? DEFAULT_MANUAL_TIMER_SECONDS,
  );
  const [label, setLabel] = useState(() => draftSource?.label ?? "");
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | undefined>(
    () => draftSource?.recipeId ?? defaultRecipeId ?? availableRecipes?.[0]?.id,
  );
  const [isStarting, setIsStarting] = useState(false);

  const suggestions = draftSource?.suggestionMinutes ?? [];
  const showSuggestions = suggestions.length > 1;
  const showRecipeChooser =
    !draftSource &&
    availableRecipes !== undefined &&
    availableRecipes.length > 1;
  const isBelowMinimum = durationSeconds < MIN_TIMER_SECONDS;
  const isStartDisabled = isBelowMinimum || isStarting;

  async function handleStart() {
    if (isStartDisabled) return;
    setIsStarting(true);
    try {
      const resolvedLabel =
        label.trim() || formatDefaultTimerLabel(durationSeconds);
      const ok = await onStart({
        durationSeconds,
        label: resolvedLabel,
        draftSource,
        recipeId: selectedRecipeId,
      });
      if (ok) {
        onStarted();
      }
    } finally {
      setIsStarting(false);
    }
  }

  return (
    <View className="pb-4">
      {showSuggestions ? (
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Suggested durations"
          className="mb-2 flex-row gap-2.5"
        >
          {suggestions.map((minutes) => {
            const targetSeconds = minutes * 60;
            const selected = durationSeconds === targetSeconds;
            return (
              <Chip
                key={minutes}
                label={formatSuggestionChipLabel(minutes)}
                value={String(minutes)}
                isSelected={selected}
                onPress={() => setDurationSeconds(targetSeconds)}
                className="flex-1"
              />
            );
          })}
        </View>
      ) : null}

      <DurationWheelPicker
        durationSeconds={durationSeconds}
        onChangeDuration={setDurationSeconds}
        enabled={!isStarting}
      />

      {isBelowMinimum ? (
        <Text
          variant="caption"
          tone="secondary"
          className="mb-3 text-center"
        >
          Minimum timer is {MIN_TIMER_SECONDS} seconds
        </Text>
      ) : null}

      <InputBase
        label="Label"
        value={label}
        onChangeText={setLabel}
        containerClassName="mb-4"
        returnKeyType="done"
        onSubmitEditing={() => {
          if (!isStartDisabled) {
            void handleStart();
          }
        }}
        placeholder="Optional"
        accessibilityLabel="Timer label"
      />

      {showRecipeChooser ? (
        <View className="mb-4 flex-row items-center justify-between gap-3 border-t border-border pt-3">
          <Text variant="body">Recipe</Text>
          <Host matchContents colorScheme={appTheme.colorScheme}>
            <Picker
              appearance="menu"
              enabled={!isStarting}
              selectedValue={selectedRecipeId ?? availableRecipes[0].id}
              onValueChange={(value) => setSelectedRecipeId(String(value))}
              testID="timer-picker-recipe"
            >
              {availableRecipes.map((recipe) => (
                <Picker.Item
                  key={recipe.id}
                  label={recipe.name}
                  value={recipe.id}
                />
              ))}
            </Picker>
          </Host>
        </View>
      ) : null}

      <Button
        label="Start timer"
        variant="primary"
        fullWidth
        disabled={isStartDisabled}
        loading={isStarting}
        onPress={() => void handleStart()}
      />
    </View>
  );
}

export default CustomTimerForm;
