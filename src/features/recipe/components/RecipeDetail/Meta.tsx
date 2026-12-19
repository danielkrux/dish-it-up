import { View } from "react-native";

import Text from "~/components/Text";
import { cn } from "~/utils/tailwind";
import type { RecipeUpdate } from "../../recipe.types";

function Meta({
  recipe,
  className,
}: {
  recipe?: RecipeUpdate;
  className?: string;
}) {
  const hasYield = Boolean(recipe?.recipe_yield?.trim());
  const hasTime = Boolean(recipe?.total_time?.trim());

  if (!hasYield && !hasTime) {
    return null;
  }

  return (
    <View
      className={cn(
        "p-5 flex-row rounded-2xl justify-evenly bg-acapulco-100 dark:bg-acapulco-600",
        className
      )}
    >
      {hasYield && (
        <View className="items-center">
          <Text className="text-acapulco-600 dark:text-acapulco-100 font-display text-2xl">
            {recipe?.recipe_yield}
          </Text>
          <Text
            type="body"
            className="text-acapulco-600 dark:text-acapulco-100 text-base"
          >
            Servings
          </Text>
        </View>
      )}
      {hasTime && (
        <View className="items-center">
          <Text className="text-acapulco-600 dark:text-acapulco-100 font-display text-2xl">
            {recipe?.total_time}
          </Text>
          <Text
            type="body"
            className="text-acapulco-600 dark:text-acapulco-100 text-base"
          >
            Total Time
          </Text>
        </View>
      )}
    </View>
  );
}

export default Meta;
