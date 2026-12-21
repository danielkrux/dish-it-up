import { useCallback } from "react";
import { useForm } from "react-hook-form";
import type { RecipeUpdate } from "../../recipe.types";
import type { RecipeUpdateForm } from "./types";

const emptyRecipe: RecipeUpdateForm = {
  name: "",
  description: "",
  images: [],
  yieldText: "",
  ingredients: [{ name: "", position: 0 }],
  instructions: [{ value: "" }],
  totalTimeText: "",
  categories: [],
};

function useRecipeForm(initialRecipe?: RecipeUpdate) {
  const getDefaultValues = useCallback((): RecipeUpdateForm => {
    if (!initialRecipe) return emptyRecipe;

    const ingredients =
      initialRecipe.ingredients?.map((i, idx) => {
        const amount = i.amount ?? "";
        const unit = i.unit ?? "";

        return {
          name: `${amount} ${unit} ${i.name}`.trim(),
          id: i.id,
          position: i.position ?? idx,
        };
      }) || [];

    const instructions =
      initialRecipe.instructions?.map((i) => ({ value: i })) || [];

    return {
      name: initialRecipe.name || "",
      description: initialRecipe.description || "",
      images: initialRecipe.images || [],
      yieldText:
        initialRecipe.yieldText ||
        (initialRecipe.servings ? String(initialRecipe.servings) : ""),
      totalTimeText: initialRecipe.totalTimeText || "",
      categories: initialRecipe.categories || [],
      ingredients,
      instructions,
    };
  }, [initialRecipe]);

  return useForm<RecipeUpdateForm>({
    defaultValues: getDefaultValues(),
  });
}

export default useRecipeForm;
