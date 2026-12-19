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
  const yieldValue =
    recipe?.yieldText?.trim() ||
    (recipe?.servings ? String(recipe.servings) : null);
  const timeValue = recipe?.totalTimeText?.trim() || null;

  if (!yieldValue && !timeValue) {
    return null;
  }

  return (
    <View
      className={cn(
        "p-5 flex-row rounded-2xl justify-evenly bg-acapulco-100 dark:bg-acapulco-600",
        className,
      )}
    >
      {yieldValue && (
        <View className="items-center">
          <Text className="text-acapulco-600 dark:text-acapulco-100 font-display text-2xl">
            {yieldValue}
          </Text>
          <Text
            type="body"
            className="text-acapulco-600 dark:text-acapulco-100 text-base"
          >
            Servings
          </Text>
        </View>
      )}
      {timeValue && (
        <View className="items-center">
          <Text className="text-acapulco-600 dark:text-acapulco-100 font-display text-2xl">
            {timeValue}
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
