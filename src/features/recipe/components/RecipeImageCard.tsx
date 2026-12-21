import { Image } from "expo-image";
import { useLocalSearchParams } from "expo-router";
import { TouchableOpacity, View } from "react-native";

import Text from "~/components/Text";
import type { HomeSearchParams } from "~/features/home/types";
import { isTablet } from "~/theme";
import { cn } from "~/utils/tailwind";
import type { Recipe } from "../recipe.types";
import { formatRecipeYield } from "../recipe.utils";

export type RecipeImageCardProps = {
  recipe?: Recipe;
  onPress?: () => void;
  classsName?: string;
};

export default function RecipeImageCard({
  recipe,
  onPress,
  classsName,
}: RecipeImageCardProps) {
  const { recipe: recipeId } = useLocalSearchParams<HomeSearchParams>();

  const selected = isTablet && recipeId === recipe?.id;
  const yieldLabel = formatRecipeYield(recipe?.servings, recipe?.yieldText);
  const metaText = [recipe?.totalTimeText, yieldLabel]
    .filter(Boolean)
    .join(" | ");

  return (
    <TouchableOpacity
      className={cn(
        "p-0 md:px-2 md:py-2 rounded-2xl flex-row bg-white dark:bg-gray-950 md:rounded-3xl",
        classsName,
        {
          "bg-gray-100 dark:bg-gray-800": selected,
        },
      )}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Image
        className="w-24 h-full md:w-32 rounded-2xl mr-4 min-h-[96px] md:min-h[128px] bg-primary"
        source={recipe?.images?.[0]}
        placeholder="L086]0pHfQpHu2fQfQfQfQfQfQfQ"
      />
      <View className="flex-1 p-2 pl-0">
        <Text
          className="text-xl mb-1 leading-5 md:text-xl"
          numberOfLines={2}
          type="header"
        >
          {recipe?.name}
        </Text>
        {metaText ? (
          <Text className="text-xs text-gray-400 dark:text-gray-300 mb-1">
            {metaText}
          </Text>
        ) : null}
        <Text
          className="text-sm lg:text-xs leading-5 text-gray-600 dark:text-gray-200 max-w-md"
          numberOfLines={isTablet ? 3 : 2}
        >
          {recipe?.description}
        </Text>
      </View>
    </TouchableOpacity>
  );
}
