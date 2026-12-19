import { useMutation, useQueryClient } from "@tanstack/react-query";
import { GROCERY_LIST_QUERY_KEY } from "~/features/app/app.constants";
import { updateGroceryListItem } from "../groceryList.service";
import type {
  GroceryListItem,
  GroceryListItemUpdate,
} from "../groceryList.types";

type Options = {
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
};

function useUpdateGroceryListItem(options?: Options) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (groceryItem: GroceryListItemUpdate) =>
      updateGroceryListItem(groceryItem),
    onMutate: async (newItem) => {
      await queryClient.cancelQueries({ queryKey: [GROCERY_LIST_QUERY_KEY] });

      const previousGroceries = queryClient.getQueryData<GroceryListItem[]>([
        GROCERY_LIST_QUERY_KEY,
      ]);

      queryClient.setQueryData<GroceryListItem[]>(
        [GROCERY_LIST_QUERY_KEY],
        (old) => {
          if (!old) return old;
          const next = old.map((item) =>
            item.id === newItem.id ? { ...item, ...newItem } : item,
          );
          return next.sort((a, b) => {
            if (a.completed !== b.completed) {
              return a.completed ? 1 : -1;
            }
            if (a.completedAt && b.completedAt) {
              return (
                new Date(a.completedAt).getTime() -
                new Date(b.completedAt).getTime()
              );
            }
            return a.position - b.position;
          });
        },
      );

      return { previousGroceries };
    },
    onError: (error, _, context) => {
      console.error(error);
      options?.onError?.(error);
      queryClient.setQueryData(
        [GROCERY_LIST_QUERY_KEY],
        context?.previousGroceries,
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: [GROCERY_LIST_QUERY_KEY] });
    },
    onSuccess: () => {
      options?.onSuccess?.();
    },
  });
}

export default useUpdateGroceryListItem;
