import { useMutation, useQueryClient } from "@tanstack/react-query";
import Toast from "react-native-toast-message";

import {
  CATEGORIES_QUERY_KEY,
  MEAL_PLAN_QUERY_KEY,
} from "~/features/app/app.constants";
import recipeKeys from "../recipe.queryKeys";
import { deleteRecipe } from "../recipe.service";
import type { Recipe } from "../recipe.types";

type Options = {
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
};

function useDeleteRecipe(id?: string, options?: Options) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deleteRecipe(id),
    onMutate: async () => {
      await queryClient.cancelQueries(recipeKeys.all);
      const previousRecipes = queryClient.getQueryData<Recipe[]>(recipeKeys.all);
      queryClient.setQueryData(
        recipeKeys.all,
        previousRecipes?.filter((recipe: Recipe) => recipe.id !== id),
      );
      return { previousRecipes };
    },
    onSuccess: () => {
      if (id) {
        queryClient.removeQueries({
          queryKey: recipeKeys.detail(id),
          exact: true,
        });
      }
      Toast.show({ type: "success", text1: "Recipe deleted!" });
      options?.onSuccess?.();
      queryClient.invalidateQueries({
        queryKey: recipeKeys.all,
        predicate: (query) => !(id && query.queryKey[1] === id),
      });
      queryClient.invalidateQueries({ queryKey: [CATEGORIES_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [MEAL_PLAN_QUERY_KEY] });
    },
    onError: (error, _, context) => {
      console.error(error);
      options?.onError?.(error);
      queryClient.setQueryData(recipeKeys.all, context?.previousRecipes);
      queryClient.invalidateQueries(recipeKeys.all);
    },
  });
}

export default useDeleteRecipe;
