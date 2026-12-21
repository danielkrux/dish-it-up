import { useQuery } from "@tanstack/react-query";
import { Stack, useFocusEffect, useRouter } from "expo-router";
import { useIncomingShare } from "expo-sharing";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Platform, View } from "react-native";
import { useMMKVString } from "react-native-mmkv";

import Button from "~/components/Button";
import Icon from "~/components/Icon";
import { Screen } from "~/components/Screen";
import {
  SegmentedPicker,
  type SegmentedOption,
} from "~/components/SegmentedPicker";
import Text from "~/components/Text";
import { CATEGORIES_QUERY_KEY } from "~/features/app/app.constants";
import { RecipeFilterSheet } from "~/features/home/components/RecipeFilterSheet";
import RecipeList from "~/features/home/components/RecipeList";
import { RecipeSearchAndFilter } from "~/features/home/components/RecipeSearchAndFilter";
import {
  DEFAULT_FILTER,
  RECIPES_LAYOUT_KEY,
} from "~/features/home/home.constants";
import { selectTonightsPick } from "~/features/home/home.utils";
import { useFavoriteRecipes } from "~/features/home/hooks/useFavoriteRecipes";
import { useFilteredRecipes } from "~/features/home/hooks/useFilteredRecipes";
import { useRecipeFilters } from "~/features/home/hooks/useRecipeFilters";
import type { RecipesLayout } from "~/features/home/types";
import recipeKeys from "~/features/recipe/recipe.queryKeys";
import {
  getCategories,
  getRecipesCount,
} from "~/features/recipe/recipe.service";
import { useRefreshOnFocus } from "~/hooks/useRefreshOnFocus";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { storage } from "~/utils/storage";

const LAYOUT_OPTIONS: readonly SegmentedOption<RecipesLayout>[] = [
  {
    value: "grid",
    label: "Grid view",
    sfSymbol: "square.grid.2x2",
    icon: "LayoutGrid",
    androidIcon: require("../../../../../assets/icons/grid_view.xml"),
  },
  {
    value: "list",
    label: "List view",
    sfSymbol: "list.bullet",
    icon: "List",
    androidIcon: require("../../../../../assets/icons/view_list.xml"),
  },
];

export default function Home() {
  const { sharedPayloads, clearSharedPayloads } = useIncomingShare();
  const router = useRouter();
  const appTheme = useAppTheme();
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const [storedLayout, setStoredLayout] = useMMKVString(
    RECIPES_LAYOUT_KEY,
    storage,
  );
  const layout: RecipesLayout = storedLayout === "list" ? "list" : "grid";

  const filters = useRecipeFilters({ mode: "url" });
  const favorites = useFavoriteRecipes();

  const { data: count, refetch: refetchCount } = useQuery(
    recipeKeys.count,
    getRecipesCount,
  );

  const { data: categories = [] } = useQuery(
    [CATEGORIES_QUERY_KEY],
    getCategories,
    {
      select: (data) =>
        data
          .filter((category) => category.numberOfRecipes > 0)
          .map((category) => ({
            id: String(category.id),
            name: category.name,
          })),
    },
  );

  const { recipes, allRecipes, isLoading, isError, refetch } =
    useFilteredRecipes({
      query: filters.query,
      categoryId: filters.categoryId,
      quickOnly: filters.quickOnly,
      favoritesOnly: filters.favoritesOnly,
      sort: filters.sort,
      favoriteIds: favorites.favoriteIds,
    });

  useRefreshOnFocus(refetch);

  useEffect(() => {
    const urlPayload = sharedPayloads.find((p) => p.shareType === "url");
    if (urlPayload?.value) {
      router.navigate(`/recipes/add/${encodeURIComponent(urlPayload.value)}`);
      clearSharedPayloads();
    }
  }, [router, sharedPayloads, clearSharedPayloads]);

  useFocusEffect(
    useCallback(() => {
      if (!recipes?.length) return;
      router.setParams({
        recipe: recipes[0].id.toString(),
      });
    }, [recipes, router]),
  );

  const { featured, remaining } = useMemo(
    () => selectTonightsPick(recipes ?? [], filters.isDefaultView),
    [filters.isDefaultView, recipes],
  );

  const hasSheetFilters =
    filters.categoryId !== DEFAULT_FILTER || filters.hasNonDefaultSort;

  const activeFilterSummary = useMemo(() => {
    if (!hasSheetFilters) return null;
    const categoryName =
      filters.categoryId !== DEFAULT_FILTER
        ? (categories.find((c) => c.id === filters.categoryId)?.name ??
          "Category")
        : null;
    const sortLabel = filters.hasNonDefaultSort
      ? (filters.sortOptions.find((o) => o.value === filters.sort)?.label ??
        null)
      : null;
    return [categoryName, sortLabel].filter(Boolean).join(" · ") || null;
  }, [
    categories,
    filters.categoryId,
    filters.hasNonDefaultSort,
    filters.sort,
    filters.sortOptions,
    hasSheetFilters,
  ]);

  const totalMatches = (featured ? 1 : 0) + remaining.length;
  const sectionTitle = isLoading
    ? undefined
    : featured
      ? "More recipes"
      : `${totalMatches} recipe${totalMatches === 1 ? "" : "s"}`;

  const toolbar = (
    <Stack.Toolbar placement="right">
      <Stack.Toolbar.Menu
        icon="arrow.up.arrow.down"
        title="Sort"
        accessibilityLabel="Sort recipes"
      >
        {filters.sortOptions.map((option) => (
          <Stack.Toolbar.MenuAction
            key={option.value}
            isOn={filters.isSortSelected(option)}
            onPress={() => filters.setSort(option.value)}
          >
            {option.label}
          </Stack.Toolbar.MenuAction>
        ))}
      </Stack.Toolbar.Menu>
      <Stack.Toolbar.Button
        icon="plus"
        accessibilityLabel="Add recipe"
        onPress={() => router.push("/recipes/add")}
      />
    </Stack.Toolbar>
  );

  if (isError && !allRecipes?.length) {
    return (
      <>
        {toolbar}
        <Screen padded className="justify-center">
          <View className="rounded-3xl bg-surface p-8 items-center gap-3">
            <Icon
              name="CloudOff"
              size={44}
              color={appTheme.colors.muted}
            />
            <Text variant="heading" className="text-center">
              Couldn’t load recipes
            </Text>
            <Text variant="body" tone="secondary" className="text-center">
              Check your connection and try again.
            </Text>
            <Button
              label="Try again"
              variant="primary"
              fullWidth={false}
              className="mt-2"
              onPress={() => {
                refetch();
                refetchCount();
              }}
            />
          </View>
        </Screen>
      </>
    );
  }

  if (!isLoading && !isError && !count && !allRecipes?.length) {
    return (
      <>
        {toolbar}
        <Screen padded className="justify-center">
          <View
            style={{ borderCurve: "continuous" }}
            className="rounded-3xl bg-surface px-7 py-10 items-center gap-3"
          >
            <Icon name="BookOpen" size={48} color={appTheme.colors.accent} />
            <Text variant="heading" className="text-center mt-1">
              No recipes yet
            </Text>
            <Text variant="body" tone="secondary" className="text-center">
              {Platform.OS === "web"
                ? "Add your first recipe to start building your cookbook."
                : "Add a recipe below or share one straight from your browser to Dish It Up."}
            </Text>
            <Button
              label="Add recipe"
              icon="Plus"
              variant="primary"
              fullWidth={false}
              className="mt-3"
              onPress={() => router.push("/recipes/add")}
            />
          </View>
        </Screen>
      </>
    );
  }

  return (
    <>
      {toolbar}
      <RecipeList
        data={remaining}
        isLoading={isLoading}
        layout={layout}
        featuredRecipe={featured}
        isFavorite={favorites.isFavorite}
        onToggleFavorite={favorites.toggleFavorite}
        sectionTitle={sectionTitle}
        layoutControl={
          <SegmentedPicker
            value={layout}
            options={LAYOUT_OPTIONS}
            iconOnly
            accessibilityLabel="Recipe layout"
            onChange={(next) => setStoredLayout(next)}
          />
        }
        ListHeaderTop={
          <RecipeSearchAndFilter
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
            onOpenFilterSheet={() => setFilterSheetOpen(true)}
            hasSheetFilters={hasSheetFilters}
            activeFilterSummary={activeFilterSummary}
            onResetFilters={filters.resetFilters}
          />
        }
        ListEmptyComponent={
          !isLoading && !featured && remaining.length === 0 ? (
            <View className="items-center pt-10 px-4 gap-3">
              <Text variant="subheading" className="text-center">
                No recipes match
              </Text>
              <Text variant="body" tone="secondary" className="text-center">
                Try another ingredient or reset your filters.
              </Text>
              <Button
                label="Reset filters"
                variant="secondary"
                fullWidth={false}
                className="mt-1"
                onPress={filters.resetFilters}
              />
            </View>
          ) : undefined
        }
      />
      <RecipeFilterSheet
        open={filterSheetOpen}
        onDismiss={() => setFilterSheetOpen(false)}
        categoryId={filters.categoryId}
        onSelectCategory={filters.setCategoryId}
        sort={filters.sort}
        onSelectSort={filters.setSort}
        categories={categories}
        onReset={filters.resetFilters}
        hasActiveChanges={hasSheetFilters}
      />
    </>
  );
}
