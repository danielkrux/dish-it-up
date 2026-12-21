import { useMemo } from "react";
import { View } from "react-native";

import Icon from "~/components/Icon";
import { Pressable } from "~/components/Pressable";
import Text from "~/components/Text";
import type { Ingredient } from "~/features/recipe/recipe.types";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { cn } from "~/utils/tailwind";
import {
  type CookIngredient,
  matchStepIngredientsDeterministic,
} from "../utils";

export function getMatchedIngredients(
  instruction: string,
  ingredients: CookIngredient[] | undefined,
) {
  if (!ingredients) return [];
  const { ingredientIds } = matchStepIngredientsDeterministic(
    instruction,
    ingredients,
  );
  const idSet = new Set(ingredientIds);
  return ingredients.filter((ingredient) => idSet.has(ingredient.id));
}

export type IngredientsListProps = {
  currentInstruction: string;
  ingredients?: Ingredient[];
  matchedIngredientIds?: string[];
  completedIds: ReadonlySet<string>;
  onToggleIngredient: (id: string) => void;
  expanded: boolean;
  onToggleExpanded: () => void;
  showToggle?: boolean;
  className?: string;
};

function IngredientCheckRow({
  ingredient,
  checked,
  highlighted,
  bordered,
  onToggle,
}: {
  ingredient: Ingredient;
  checked: boolean;
  highlighted: boolean;
  bordered: boolean;
  onToggle: () => void;
}) {
  const appTheme = useAppTheme();
  const label = [ingredient.amount, ingredient.unit, ingredient.name]
    .filter(Boolean)
    .join(" ");

  return (
    <Pressable
      haptic="selection"
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      onPress={onToggle}
      className={cn(
        "min-h-[49px] py-2 flex-row items-center gap-3",
        bordered && "border-t border-border",
      )}
    >
      <View
        className={cn(
          "w-[22px] h-[22px] rounded-full items-center justify-center border-[1.5px]",
          highlighted
            ? checked
              ? "bg-highlight-foreground border-highlight-foreground"
              : "bg-transparent border-highlight-foreground"
            : checked
              ? "bg-accent border-accent"
              : "bg-transparent border-muted",
        )}
      >
        {checked ? (
          <Icon
            name="Check"
            size={14}
            strokeWidth={2.5}
            color={
              highlighted
                ? appTheme.colors.highlightSurface
                : appTheme.colors.background
            }
          />
        ) : null}
      </View>
      <Text
        variant="body"
        weight={highlighted && !checked ? "bold" : "regular"}
        tone={checked ? "muted" : "primary"}
        className={cn("flex-1", checked && "line-through")}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function IngredientsList({
  currentInstruction,
  ingredients = [],
  matchedIngredientIds,
  completedIds,
  onToggleIngredient,
  expanded,
  onToggleExpanded,
  showToggle = true,
  className,
}: IngredientsListProps) {
  const appTheme = useAppTheme();

  const matchedIdSet = useMemo(() => {
    if (matchedIngredientIds !== undefined) {
      return new Set(matchedIngredientIds);
    }
    const { ingredientIds } = matchStepIngredientsDeterministic(
      currentInstruction,
      ingredients,
    );
    return new Set(ingredientIds);
  }, [currentInstruction, ingredients, matchedIngredientIds]);

  const { matched, unmatched } = useMemo(() => {
    const matchedItems: Ingredient[] = [];
    const unmatchedItems: Ingredient[] = [];
    for (const item of ingredients) {
      if (matchedIdSet.has(item.id)) {
        matchedItems.push(item);
      } else {
        unmatchedItems.push(item);
      }
    }
    return { matched: matchedItems, unmatched: unmatchedItems };
  }, [ingredients, matchedIdSet]);

  if (!ingredients.length) return null;

  const shouldShowOthers = expanded || matched.length === 0;

  return (
    <View className={className}>
      {matched.length > 0 ? (
        <View
          style={{ borderCurve: "continuous" }}
          className="rounded-[19px] bg-highlight-surface px-4 pt-4 pb-2"
        >
          <Text variant="subheading" tone="highlight" className="mb-1">
            This step
          </Text>
          {matched.map((item) => (
            <IngredientCheckRow
              key={item.id}
              ingredient={item}
              checked={completedIds.has(item.id)}
              highlighted
              bordered={false}
              onToggle={() => onToggleIngredient(item.id)}
            />
          ))}
        </View>
      ) : null}

      {matched.length > 0 && unmatched.length > 0 && showToggle ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          onPress={onToggleExpanded}
          className="min-h-[48px] flex-row items-center justify-between mt-3"
        >
          <Text variant="body" weight="bold" tone="secondary">
            All ingredients ({ingredients.length})
          </Text>
          <View
            style={{
              transform: [{ rotate: expanded ? "90deg" : "0deg" }],
            }}
          >
            <Icon
              name="ChevronRight"
              size={18}
              color={appTheme.colors.muted}
            />
          </View>
        </Pressable>
      ) : null}

      {shouldShowOthers && unmatched.length > 0 ? (
        <View className={cn(matched.length === 0 ? "mt-0" : "mt-1")}>
          {matched.length === 0 ? (
            <Text variant="subheading" className="mb-2">
              All ingredients
            </Text>
          ) : null}
          {unmatched.map((item, index) => (
            <IngredientCheckRow
              key={item.id}
              ingredient={item}
              checked={completedIds.has(item.id)}
              highlighted={false}
              bordered={matched.length > 0 || index > 0}
              onToggle={() => onToggleIngredient(item.id)}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

export default IngredientsList;
