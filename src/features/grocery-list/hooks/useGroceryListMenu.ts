import useDeleteGroceryItems from "./useDeleteGroceryList";
import useFetchGroceryList from "./useFetchGroceryList";

function useGroceryListMenu() {
  const groceries = useFetchGroceryList();
  const deleteMutation = useDeleteGroceryItems();

  function handleDelete(onlyCompleted = false) {
    const allIds = groceries.data?.map((g) => g.id) ?? [];
    const completedIds =
      groceries.data?.filter((g) => g.completed).map((g) => g.id) ?? [];

    const targetIds = onlyCompleted === true ? completedIds : allIds;
    if (!targetIds.length) return;

    deleteMutation.mutate(targetIds);
  }

  return { handleDelete };
}

export default useGroceryListMenu;
