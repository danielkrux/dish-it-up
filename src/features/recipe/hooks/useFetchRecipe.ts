import { useQuery, useQueryClient } from "@tanstack/react-query";
import recipeKeys from "../recipe.queryKeys";
import { getRecipe } from "../recipe.service";
import type { Recipe } from "../recipe.types";

function useFetchRecipe(id?: string) {
  const queryClient = useQueryClient();

  const result = useQuery(recipeKeys.detail(id), () => getRecipe(id), {
    enabled: Boolean(id),
    initialData: () => {
      if (!id) return undefined;
      const recipes = queryClient.getQueryData<Recipe[]>(recipeKeys.list());
      return recipes?.find((recipe) => recipe.id === id);
    },
  });

  return result;
}

export default useFetchRecipe;
