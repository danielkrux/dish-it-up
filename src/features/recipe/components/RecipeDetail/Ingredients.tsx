import { View, type ViewProps } from "react-native";

import Text from "~/components/Text";
import type { RecipeUpdate } from "../../recipe.types";

function Ingredients({
  recipe,
  className,
  ...props
}: { recipe?: RecipeUpdate } & ViewProps) {
  const ingredients = recipe?.ingredients ?? [];
  if (!ingredients.length) return null;

  return (
    <View className={className} {...props}>
      <Text variant="heading" className="mb-3">
        Ingredients
      </Text>
      <View className="gap-2.5">
        {ingredients.map((ingredient, i) => {
          const quantity = [ingredient.amount, ingredient.unit]
            .filter(Boolean)
            .join(" ");

          return (
            <View
              key={`${ingredient.name}-${i}`}
              className="flex-row items-start gap-3"
            >
              <View className="w-1.5 h-1.5 rounded-full bg-accent mt-[9px]" />
              <Text variant="body" className="flex-1">
                {quantity ? (
                  <Text variant="body" weight="bold">
                    {quantity}{" "}
                  </Text>
                ) : null}
                {ingredient.name}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export default Ingredients;
