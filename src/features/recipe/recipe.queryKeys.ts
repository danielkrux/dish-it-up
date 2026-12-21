import type { SortOptionValue } from "~/features/recipe/recipe.service";

const recipeKeys = {
  all: ["recipes"] as const,
  count: ["recipes", "count"] as const,
  list: (filters?: string, order?: SortOptionValue) =>
    [...recipeKeys.all, { filters, order }] as const,
  detail: (id?: string) => [...recipeKeys.all, id] as const,
  mealPlan: (ids?: string[]) => [...recipeKeys.all, "meal-plan", ids] as const,
  lastMade: () => [...recipeKeys.all, "last-made"] as const,
};

export default recipeKeys;
