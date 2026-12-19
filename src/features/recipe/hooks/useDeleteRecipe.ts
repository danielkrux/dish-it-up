import { useMutation, useQueryClient } from "@tanstack/react-query";
import Toast from "react-native-toast-message";

import recipeKeys from "../recipe.queryKeys";
import { deleteRecipe } from "../recipe.service";
import type { Recipe } from "../recipe.types";

type Options = {
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
};

function useDeleteRecipe(id?: string, options?: Options) {
  const queryClient = useQueryClient();
  const deleteRecipeMutation = useMutation({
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
      Toast.show({ type: "success", text1: "Recipe deleted!" });
      options?.onSuccess?.();
    },
    onError: (error, _, context) => {
      console.error(error);
      options?.onError?.(error);
      queryClient.setQueryData(recipeKeys.all, context?.previousRecipes);
    },
    onSettled: () => {
      queryClient.invalidateQueries(recipeKeys.all);
    },
  });

  return deleteRecipeMutation;
}

export default useDeleteRecipe;
