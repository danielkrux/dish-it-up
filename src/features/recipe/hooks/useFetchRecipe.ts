import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "~/clients/api";
import recipeKeys from "../recipe.queryKeys";
import { getRecipe } from "../recipe.service";
import type { Recipe } from "../recipe.types";

function useFetchRecipe(id?: string) {
  const queryClient = useQueryClient();

  return useQuery(recipeKeys.detail(id), () => getRecipe(id), {
    enabled: Boolean(id),
    retry: (failureCount, error) =>
      !(error instanceof ApiError && error.status === 404) && failureCount < 3,
    initialData: () => {
      if (!id) return undefined;
      const recipes = queryClient.getQueryData<Recipe[]>(recipeKeys.list());
      return recipes?.find((recipe) => recipe.id === id);
    },
  });
}

export default useFetchRecipe;
