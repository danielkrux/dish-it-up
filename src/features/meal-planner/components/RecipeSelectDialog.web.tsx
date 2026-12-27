import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";

import { Dialog, DialogContent } from "~/components/Dialog/Dialog";
import { MEAL_PLAN_QUERY_KEY } from "~/features/app/app.constants";
import type { Recipe } from "~/features/recipe/recipe.types";
import { createMealPlan } from "../mealPlanner.service";
import { parseDateKey, toDateKey } from "../mealPlanner.utils";
import RecipeSelectList from "./RecipeSelectList";

export default function RecipeSelectDialog() {
  const params = useLocalSearchParams<{ date?: string; note?: string }>();
  const date = params.date ? parseDateKey(params.date) : undefined;
  const [selectedRecipes, setSelectedRecipes] = useState<string[]>([]);
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: (items: { recipeId?: string; note?: string }[]) =>
      createMealPlan(
        items.map((item) => ({
          ...item,
          date: toDateKey(date ?? new Date()),
        })),
      ),
    onSettled: () => {
      handleClose();
      queryClient.invalidateQueries([MEAL_PLAN_QUERY_KEY]);
    },
  });

  function handleSave() {
    createMutation.mutate(
      selectedRecipes.map((id) => ({ recipeId: id })),
    );
  }

  function handleSaveNote(note: string) {
    createMutation.mutate([{ note }]);
  }

  function handleRecipeSelect(recipe: Recipe) {
    setSelectedRecipes((prev) => {
      if (prev.includes(recipe.id)) {
        return prev.filter((r) => r !== recipe.id);
      }
      return [...prev, recipe.id];
    });
  }

  function handleClose() {
    setSelectedRecipes([]);
    router.navigate("/meal-planner");
  }

  if (!date) return null;

  return (
    <Dialog open={Boolean(params.date) && params.note === "false"}>
      <DialogContent
        onClose={handleClose}
        className="max-h-screen-3/4 overflow-hidden max-w-screen-md p-0 bg-background"
      >
        <RecipeSelectList
          onRecipeSelect={handleRecipeSelect}
          date={date}
          isLoading={createMutation.isLoading}
          onSave={handleSave}
          onSaveNote={handleSaveNote}
          onClose={handleClose}
          selectedRecipes={selectedRecipes}
        />
      </DialogContent>
    </Dialog>
  );
}
