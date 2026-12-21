import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Image } from "expo-image";
import { useState } from "react";
import {
  FlatList,
  type ListRenderItemInfo,
  TextInput,
  View,
} from "react-native";

import Button from "~/components/Button";
import Icon from "~/components/Icon";
import IconButton from "~/components/IconButton";
import { Pressable } from "~/components/Pressable";
import { SegmentedPicker } from "~/components/SegmentedPicker";
import Text from "~/components/Text";
import { CATEGORIES_QUERY_KEY } from "~/features/app/app.constants";
import { RecipeSearchAndFilter } from "~/features/home/components/RecipeSearchAndFilter";
import { formatRecipeTime } from "~/features/home/home.utils";
import { useFavoriteRecipes } from "~/features/home/hooks/useFavoriteRecipes";
import { useFilteredRecipes } from "~/features/home/hooks/useFilteredRecipes";
import { useRecipeFilters } from "~/features/home/hooks/useRecipeFilters";
import { getCategories } from "~/features/recipe/recipe.service";
import type { Recipe } from "~/features/recipe/recipe.types";
import useSafeAreaInsets from "~/hooks/useSafeAreaInsets";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { fontFamilies } from "~/theme/typography";
import { cn } from "~/utils/tailwind";

function keyExtractor(recipe: Recipe) {
  return recipe.id;
}

export type PickerMode = "recipe" | "note";

export type RecipeSelectListProps = {
  date: Date;
  initialMode?: PickerMode;
  replaceMode?: boolean;
  isLoading: boolean;
  selectedRecipes: string[];
  onRecipeSelect: (recipe: Recipe) => void;
  onSave: () => void;
  onSaveNote?: (note: string) => void;
  onClose?: () => void;
};

function RecipeSelectList({
  date,
  initialMode = "recipe",
  replaceMode = false,
  isLoading: mutationLoading,
  selectedRecipes,
  onRecipeSelect,
  onSave,
  onSaveNote,
  onClose,
}: RecipeSelectListProps) {
  const insets = useSafeAreaInsets();
  const appTheme = useAppTheme();
  const [mode, setMode] = useState<PickerMode>(
    replaceMode ? "recipe" : initialMode,
  );
  const [noteText, setNoteText] = useState("");

  // Independent local filter state so planner searches never alter the Recipes tab
  // and changing filters never clears `selectedRecipes`.
  const filters = useRecipeFilters({ mode: "local" });
  const favorites = useFavoriteRecipes();

  const { data: categories = [] } = useQuery(
    [CATEGORIES_QUERY_KEY],
    getCategories,
    {
      select: (data) =>
        data
          .filter((category) => category.numberOfRecipes > 0)
          .map((category) => ({ id: String(category.id), name: category.name })),
    },
  );

  const { recipes = [], allRecipes, isLoading } = useFilteredRecipes({
    query: filters.query,
    categoryId: filters.categoryId,
    quickOnly: filters.quickOnly,
    favoritesOnly: filters.favoritesOnly,
    sort: filters.sort,
    favoriteIds: favorites.favoriteIds,
  });

  const canSaveNote = noteText.trim().length > 0;
  const selectedCount = selectedRecipes.length;

  function renderRecipe({ item }: ListRenderItemInfo<Recipe>) {
    const selected = selectedRecipes.includes(item.id);
    const timeLabel = formatRecipeTime(item);
    const imageUri = item.images?.[0];

    return (
      <Pressable
        haptic="selection"
        accessibilityRole="checkbox"
        accessibilityLabel={item.name}
        accessibilityState={{ checked: selected }}
        onPress={() => onRecipeSelect(item)}
        className="flex-row items-center gap-3 py-3 border-b border-border"
      >
        <View
          style={{ borderCurve: "continuous" }}
          className="w-[54px] h-[54px] rounded-xl overflow-hidden bg-surface items-center justify-center"
        >
          {imageUri ? (
            <Image
              source={imageUri}
              contentFit="cover"
              style={{ width: "100%", height: "100%" }}
            />
          ) : (
            <Icon name="ChefHat" size={22} color={appTheme.colors.accent} />
          )}
        </View>
        <View className="flex-1 gap-0.5">
          <Text variant="body" weight="bold" numberOfLines={2}>
            {item.name}
          </Text>
          {timeLabel ? (
            <Text variant="caption" tone="secondary">
              {timeLabel}
            </Text>
          ) : null}
        </View>
        <View
          className={cn(
            "w-6 h-6 rounded-full items-center justify-center border-[1.5px]",
            selected
              ? "bg-primary border-primary"
              : "bg-transparent border-border",
          )}
        >
          {selected ? (
            <Icon
              name="Check"
              size={14}
              strokeWidth={2.5}
              color={appTheme.colors.onPrimary}
            />
          ) : null}
        </View>
      </Pressable>
    );
  }

  const submitLabel = replaceMode
    ? "Replace recipe"
    : selectedCount > 0
      ? `Add ${selectedCount} recipe${selectedCount === 1 ? "" : "s"}`
      : "Select recipes";

  return (
    <View className="flex-1 bg-background">
      <View className="px-5 pt-5 pb-3 gap-4">
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1">
            <Text variant="heading">
              {format(date, "EEEE, d MMM")}
            </Text>
            <Text variant="caption" tone="secondary">
              {replaceMode
                ? "Choose a replacement recipe"
                : "Plan a recipe or leave a note"}
            </Text>
          </View>
          {onClose ? (
            <IconButton
              icon="X"
              size="sm"
              accessibilityLabel="Close"
              onPress={onClose}
            />
          ) : null}
        </View>

        {!replaceMode && onSaveNote ? (
          <SegmentedPicker
            value={mode}
            options={[
              { value: "recipe", label: "Recipe" },
              { value: "note", label: "Note" },
            ]}
            accessibilityLabel="Plan entry type"
            onChange={setMode}
          />
        ) : null}
      </View>

      {mode === "note" ? (
        <View className="flex-1 px-5 pt-2">
          <TextInput
            accessibilityLabel="Meal note"
            placeholder="Dinner out, leftovers…"
            placeholderTextColor={appTheme.colors.muted}
            selectionColor={appTheme.colors.primary}
            cursorColor={appTheme.colors.primary}
            maxLength={100}
            value={noteText}
            onChangeText={setNoteText}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={() => {
              if (canSaveNote) onSaveNote?.(noteText.trim());
            }}
            style={{
              minHeight: 52,
              borderRadius: 15,
              paddingHorizontal: 16,
              paddingVertical: 12,
              backgroundColor: appTheme.colors.surface,
              color: appTheme.colors.foreground,
              fontFamily: fontFamilies.body,
              fontSize: 16,
              borderWidth: 1,
              borderColor: appTheme.colors.border,
            }}
          />
          <Text variant="footnote" tone="secondary" className="mt-2">
            {noteText.length}/100
          </Text>
        </View>
      ) : (
        <FlatList
          data={recipes}
          renderItem={renderRecipe}
          keyExtractor={keyExtractor}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingBottom: 24,
          }}
          ListHeaderComponent={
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
              className="pb-2"
            />
          }
          ListEmptyComponent={
            !isLoading ? (
              <View className="items-center py-10 px-4 gap-3">
                <Text variant="subheading" className="text-center">
                  {allRecipes?.length
                    ? "No recipes match"
                    : "No recipes yet"}
                </Text>
                <Text variant="body" tone="secondary" className="text-center">
                  {allRecipes?.length
                    ? "Try another ingredient or reset your filters."
                    : "Add recipes to your cookbook before planning them."}
                </Text>
                {filters.hasActiveFilters ? (
                  <Button
                    label="Reset filters"
                    variant="secondary"
                    fullWidth={false}
                    onPress={filters.resetFilters}
                  />
                ) : null}
              </View>
            ) : undefined
          }
        />
      )}

      <View
        className="border-t border-border bg-background px-5 pt-3"
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
      >
        {mode === "note" ? (
          <Button
            label="Save note"
            variant="primary"
            fullWidth
            loading={mutationLoading}
            disabled={!canSaveNote || mutationLoading}
            onPress={() => onSaveNote?.(noteText.trim())}
          />
        ) : (
          <Button
            label={submitLabel}
            variant="primary"
            fullWidth
            loading={mutationLoading}
            disabled={selectedCount === 0 || mutationLoading}
            onPress={onSave}
          />
        )}
      </View>
    </View>
  );
}

export default RecipeSelectList;
