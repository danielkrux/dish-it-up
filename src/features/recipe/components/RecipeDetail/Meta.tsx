import { View } from "react-native";

import Icon from "~/components/Icon";
import { Pressable } from "~/components/Pressable";
import Text from "~/components/Text";
import { formatRecipeTime } from "~/features/home/home.utils";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { cn } from "~/utils/tailwind";
import type { RecipeUpdate } from "../../recipe.types";
import { formatRecipeYield } from "../../recipe.utils";

function Meta({
  recipe,
  onPressRating,
  className,
}: {
  recipe?: RecipeUpdate;
  onPressRating?: () => void;
  className?: string;
}) {
  const appTheme = useAppTheme();
  const timeValue = formatRecipeTime({
    totalTimeText: recipe?.totalTimeText ?? null,
    totalTimeMinutes: recipe?.totalTimeMinutes ?? null,
  });
  const yieldValue = formatRecipeYield(recipe?.servings, recipe?.yieldText);
  const ratingValue =
    typeof recipe?.rating === "number" && recipe.rating > 0
      ? recipe.rating
      : null;

  if (!timeValue && !yieldValue && !ratingValue) {
    return null;
  }

  const items: Array<{ key: string; node: React.ReactNode }> = [];

  if (timeValue) {
    items.push({
      key: "time",
      node: (
        <View className="flex-row items-center gap-1.5">
          <Icon name="Clock" size={16} color={appTheme.colors.muted} />
          <Text variant="caption" tone="secondary">
            {timeValue}
          </Text>
        </View>
      ),
    });
  }

  if (yieldValue) {
    items.push({
      key: "yield",
      node: (
        <View className="flex-row items-center gap-1.5">
          <Icon name="UsersRound" size={16} color={appTheme.colors.muted} />
          <Text variant="caption" tone="secondary">
            {yieldValue}
          </Text>
        </View>
      ),
    });
  }

  if (ratingValue) {
    const content = (
      <View className="flex-row items-center gap-1">
        <Icon
          name="Star"
          size={15}
          color={appTheme.colors.accent}
          fill={appTheme.colors.accent}
        />
        <Text variant="caption" tone="secondary">
          {ratingValue}/5
        </Text>
      </View>
    );

    items.push({
      key: "rating",
      node: onPressRating ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Rated ${ratingValue} out of 5. Tap to update rating.`}
          onPress={onPressRating}
        >
          {content}
        </Pressable>
      ) : (
        content
      ),
    });
  }

  return (
    <View
      className={cn(
        "flex-row flex-wrap items-center gap-x-2 gap-y-1",
        className,
      )}
    >
      {items.map((item, index) => (
        <View key={item.key} className="flex-row items-center gap-2">
          {index > 0 ? (
            <Text variant="caption" tone="secondary">
              ·
            </Text>
          ) : null}
          {item.node}
        </View>
      ))}
    </View>
  );
}

export default Meta;
