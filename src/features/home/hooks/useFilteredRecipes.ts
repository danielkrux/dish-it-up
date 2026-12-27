import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import recipeKeys from "~/features/recipe/recipe.queryKeys";
import {
  getRecipes,
  type SortOptionValue,
} from "~/features/recipe/recipe.service";
import { filterAndSortRecipes } from "../home.utils";
import type { RecipeSortOption } from "../types";

export type UseFilteredRecipesInput = {
  query: string;
  categoryId: string;
  quickOnly: boolean;
  favoritesOnly: boolean;
  sort: RecipeSortOption;
  favoriteIds: ReadonlySet<string>;
};

export function useFilteredRecipes({
  query,
  categoryId,
  quickOnly,
  favoritesOnly,
  sort,
  favoriteIds,
}: UseFilteredRecipesInput) {
  const apiSort: SortOptionValue =
    sort === "name:asc" ? "created_at:desc" : sort;

  // Fetch the full user collection without server `?q=` because `/api/recipes?q=`
  // only matches recipe names and would exclude ingredient matches.
  const queryResult = useQuery(
    recipeKeys.list(undefined, apiSort),
    () => getRecipes(undefined, apiSort),
    {
      keepPreviousData: true,
    },
  );

  const recipes = useMemo(() => {
    if (!queryResult.data) return undefined;
    return filterAndSortRecipes(queryResult.data, {
      query,
      categoryId,
      quickOnly,
      favoritesOnly,
      sort,
      favoriteIds,
    });
  }, [
    categoryId,
    favoriteIds,
    favoritesOnly,
    query,
    queryResult.data,
    quickOnly,
    sort,
  ]);

  return {
    recipes,
    allRecipes: queryResult.data,
    isLoading: queryResult.isLoading,
    isFetching: queryResult.isFetching,
    isError: queryResult.isError,
    error: queryResult.error,
    refetch: queryResult.refetch,
  };
}

export default useFilteredRecipes;
