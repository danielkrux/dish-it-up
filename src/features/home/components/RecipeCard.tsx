import { Image } from "expo-image";
import { View } from "react-native";

import Icon from "~/components/Icon";
import { Pressable } from "~/components/Pressable";
import Text from "~/components/Text";
import { formatRecipeTime } from "~/features/home/home.utils";
import type { Recipe } from "~/features/recipe/recipe.types";
import { formatRecipeYield } from "~/features/recipe/recipe.utils";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { cn } from "~/utils/tailwind";
import type { RecipesLayout } from "../types";

export type RecipeCardProps = {
  recipe: Recipe;
  layout?: RecipesLayout;
  isFavorite?: boolean;
  selected?: boolean;
  onPress: () => void;
  onToggleFavorite?: () => void;
  testID?: string;
};

const HEART_LIGHT_ACTIVE = "#38704B";
const HEART_LIGHT_INACTIVE = "#37281F";

function RecipeThumb({
  imageUri,
  layout,
}: {
  imageUri?: string;
  layout: RecipesLayout;
}) {
  const appTheme = useAppTheme();
  const isGrid = layout === "grid";

  return (
    <View
      style={{ borderCurve: "continuous" }}
      className={cn(
        "overflow-hidden bg-surface items-center justify-center",
        isGrid ? "w-full h-[132px] rounded-[17px]" : "w-[76px] h-[76px] rounded-[16px]",
      )}
    >
      {imageUri ? (
        <Image
          source={imageUri}
          contentFit="cover"
          transition={150}
          style={{ width: "100%", height: "100%" }}
        />
      ) : (
        <Icon
          name="ChefHat"
          size={isGrid ? 32 : 26}
          color={appTheme.colors.accent}
        />
      )}
    </View>
  );
}

export function RecipeCard({
  recipe,
  layout = "grid",
  isFavorite = false,
  selected = false,
  onPress,
  onToggleFavorite,
  testID,
}: RecipeCardProps) {
  const appTheme = useAppTheme();
  const imageUri = recipe.images?.[0];
  const timeLabel = formatRecipeTime(recipe);
  const yieldLabel = formatRecipeYield(recipe.servings, recipe.yieldText);

  if (layout === "list") {
    return (
      <View
        testID={testID}
        className={cn(
          "flex-row items-center gap-3 border-b border-border py-3.5",
          selected && "bg-surface/60 rounded-2xl px-2 -mx-2 border-b-transparent",
        )}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={recipe.name}
          onPress={onPress}
          pressedOpacity={0.82}
          className="flex-1 flex-row items-center gap-3"
        >
          <RecipeThumb imageUri={imageUri} layout="list" />
          <View className="flex-1 gap-1.5">
            <Text
              variant="headline"
              className="font-display leading-[22px]"
              numberOfLines={2}
            >
              {recipe.name}
            </Text>
            {timeLabel || yieldLabel ? (
              <View className="flex-row items-center flex-wrap gap-x-1.5 gap-y-0.5">
                {timeLabel ? (
                  <View className="flex-row items-center gap-1">
                    <Icon name="Clock" size={14} color={appTheme.colors.muted} />
                    <Text variant="caption" tone="secondary">
                      {timeLabel}
                    </Text>
                  </View>
                ) : null}
                {timeLabel && yieldLabel ? (
                  <Text variant="caption" tone="secondary">
                    ·
                  </Text>
                ) : null}
                {yieldLabel ? (
                  <View className="flex-row items-center gap-1">
                    <Icon
                      name="UsersRound"
                      size={14}
                      color={appTheme.colors.muted}
                    />
                    <Text variant="caption" tone="secondary">
                      {yieldLabel}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
        </Pressable>

        {onToggleFavorite ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              isFavorite
                ? `Remove ${recipe.name} from favourites`
                : `Favourite ${recipe.name}`
            }
            accessibilityState={{ selected: isFavorite }}
            hitSlop={6}
            onPress={onToggleFavorite}
            className="w-9 h-9 rounded-full bg-surface items-center justify-center"
          >
            <Icon
              name="Heart"
              size={18}
              color={
                isFavorite ? appTheme.colors.accent : appTheme.colors.foreground
              }
              fill={isFavorite ? appTheme.colors.accent : "none"}
            />
          </Pressable>
        ) : null}
      </View>
    );
  }

  return (
    <View
      testID={testID}
      className={cn(
        "relative",
        selected && "rounded-[20px] bg-surface/70 p-1.5 -m-1.5",
      )}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={recipe.name}
        onPress={onPress}
        pressedOpacity={0.85}
        className="gap-2"
      >
        <RecipeThumb imageUri={imageUri} layout="grid" />
        <View className="gap-1">
          <Text
            variant="headline"
            className="font-display leading-[22px]"
            numberOfLines={2}
          >
            {recipe.name}
          </Text>
          {timeLabel ? (
            <View className="flex-row items-center gap-1">
              <Icon name="Clock" size={14} color={appTheme.colors.muted} />
              <Text variant="caption" tone="secondary">
                {timeLabel}
              </Text>
            </View>
          ) : null}
        </View>
      </Pressable>

      {onToggleFavorite ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            isFavorite
              ? `Remove ${recipe.name} from favourites`
              : `Favourite ${recipe.name}`
          }
          accessibilityState={{ selected: isFavorite }}
          hitSlop={6}
          onPress={onToggleFavorite}
          pressedOpacity={0.85}
          className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full items-center justify-center bg-[#FFFCF3]/95"
        >
          <Icon
            name="Heart"
            size={17}
            color={isFavorite ? HEART_LIGHT_ACTIVE : HEART_LIGHT_INACTIVE}
            fill={isFavorite ? HEART_LIGHT_ACTIVE : "none"}
          />
        </Pressable>
      ) : null}
    </View>
  );
}

export default RecipeCard;
