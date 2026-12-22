import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { View } from "react-native";

import Icon from "~/components/Icon";
import { Pressable } from "~/components/Pressable";
import Text from "~/components/Text";
import { formatRecipeTime } from "~/features/home/home.utils";
import type { Recipe } from "~/features/recipe/recipe.types";
import { formatRecipeYield } from "~/features/recipe/recipe.utils";

export type TonightsPickCardProps = {
  recipe: Recipe;
  isFavorite: boolean;
  onPress: () => void;
  onToggleFavorite: () => void;
};

const BADGE_BG = "#FFEAAB";
const BADGE_INK = "#27241E";
const HEART_ACTIVE = "#38704B";
const HEART_INACTIVE = "#37281F";

export function TonightsPickCard({
  recipe,
  isFavorite,
  onPress,
  onToggleFavorite,
}: TonightsPickCardProps) {
  const timeLabel = formatRecipeTime(recipe);
  const yieldLabel = formatRecipeYield(recipe.servings, recipe.yieldText);

  return (
    <View
      className="relative h-[224px] rounded-[23px] overflow-hidden bg-surface"
      style={{ borderCurve: "continuous" }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Tonight's pick: ${recipe.name}`}
        onPress={onPress}
        pressedOpacity={0.92}
        className="w-full h-full"
      >
        <Image
          source={recipe.images?.[0]}
          contentFit="cover"
          transition={200}
          style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
        />
        <LinearGradient
          colors={["rgba(23,14,4,0)", "rgba(23,14,4,0.48)", "rgba(22,14,5,0.92)"]}
          locations={[0.15, 0.5, 1]}
          style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
        />
        <View
          className="absolute top-[15px] left-[15px] flex-row items-center gap-1.5 rounded-full px-3 py-[7px]"
          style={{ backgroundColor: BADGE_BG }}
        >
          <Icon name="Sparkles" size={14} color={BADGE_INK} />
          <Text
            className="font-body-bold text-[13px] leading-4"
            style={{ color: BADGE_INK }}
          >
            Tonight’s pick
          </Text>
        </View>
        <View className="mt-auto p-[18px] pr-14 gap-1.5">
          <Text
            variant="heading"
            tone="inverse"
            numberOfLines={2}
            className="text-[29px] leading-[32px]"
          >
            {recipe.name}
          </Text>
          {timeLabel || yieldLabel ? (
            <View className="flex-row items-center flex-wrap gap-x-2 gap-y-1">
              {timeLabel ? (
                <View className="flex-row items-center gap-1">
                  <Icon name="Clock" size={14} color="#FFFFFF" />
                  <Text variant="caption" tone="inverse">
                    {timeLabel}
                  </Text>
                </View>
              ) : null}
              {timeLabel && yieldLabel ? (
                <Text variant="caption" tone="inverse">
                  ·
                </Text>
              ) : null}
              {yieldLabel ? (
                <View className="flex-row items-center gap-1">
                  <Icon name="UsersRound" size={14} color="#FFFFFF" />
                  <Text variant="caption" tone="inverse">
                    {yieldLabel}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </Pressable>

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
        className="absolute top-[13px] right-[13px] w-10 h-10 rounded-full items-center justify-center bg-[#FFFCF3]"
      >
        <Icon
          name="Heart"
          size={19}
          color={isFavorite ? HEART_ACTIVE : HEART_INACTIVE}
          fill={isFavorite ? HEART_ACTIVE : "none"}
        />
      </Pressable>
    </View>
  );
}

export default TonightsPickCard;
