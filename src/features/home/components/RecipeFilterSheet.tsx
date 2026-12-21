import { View } from "react-native";

import Button from "~/components/Button";
import Chip from "~/components/Chip";
import Icon from "~/components/Icon";
import { Pressable } from "~/components/Pressable";
import { Sheet } from "~/components/Sheet";
import Text from "~/components/Text";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { cn } from "~/utils/tailwind";
import { DEFAULT_FILTER, RECIPE_SORT_OPTIONS } from "../home.constants";
import type { RecipeSortOption } from "../types";
import type { CategoryOption } from "./RecipeSearchAndFilter";

export type RecipeFilterSheetProps = {
  open: boolean;
  onDismiss: () => void;
  categoryId: string;
  onSelectCategory: (categoryId: string) => void;
  sort: RecipeSortOption;
  onSelectSort: (sort: RecipeSortOption) => void;
  categories: CategoryOption[];
  onReset: () => void;
  hasActiveChanges: boolean;
};

export function RecipeFilterSheet({
  open,
  onDismiss,
  categoryId,
  onSelectCategory,
  sort,
  onSelectSort,
  categories,
  onReset,
  hasActiveChanges,
}: RecipeFilterSheetProps) {
  const appTheme = useAppTheme();

  return (
    <Sheet
      name="recipe-filters"
      open={open}
      onDismiss={onDismiss}
      title="Sort & filter"
      scrollable
      footer={
        <View className="flex-row gap-3">
          <Button
            label="Reset"
            variant="secondary"
            fullWidth={false}
            className="flex-1"
            disabled={!hasActiveChanges}
            onPress={() => {
              onReset();
              onDismiss();
            }}
          />
          <Button
            label="Done"
            variant="primary"
            fullWidth={false}
            className="flex-1"
            onPress={onDismiss}
          />
        </View>
      }
    >
      <View className="gap-6 pb-2">
        {categories.length > 0 ? (
          <View className="gap-3">
            <Text variant="headline">Category</Text>
            <View className="flex-row flex-wrap gap-2">
              <Chip
                label="All"
                value={DEFAULT_FILTER}
                isSelected={categoryId === DEFAULT_FILTER}
                onPress={() => onSelectCategory(DEFAULT_FILTER)}
              />
              {categories.map((category) => (
                <Chip
                  key={category.id}
                  label={category.name}
                  value={category.id}
                  isSelected={categoryId === category.id}
                  onPress={() => onSelectCategory(category.id)}
                />
              ))}
            </View>
          </View>
        ) : null}

        <View className="gap-1">
          <Text variant="headline" className="mb-1">
            Sort by
          </Text>
          {RECIPE_SORT_OPTIONS.map((option, index) => {
            const selected = option.value === sort;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => onSelectSort(option.value)}
                className={cn(
                  "flex-row items-center justify-between min-h-[48px] py-2",
                  index < RECIPE_SORT_OPTIONS.length - 1 &&
                    "border-b border-border",
                )}
              >
                <View className="flex-row items-center gap-3">
                  <Icon
                    name={option.icon}
                    size={18}
                    color={
                      selected
                        ? appTheme.colors.accent
                        : appTheme.colors.muted
                    }
                  />
                  <Text
                    variant="body"
                    weight={selected ? "bold" : "regular"}
                    tone={selected ? "accent" : "primary"}
                  >
                    {option.label}
                  </Text>
                </View>
                {selected ? (
                  <Icon
                    name="Check"
                    size={19}
                    strokeWidth={2.5}
                    color={appTheme.colors.accent}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>
    </Sheet>
  );
}

export default RecipeFilterSheet;
