import type { SortOptionValue } from "../recipe/recipe.service";

export type RecipeSortOption = SortOptionValue | "name:asc";

export type RecipesLayout = "grid" | "list";

export type HomeSearchParams = {
  q?: string;
  c?: string;
  s?: RecipeSortOption;
  quick?: "1";
  fav?: "1";
  recipe?: string | undefined;
};
