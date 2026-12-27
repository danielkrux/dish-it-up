import {
  DEFAULT_FILTER,
  DEFAULT_SORT,
  QUICK_MEAL_MAX_MINUTES,
} from "./home.constants";
import type { Recipe } from "~/features/recipe/recipe.types";
import type { RecipeSortOption } from "./types";

export type RecipeFilterCriteria = {
  query?: string;
  categoryId?: string;
  quickOnly?: boolean;
  favoritesOnly?: boolean;
  sort?: RecipeSortOption;
  favoriteIds?: ReadonlySet<string>;
};

export function filterRecipesByCategory(
  recipes: Recipe[],
  categoryId?: string,
) {
  if (!categoryId || categoryId === DEFAULT_FILTER) return recipes;
  return recipes.filter((recipe) =>
    recipe.categories.some((c) => c.id === categoryId),
  );
}

export function formatRecipeTime(recipe?: Pick<Recipe, "totalTimeText" | "totalTimeMinutes"> | null): string | null {
  if (!recipe) return null;
  const trimmed = recipe.totalTimeText?.trim();
  if (trimmed) return trimmed;
  if (typeof recipe.totalTimeMinutes === "number" && recipe.totalTimeMinutes > 0) {
    return `${recipe.totalTimeMinutes} min`;
  }
  return null;
}

export function filterAndSortRecipes(
  recipes: Recipe[],
  {
    query = "",
    categoryId = DEFAULT_FILTER,
    quickOnly = false,
    favoritesOnly = false,
    sort = DEFAULT_SORT,
    favoriteIds = new Set<string>(),
  }: RecipeFilterCriteria,
): Recipe[] {
  const normalizedQuery = query.trim().toLowerCase();

  const filtered = recipes.filter((recipe) => {
    if (
      categoryId &&
      categoryId !== DEFAULT_FILTER &&
      !recipe.categories.some((category) => category.id === categoryId)
    ) {
      return false;
    }

    if (
      quickOnly &&
      (recipe.totalTimeMinutes == null ||
        recipe.totalTimeMinutes > QUICK_MEAL_MAX_MINUTES)
    ) {
      return false;
    }

    if (favoritesOnly && !favoriteIds.has(recipe.id)) {
      return false;
    }

    if (normalizedQuery) {
      const searchable = [
        recipe.name,
        recipe.description ?? "",
        ...recipe.ingredients.map((ingredient) => ingredient.name),
        ...recipe.categories.map((category) => category.name),
      ]
        .join(" ")
        .toLowerCase();

      if (!searchable.includes(normalizedQuery)) {
        return false;
      }
    }

    return true;
  });

  if (sort === "name:asc") {
    return [...filtered].sort((first, second) =>
      first.name.localeCompare(second.name),
    );
  }

  return filtered;
}

export function selectTonightsPick(
  recipes: Recipe[],
  isDefaultView: boolean,
): { featured: Recipe | null; remaining: Recipe[] } {
  if (!isDefaultView || recipes.length === 0) {
    return { featured: null, remaining: recipes };
  }

  const featured = recipes.find((recipe) => Boolean(recipe.images?.[0])) ?? null;
  if (!featured) {
    return { featured: null, remaining: recipes };
  }

  return {
    featured,
    remaining: recipes.filter((recipe) => recipe.id !== featured.id),
  };
}
