import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";

import RecipeSelectList, {
  type PickerMode,
} from "~/features/meal-planner/components/RecipeSelectList";
import { useCreateMealPlan } from "~/features/meal-planner/hooks/useCreateMealPlan";
import useUpdateMealPlan from "~/features/meal-planner/hooks/useUpdateMealPlan";
import {
  parseDateKey,
  toDateKey,
} from "~/features/meal-planner/mealPlanner.utils";
import type { Recipe } from "~/features/recipe/recipe.types";

function SelectRecipe() {
  const params = useLocalSearchParams<{
    date?: string;
    mode?: string;
    replaceId?: string;
  }>();
  const date = parseDateKey(params.date);
  const isoDate = toDateKey(date);
  const replaceId = params.replaceId;
  const initialMode: PickerMode = params.mode === "note" ? "note" : "recipe";

  const [selectedRecipes, setSelectedRecipes] = useState<string[]>([]);

  const createMutation = useCreateMealPlan({
    onCompleted: () => {
      router.dismiss();
    },
  });

  const updateMutation = useUpdateMealPlan({
    onSuccess: () => {
      router.dismiss();
    },
  });

  function handleRecipeSelect(recipe: Recipe) {
    if (replaceId) {
      setSelectedRecipes((prev) => (prev[0] === recipe.id ? [] : [recipe.id]));
      return;
    }

    setSelectedRecipes((prev) => {
      if (prev.includes(recipe.id)) {
        return prev.filter((r) => r !== recipe.id);
      }
      return [...prev, recipe.id];
    });
  }

  function handleSave() {
    if (replaceId) {
      const nextRecipeId = selectedRecipes[0];
      if (!nextRecipeId) return;
      updateMutation.mutate({
        id: replaceId,
        recipeId: nextRecipeId,
        note: null,
        date: isoDate,
      });
      return;
    }

    createMutation.mutate(
      selectedRecipes.map((recipeId) => ({
        recipeId,
        date: isoDate,
      })),
    );
  }

  function handleSaveNote(note: string) {
    createMutation.mutate([{ date: isoDate, note }]);
  }

  return (
    <>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button icon="xmark" onPress={() => router.dismiss()} />
      </Stack.Toolbar>
      <RecipeSelectList
        date={date}
        initialMode={initialMode}
        replaceMode={Boolean(replaceId)}
        onSave={handleSave}
        onSaveNote={handleSaveNote}
        onClose={() => router.dismiss()}
        isLoading={createMutation.isLoading || updateMutation.isLoading}
        selectedRecipes={selectedRecipes}
        onRecipeSelect={handleRecipeSelect}
      />
    </>
  );
}

export default SelectRecipe;
