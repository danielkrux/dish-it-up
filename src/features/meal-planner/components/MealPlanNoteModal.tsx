import { format } from "date-fns";
import { useState } from "react";
import { TextInput, View } from "react-native";

import Button from "~/components/Button";
import { FormSheet } from "~/components/FormSheet";
import Text from "~/components/Text";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { fontFamilies } from "~/theme/typography";
import { useCreateMealPlan } from "../hooks/useCreateMealPlan";
import useDeleteMealPlan from "../hooks/useDeleteMealPlan";
import useUpdateMealPlan from "../hooks/useUpdateMealPlan";
import type { MealPlan } from "../mealPlanner.types";
import { toDateKey } from "../mealPlanner.utils";

export type MealPlanNoteModalProps = {
  open: boolean;
  date: Date;
  initialMealPlan?: MealPlan;
  onDismiss: () => void;
};

export function MealPlanNoteModal({
  open,
  date,
  initialMealPlan,
  onDismiss,
}: MealPlanNoteModalProps) {
  const appTheme = useAppTheme();
  const [note, setNote] = useState("");
  const [prevSessionKey, setPrevSessionKey] = useState<string | null>(null);

  const sessionKey = open
    ? `${initialMealPlan?.id ?? "new"}|${initialMealPlan?.note ?? ""}`
    : null;

  if (sessionKey !== prevSessionKey) {
    setPrevSessionKey(sessionKey);
    if (open) {
      setNote(initialMealPlan?.note ?? "");
    }
  }

  const createMutation = useCreateMealPlan({
    onCompleted: () => {
      setNote("");
      onDismiss();
    },
  });

  const updateMutation = useUpdateMealPlan({
    onSuccess: () => {
      setNote("");
      onDismiss();
    },
  });

  const deleteMutation = useDeleteMealPlan({
    onSettled: () => {
      onDismiss();
    },
  });

  const trimmed = note.trim();
  const isoDate = toDateKey(date);
  const isBusy =
    createMutation.isLoading ||
    updateMutation.isLoading ||
    deleteMutation.isLoading;

  function handleSave() {
    if (!trimmed) return;
    if (initialMealPlan) {
      updateMutation.mutate({
        id: initialMealPlan.id,
        note: trimmed,
        date: isoDate,
      });
    } else {
      createMutation.mutate([{ date: isoDate, note: trimmed }]);
    }
  }

  return (
    <FormSheet
      name="meal-plan-note"
      open={open}
      onDismiss={onDismiss}
      title={format(date, "EEEE, d MMM")}
      subtitle={initialMealPlan ? "Edit meal note" : "Add a meal note"}
      submitLabel="Save note"
      submitting={isBusy}
      submitDisabled={!trimmed}
      onSubmit={handleSave}
    >
      <View className="gap-3 pb-2">
        <TextInput
          accessibilityLabel="Meal note"
          placeholder="Dinner out, leftovers…"
          placeholderTextColor={appTheme.colors.muted}
          selectionColor={appTheme.colors.primary}
          cursorColor={appTheme.colors.primary}
          maxLength={100}
          value={note}
          onChangeText={setNote}
          autoFocus
          multiline
          numberOfLines={3}
          style={{
            minHeight: 96,
            borderRadius: 15,
            paddingHorizontal: 14,
            paddingVertical: 12,
            backgroundColor: appTheme.colors.surface,
            color: appTheme.colors.foreground,
            fontFamily: fontFamilies.body,
            fontSize: 16,
            borderWidth: 1,
            borderColor: appTheme.colors.border,
            textAlignVertical: "top",
          }}
        />
        <Text variant="footnote" tone="secondary">
          {note.length}/100
        </Text>
        {initialMealPlan ? (
          <Button
            label="Remove from plan"
            variant="ghost"
            icon="Trash2"
            fullWidth={false}
            disabled={isBusy}
            onPress={() => deleteMutation.mutate(initialMealPlan.id)}
            className="self-start mt-1"
          />
        ) : null}
      </View>
    </FormSheet>
  );
}

export default MealPlanNoteModal;
