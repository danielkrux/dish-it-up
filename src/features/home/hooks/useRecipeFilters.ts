import { impactAsync, ImpactFeedbackStyle } from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Platform } from "react-native";

import {
  DEFAULT_FILTER,
  DEFAULT_SORT,
  RECIPE_SORT_OPTIONS,
  type RecipeSortOptionConfig,
} from "../home.constants";
import type { HomeSearchParams, RecipeSortOption } from "../types";

export type UseRecipeFiltersOptions = {
  mode?: "url" | "local";
};

type FilterState = {
  query: string;
  categoryId: string;
  quickOnly: boolean;
  favoritesOnly: boolean;
  sort: RecipeSortOption;
};

const INITIAL_FILTER_STATE: FilterState = {
  query: "",
  categoryId: DEFAULT_FILTER,
  quickOnly: false,
  favoritesOnly: false,
  sort: DEFAULT_SORT,
};

function normalizeSort(value?: string): RecipeSortOption {
  const valid = RECIPE_SORT_OPTIONS.some((option) => option.value === value);
  return valid ? (value as RecipeSortOption) : DEFAULT_SORT;
}

export function useRecipeFilters(options: UseRecipeFiltersOptions = {}) {
  const mode = options.mode ?? "url";
  const router = useRouter();
  const params = useLocalSearchParams<HomeSearchParams>();
  const [localState, setLocalState] = useState<FilterState>(INITIAL_FILTER_STATE);

  const query =
    mode === "url" ? (typeof params.q === "string" ? params.q : "") : localState.query;
  const categoryId =
    mode === "url"
      ? typeof params.c === "string" && params.c.length > 0
        ? params.c
        : DEFAULT_FILTER
      : localState.categoryId;
  const quickOnly = mode === "url" ? params.quick === "1" : localState.quickOnly;
  const favoritesOnly =
    mode === "url" ? params.fav === "1" : localState.favoritesOnly;
  const sort =
    mode === "url" ? normalizeSort(params.s) : localState.sort;

  const setQuery = useCallback(
    (next: string) => {
      if (mode === "url") {
        router.setParams({ q: next || undefined });
      } else {
        setLocalState((prev) => ({ ...prev, query: next }));
      }
    },
    [mode, router],
  );

  const setCategoryId = useCallback(
    (next: string) => {
      if (mode === "url") {
        router.setParams({
          c: next && next !== DEFAULT_FILTER ? next : undefined,
        });
      } else {
        setLocalState((prev) => ({
          ...prev,
          categoryId: next || DEFAULT_FILTER,
        }));
      }
    },
    [mode, router],
  );

  const toggleQuickOnly = useCallback(() => {
    if (mode === "url") {
      router.setParams({ quick: quickOnly ? undefined : "1" });
    } else {
      setLocalState((prev) => ({ ...prev, quickOnly: !prev.quickOnly }));
    }
  }, [mode, quickOnly, router]);

  const toggleFavoritesOnly = useCallback(() => {
    if (mode === "url") {
      router.setParams({ fav: favoritesOnly ? undefined : "1" });
    } else {
      setLocalState((prev) => ({
        ...prev,
        favoritesOnly: !prev.favoritesOnly,
      }));
    }
  }, [favoritesOnly, mode, router]);

  const setSort = useCallback(
    (next: RecipeSortOption) => {
      if (Platform.OS !== "web") {
        impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
      }
      if (mode === "url") {
        router.setParams({ s: next === DEFAULT_SORT ? undefined : next });
      } else {
        setLocalState((prev) => ({ ...prev, sort: next }));
      }
    },
    [mode, router],
  );

  const resetFilters = useCallback(() => {
    if (mode === "url") {
      router.setParams({
        q: undefined,
        c: undefined,
        s: undefined,
        quick: undefined,
        fav: undefined,
      });
    } else {
      setLocalState(INITIAL_FILTER_STATE);
    }
  }, [mode, router]);

  const clearQuickAndFavorites = useCallback(() => {
    if (mode === "url") {
      router.setParams({ c: undefined, quick: undefined, fav: undefined });
    } else {
      setLocalState((prev) => ({
        ...prev,
        categoryId: DEFAULT_FILTER,
        quickOnly: false,
        favoritesOnly: false,
      }));
    }
  }, [mode, router]);

  const isSortSelected = useCallback(
    (option: RecipeSortOptionConfig) => sort === option.value,
    [sort],
  );

  const hasNonDefaultSort = sort !== DEFAULT_SORT;
  const hasActiveFilters =
    Boolean(query.trim()) ||
    categoryId !== DEFAULT_FILTER ||
    quickOnly ||
    favoritesOnly;
  const isDefaultView = !hasActiveFilters && !hasNonDefaultSort;

  return {
    query,
    categoryId,
    quickOnly,
    favoritesOnly,
    sort,
    setQuery,
    setCategoryId,
    toggleQuickOnly,
    toggleFavoritesOnly,
    setSort,
    resetFilters,
    clearQuickAndFavorites,
    hasActiveFilters,
    hasNonDefaultSort,
    isDefaultView,
    sortOptions: RECIPE_SORT_OPTIONS,
    isSortSelected,
  };
}

export default useRecipeFilters;
