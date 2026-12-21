import { useQuery } from "@tanstack/react-query";

import { CATEGORIES_QUERY_KEY } from "~/features/app/app.constants";
import { getCategories } from "~/features/recipe/recipe.service";
import useRecipeFilters from "../hooks/useRecipeFilters";
import { RecipeSearchAndFilter } from "./RecipeSearchAndFilter";

type SearchAndFilterProps = {
  className?: string;
  contentPaddingHorizontal?: number;
};

/**
 * Legacy URL-backed wrapper retained for Meal Planner's `RecipeSelectList` until Step 6.
 */
function SearchAndFilter({
  className,
  contentPaddingHorizontal,
}: SearchAndFilterProps) {
  const filters = useRecipeFilters({ mode: "url" });
  const { data: categories } = useQuery([CATEGORIES_QUERY_KEY], getCategories, {
    select: (data) =>
      data
        .filter((category) => category.numberOfRecipes > 0)
        .map((category) => ({ id: String(category.id), name: category.name })),
  });

  return (
    <RecipeSearchAndFilter
      className={className}
      contentPaddingHorizontal={contentPaddingHorizontal}
      query={filters.query}
      onChangeQuery={filters.setQuery}
      categoryId={filters.categoryId}
      onSelectCategory={filters.setCategoryId}
      quickOnly={filters.quickOnly}
      onToggleQuick={filters.toggleQuickOnly}
      favoritesOnly={filters.favoritesOnly}
      onToggleFavorites={filters.toggleFavoritesOnly}
      onClearAllChipFilters={filters.clearQuickAndFavorites}
      categories={categories}
    />
  );
}

export default SearchAndFilter;
