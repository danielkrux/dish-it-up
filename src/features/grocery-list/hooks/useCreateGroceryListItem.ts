import { useMutation, useQueryClient } from "@tanstack/react-query";

import { GROCERY_LIST_QUERY_KEY } from "~/features/app/app.constants";
import type {
  Ingredient,
  IngredientCreate,
} from "~/features/recipe/recipe.types";
import { createGroceryList } from "../groceryList.service";
import type { GroceryListItem } from "../groceryList.types";

type Options = {
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
};

function useCreateGroceryListItem(options?: Options) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (items: (Ingredient | IngredientCreate)[]) =>
      createGroceryList(items),
    onMutate: async (items) => {
      await queryClient.cancelQueries([GROCERY_LIST_QUERY_KEY]);

      const previousItems = queryClient.getQueryData<GroceryListItem[]>([
        GROCERY_LIST_QUERY_KEY,
      ]);

      const basePosition = previousItems?.length ?? 0;
      const now = new Date().toISOString();

      const optimisticItems: GroceryListItem[] = items.map((item, index) => ({
        id: `temp-${Date.now()}-${index}`,
        name: item.name,
        amount: item.amount ?? null,
        unit: item.unit ?? null,
        recipeId: null,
        completed: false,
        completedAt: null,
        position: item.position ?? basePosition + index,
        createdAt: now,
        updatedAt: now,
      }));

      queryClient.setQueryData<GroceryListItem[]>(
        [GROCERY_LIST_QUERY_KEY],
        [...(previousItems ?? []), ...optimisticItems],
      );

      return { previousItems };
    },
    onSuccess: () => {
      options?.onSuccess?.();
    },
    onError: (error, _variables, context) => {
      console.error(error);
      if (context?.previousItems) {
        queryClient.setQueryData(
          [GROCERY_LIST_QUERY_KEY],
          context.previousItems,
        );
      }
      options?.onError?.(error);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: [GROCERY_LIST_QUERY_KEY] });
    },
  });
}

export default useCreateGroceryListItem;
