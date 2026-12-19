import { BottomSheetFlatList } from "@gorhom/bottom-sheet";
import React, { useCallback, useMemo, useState } from "react";
import { FlatList, type ListRenderItemInfo, View } from "react-native";
import type { SharedValue } from "react-native-reanimated";

import BottomSheet from "~/components/BottomSheet";
import Check from "~/components/Check";
import Text from "~/components/Text";
import type { Ingredient } from "~/features/recipe/recipe.types";
import { isTablet, SCREEN_HEIGHT } from "~/theme";
import { cn } from "~/utils/tailwind";
import {
  type CookIngredient,
  matchStepIngredientsDeterministic,
} from "../utils";

export function getMatchedIngredients(
  instruction: string,
  ingredients: CookIngredient[] | undefined
) {
  if (!ingredients) return [];
  const { ingredientIds } = matchStepIngredientsDeterministic(
    instruction,
    ingredients
  );
  const idSet = new Set(ingredientIds);
  return ingredients.filter((ingredient) => idSet.has(ingredient.id));
}

export type IngredientsSheetProps = {
  position: SharedValue<number>;
  currentInstruction: string;
  ingredients?: Ingredient[];
  matchedIngredientIds?: number[];
  className?: string;
};

function keyExtractor(item: Ingredient) {
  return String(item.id);
}

function IngredientsList({
  position,
  currentInstruction,
  ingredients,
  matchedIngredientIds,
  className,
}: IngredientsSheetProps) {
  const [completeIngredientIds, setCompleteIngredientIds] = useState<number[]>(
    []
  );

  const matchedIdSet = useMemo(() => {
    if (matchedIngredientIds !== undefined) {
      return new Set(matchedIngredientIds);
    }
    const { ingredientIds } = matchStepIngredientsDeterministic(
      currentInstruction,
      ingredients
    );
    return new Set(ingredientIds);
  }, [currentInstruction, ingredients, matchedIngredientIds]);

  const snapPoints = useMemo(
    () => [SCREEN_HEIGHT * 0.35, SCREEN_HEIGHT * 0.85],
    []
  );

  const toggleIngredient = useCallback((id: number) => {
    setCompleteIngredientIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  }, []);

  const sortedIngredients = useMemo(() => {
    if (!ingredients) return [];
    const matched = ingredients.filter((item) => matchedIdSet.has(item.id));
    const unmatched = ingredients.filter((item) => !matchedIdSet.has(item.id));
    return [...matched, ...unmatched];
  }, [ingredients, matchedIdSet]);

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<Ingredient>) => {
      const isComplete = completeIngredientIds.includes(item.id);
      const isMatched = matchedIdSet.has(item.id);

      return (
        <View className="flex-row justify-between items-center mx-4 mb-4 gap-4">
          <Check
            onPress={() => toggleIngredient(item.id)}
            selected={isComplete}
          />
          <Text
            className={cn(
              "font-body text-lg flex-1 text-gray-700 dark:text-gray-200",
              {
                "font-body-bold text-gray-950 dark:text-white": isMatched,
                "line-through text-gray-300 dark:text-gray-600": isComplete,
              }
            )}
          >
            {[item.amount, item.unit, item.name].filter(Boolean).join(" ")}
          </Text>
        </View>
      );
    },
    [completeIngredientIds, matchedIdSet, toggleIngredient]
  );

  const header = (
    <Text className="font-display text-2xl mx-4 mt-3 mb-4">
      All Ingredients
    </Text>
  );

  if (isTablet) {
    return (
      <View
        className={cn("bg-gray-100 dark:bg-gray-900 flex-1", className)}
      >
        {header}
        <FlatList
          data={sortedIngredients}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 100 }}
        />
      </View>
    );
  }

  return (
    <BottomSheet
      index={0}
      snapPoints={snapPoints}
      enableDynamicSizing={false}
      handleClassName="bg-gray-100 dark:bg-gray-900 rounded-t-2xl"
      handleIndicatorClassName="bg-gray-200 dark:bg-gray-600"
      backgroundClassName="bg-gray-100 dark:bg-gray-900 rounded-t-2xl"
      animatedPosition={position}
    >
      <View className="bg-gray-100 dark:bg-gray-900 flex-1">
        {header}
        <BottomSheetFlatList
          data={sortedIngredients}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 100 }}
        />
      </View>
    </BottomSheet>
  );
}

export default IngredientsList;
