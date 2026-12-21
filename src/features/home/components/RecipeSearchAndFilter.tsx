import { ScrollView, View } from "react-native";

import Chip from "~/components/Chip";
import Icon from "~/components/Icon";
import { Pressable } from "~/components/Pressable";
import { SearchBar } from "~/components/SearchBar";
import Text from "~/components/Text";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { cn } from "~/utils/tailwind";
import { DEFAULT_FILTER } from "../home.constants";

export type CategoryOption = {
  id: string;
  name: string;
};

export type RecipeSearchAndFilterProps = {
  query: string;
  onChangeQuery: (value: string) => void;
  categoryId: string;
  onSelectCategory: (categoryId: string) => void;
  quickOnly: boolean;
  onToggleQuick: () => void;
  favoritesOnly: boolean;
  onToggleFavorites: () => void;
  onClearAllChipFilters: () => void;
  categories?: CategoryOption[];
  onOpenFilterSheet?: () => void;
  hasSheetFilters?: boolean;
  activeFilterSummary?: string | null;
  onResetFilters?: () => void;
  contentPaddingHorizontal?: number;
  className?: string;
};

export function RecipeSearchAndFilter({
  query,
  onChangeQuery,
  categoryId,
  onSelectCategory,
  quickOnly,
  onToggleQuick,
  favoritesOnly,
  onToggleFavorites,
  onClearAllChipFilters,
  categories = [],
  onOpenFilterSheet,
  hasSheetFilters = false,
  activeFilterSummary,
  onResetFilters,
  contentPaddingHorizontal,
  className,
}: RecipeSearchAndFilterProps) {
  const appTheme = useAppTheme();
  const isAllSelected =
    categoryId === DEFAULT_FILTER && !quickOnly && !favoritesOnly;

  return (
    <View className={cn("gap-3", className)}>
      <View
        style={
          contentPaddingHorizontal
            ? { paddingHorizontal: contentPaddingHorizontal }
            : undefined
        }
      >
        <SearchBar
          placeholder="Search recipes or ingredients"
          value={query}
          onChangeText={onChangeQuery}
          rightAction={
            onOpenFilterSheet ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Sort and filter"
                onPress={onOpenFilterSheet}
                className="w-10 h-10 items-center justify-center rounded-xl"
              >
                <Icon
                  name="SlidersHorizontal"
                  size={19}
                  color={
                    hasSheetFilters
                      ? appTheme.colors.primary
                      : appTheme.colors.foreground
                  }
                />
              </Pressable>
            ) : undefined
          }
        />
      </View>

      <ScrollView
        horizontal
        keyboardShouldPersistTaps="handled"
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          gap: 8,
          alignItems: "center",
          paddingHorizontal: contentPaddingHorizontal ?? 0,
        }}
      >
        <Chip
          label="All"
          value={DEFAULT_FILTER}
          isSelected={isAllSelected}
          onPress={onClearAllChipFilters}
        />
        <Chip
          label="Quick"
          value="quick"
          icon="Timer"
          isSelected={quickOnly}
          onPress={onToggleQuick}
        />
        <Chip
          label="Favourites"
          value="favourites"
          icon="Heart"
          isSelected={favoritesOnly}
          onPress={onToggleFavorites}
        />
        {categories.map((category) => (
          <Chip
            key={category.id}
            label={category.name}
            value={category.id}
            isSelected={categoryId === category.id}
            onPress={(id) =>
              onSelectCategory(categoryId === id ? DEFAULT_FILTER : id)
            }
          />
        ))}
      </ScrollView>

      {activeFilterSummary && onResetFilters ? (
        <View
          style={
            contentPaddingHorizontal
              ? { paddingHorizontal: contentPaddingHorizontal }
              : undefined
          }
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Reset filters: ${activeFilterSummary}`}
            onPress={onResetFilters}
            className="flex-row items-center gap-1 self-start py-1"
          >
            <Text variant="caption" tone="accent" weight="bold">
              {activeFilterSummary}
            </Text>
            <Icon name="X" size={14} color={appTheme.colors.accent} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

export default RecipeSearchAndFilter;
