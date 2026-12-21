import { useQuery, useQueryClient } from "@tanstack/react-query";
import recipeKeys from "../recipe.queryKeys";
import { getRecipeByIds } from "../recipe.service";
import type { Recipe } from "../recipe.types";

function useFetchRecipes(ids?: string[]) {
  const queryClient = useQueryClient();
  const recipes = queryClient.getQueryData<Recipe[]>(recipeKeys.all);

  return useQuery(recipeKeys.mealPlan(ids), () => getRecipeByIds(ids), {
    enabled: Boolean(ids?.length),
    initialData: () => {
      if (!recipes || !ids?.length) return undefined;
      return recipes.filter((recipe) => ids.includes(recipe.id));
    },
  });
}

export default useFetchRecipes;
