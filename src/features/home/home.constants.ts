import type { IconName } from "~/components/Icon";
import type { RecipeSortOption } from "./types";

export const DEFAULT_FILTER = "all";
export const DEFAULT_SORT: RecipeSortOption = "created_at:desc";
export const QUICK_MEAL_MAX_MINUTES = 30;
export const FAVORITE_RECIPE_IDS_KEY = "FAVORITE_RECIPE_IDS";
export const RECIPES_LAYOUT_KEY = "RECIPES_LAYOUT";

export type RecipeSortOptionConfig = {
  icon: IconName;
  label: string;
  value: RecipeSortOption;
};

export const RECIPE_SORT_OPTIONS: readonly RecipeSortOptionConfig[] = [
  { icon: "ArrowBigUp", label: "Newest", value: "created_at:desc" },
  { icon: "ArrowBigDown", label: "Oldest", value: "created_at:asc" },
  { icon: "Star", label: "Rating", value: "rating:desc" },
  { icon: "Timer", label: "Fastest", value: "total_time:asc" },
  { icon: "ArrowDownAZ", label: "A–Z", value: "name:asc" },
];
