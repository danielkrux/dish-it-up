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
  mergeIngredientsForGroceries,
} from "~/features/grocery-list/groceryList.utils";
import useCreateGroceryListItem from "~/features/grocery-list/hooks/useCreateGroceryListItem";
import useFetchRecipes from "~/features/recipe/hooks/useFetchRecipes";
import useSafeAreaInsets from "~/hooks/useSafeAreaInsets";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { cn } from "~/utils/tailwind";

function GroceryList() {
  const router = useRouter();
  const appTheme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { ids } = useLocalSearchParams<{ ids: string }>();
  const idsArray = ids
    ?.split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  const { data: recipes = [] } = useFetchRecipes(idsArray);

  const [deselectedIds, setDeselectedIds] = useState<Set<string>>(
    () => new Set(),
  );

  const allIngredients = recipes.flatMap((recipe) => recipe.ingredients ?? []);
  const selectedIngredients = allIngredients.filter(
    (item) => !deselectedIds.has(item.id),
  );
  const selectedCount = selectedIngredients.length;

  const { mutate, isLoading } = useCreateGroceryListItem({
    onSuccess: () => router.back(),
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

  function handleSave() {
    mutate(mergeIngredientsForGroceries(selectedIngredients));
  }

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-start justify-between gap-3 px-5 pt-6 pb-3">
        <View className="flex-1 gap-0.5">
          <Text variant="heading">Add to groceries</Text>
          <Text variant="caption" tone="secondary">
            {recipes.length} planned recipe{recipes.length === 1 ? "" : "s"}
          </Text>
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
        {recipes.map((recipe) => (
          <View className="mb-6" key={recipe.id}>
            <Text variant="subheading" className="mb-2">
              {recipe.name}
            </Text>
            {recipe.ingredients?.map((ingredient) => {
              const checked = !deselectedIds.has(ingredient.id);
              const label = formatGroceryLabel(ingredient);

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
          </View>
        ))}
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

export default GroceryList;
