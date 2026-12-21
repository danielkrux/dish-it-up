import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import Button from "~/components/Button";
import Icon from "~/components/Icon";
import IconButton from "~/components/IconButton";
import { Pressable } from "~/components/Pressable";
import Text from "~/components/Text";
import {
  formatGroceryLabel,
  formatScaledNumber,
  scaleIngredientAmount,
} from "~/features/grocery-list/groceryList.utils";
import useCreateGroceryListItem from "~/features/grocery-list/hooks/useCreateGroceryListItem";
import useFetchRecipe from "~/features/recipe/hooks/useFetchRecipe";
import { findRecipeYieldAmount } from "~/features/recipe/recipe.utils";
import useSafeAreaInsets from "~/hooks/useSafeAreaInsets";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { roundHalf } from "~/utils/number";
import { cn } from "~/utils/tailwind";

function SelectGroceries() {
  const router = useRouter();
  const appTheme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useFetchRecipe(id);
  const [yieldMultiplier, setYieldMultiplier] = useState(1);
  const [deselectedIds, setDeselectedIds] = useState<Set<string>>(
    () => new Set(),
  );

  const ingredients = data?.ingredients ?? [];
  const recipeYieldAmount = findRecipeYieldAmount(
    data?.servings,
    data?.yieldText,
  );

  const selectedIngredients = ingredients.filter(
    (item) => !deselectedIds.has(item.id),
  );
  const selectedCount = selectedIngredients.length;
  const allSelected =
    ingredients.length > 0 && selectedCount === ingredients.length;

  const { mutate, isLoading } = useCreateGroceryListItem({
    onSuccess: router.back,
  });

  function toggleIngredient(ingredientId: string) {
    setDeselectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(ingredientId)) {
        next.delete(ingredientId);
      } else {
        next.add(ingredientId);
      }
      return next;
    });
  }

  function toggleSelectAll() {
    if (allSelected) {
      setDeselectedIds(new Set(ingredients.map((item) => item.id)));
    } else {
      setDeselectedIds(new Set());
    }
  }

  function handleSave() {
    const scaled = selectedIngredients.map((ingredient) => ({
      name: ingredient.name,
      unit: ingredient.unit,
      amount: scaleIngredientAmount(ingredient.amount, yieldMultiplier),
    }));
    mutate(scaled);
  }

  function addServings() {
    setYieldMultiplier((prev) => roundHalf(prev + 0.5));
  }

  function removeServings() {
    setYieldMultiplier((prev) => Math.max(0.5, roundHalf(prev - 0.5)));
  }

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-start justify-between gap-3 px-5 pt-6 pb-3">
        <View className="flex-1 gap-0.5">
          <Text variant="heading">Add to groceries</Text>
          {data?.name ? (
            <Text variant="caption" tone="secondary" numberOfLines={2}>
              {data.name}
            </Text>
          ) : null}
        </View>
        <IconButton
          icon="X"
          size="sm"
          accessibilityLabel="Close"
          onPress={() => router.back()}
        />
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center justify-between gap-3 mb-4">
          {recipeYieldAmount ? (
            <View className="flex-row items-center gap-3">
              <IconButton
                size="sm"
                icon="Minus"
                disabled={yieldMultiplier <= 0.5}
                accessibilityLabel="Fewer servings"
                onPress={removeServings}
              />
              <Text variant="body" weight="bold">
                {formatScaledNumber(recipeYieldAmount * yieldMultiplier)} servings
              </Text>
              <IconButton
                size="sm"
                icon="Plus"
                accessibilityLabel="More servings"
                onPress={addServings}
              />
            </View>
          ) : (
            <View />
          )}

          {ingredients.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              onPress={toggleSelectAll}
              className="py-1.5"
            >
              <Text variant="caption" tone="accent" weight="bold">
                {allSelected ? "Clear all" : "Select all"}
              </Text>
            </Pressable>
          ) : null}
        </View>

        {ingredients.map((ingredient) => {
          const checked = !deselectedIds.has(ingredient.id);
          const label = formatGroceryLabel(ingredient, yieldMultiplier);

          return (
            <Pressable
              key={ingredient.id}
              haptic="selection"
              accessibilityRole="checkbox"
              accessibilityLabel={label}
              accessibilityState={{ checked }}
              onPress={() => toggleIngredient(ingredient.id)}
              className="flex-row items-center gap-3 min-h-[50px] py-3 border-b border-border"
            >
              <View
                className={cn(
                  "w-[22px] h-[22px] rounded-full items-center justify-center border-[1.5px]",
                  checked
                    ? "bg-primary border-primary"
                    : "bg-transparent border-muted",
                )}
              >
                {checked ? (
                  <Icon
                    name="Check"
                    size={14}
                    strokeWidth={2.5}
                    color={appTheme.colors.onPrimary}
                  />
                ) : null}
              </View>
              <Text
                variant="body"
                tone={checked ? "primary" : "secondary"}
                className="flex-1"
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View
        className="border-t border-border bg-background px-5 pt-3"
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
      >
        <Button
          label={`Add selected (${selectedCount})`}
          variant="primary"
          fullWidth
          loading={isLoading}
          disabled={selectedCount === 0 || isLoading}
          onPress={handleSave}
        />
      </View>
    </View>
  );
}

export default SelectGroceries;
