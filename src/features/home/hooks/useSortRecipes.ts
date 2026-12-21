import { impactAsync, ImpactFeedbackStyle } from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { Platform } from "react-native";

import {
  DEFAULT_SORT,
  RECIPE_SORT_OPTIONS,
  type RecipeSortOptionConfig,
} from "../home.constants";
import type { HomeSearchParams, RecipeSortOption } from "../types";

function useSortRecipes(opts?: { onSortComplete: () => void }) {
  const { s } = useLocalSearchParams<HomeSearchParams>();

  function handleSort(value: RecipeSortOption) {
    if (Platform.OS !== "web") {
      impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
    }
    router.setParams({ s: value === DEFAULT_SORT ? undefined : value });
    opts?.onSortComplete();
  }

  function isSelected(sortOption: RecipeSortOptionConfig) {
    return s === sortOption.value || (!s && sortOption.value === DEFAULT_SORT);
  }

  return {
    sortOptions: RECIPE_SORT_OPTIONS,
    s,
    DEFAULT_SORT,
    handleSort,
    isSelected,
  };
}

export default useSortRecipes;
