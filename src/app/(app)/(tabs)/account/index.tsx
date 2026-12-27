import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { Stack, useRouter } from "expo-router";
import { useMemo } from "react";
import { ScrollView, View } from "react-native";

import Icon from "~/components/Icon";
import { Pressable } from "~/components/Pressable";
import Text from "~/components/Text";
import { CATEGORIES_QUERY_KEY } from "~/features/app/app.constants";
import { RecipeCard } from "~/features/home/components/RecipeCard";
import { useFavoriteRecipes } from "~/features/home/hooks/useFavoriteRecipes";
import recipeKeys from "~/features/recipe/recipe.queryKeys";
import {
  getCategories,
  getLastMadeRecipes,
  getRecipes,
  getRecipesCount,
} from "~/features/recipe/recipe.service";
import useAuth from "~/hooks/useAuth";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { formatDistanceToNowInDays } from "~/utils/date";

function Account() {
  const router = useRouter();
  const appTheme = useAppTheme();
  const { session } = useAuth();
  const favorites = useFavoriteRecipes();

  const { data: recipeCount } = useQuery(recipeKeys.count, getRecipesCount);
  const { data: categories = [] } = useQuery(
    [CATEGORIES_QUERY_KEY],
    getCategories,
  );
  const { data: allRecipes = [] } = useQuery(
    recipeKeys.list(undefined, "created_at:desc"),
    () => getRecipes(undefined, "created_at:desc"),
  );
  const { data: lastMade = [] } = useQuery(
    recipeKeys.lastMade(),
    getLastMadeRecipes,
  );

  const favoriteRecipes = useMemo(
    () => allRecipes.filter((recipe) => favorites.favoriteIds.has(recipe.id)),
    [allRecipes, favorites.favoriteIds],
  );

  const totalRecipes = recipeCount ?? allRecipes.length;

  return (
    <View className="flex-1 bg-background">
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          icon="gearshape"
          accessibilityLabel="Settings"
          onPress={() => router.push("/settings")}
        />
      </Stack.Toolbar>

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        className="flex-1 bg-background"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: 112,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{ borderCurve: "continuous" }}
          className="flex-row items-center gap-3.5 rounded-[20px] bg-surface p-[18px] mb-7"
        >
          <View className="w-12 h-12 rounded-full bg-background/70 items-center justify-center">
            <Icon name="UserRound" size={24} color={appTheme.colors.accent} />
          </View>
          <View className="flex-1 gap-0.5">
            <Text variant="headline" numberOfLines={1}>
              {session?.user.name?.trim() || "My cookbook"}
            </Text>
            {session?.user.email ? (
              <Text variant="caption" tone="secondary" numberOfLines={1}>
                {session.user.email}
              </Text>
            ) : null}
            <Text variant="caption" tone="secondary">
              {totalRecipes} recipe{totalRecipes === 1 ? "" : "s"} ·{" "}
              {categories.length} categor{categories.length === 1 ? "y" : "ies"}
            </Text>
          </View>
        </View>

        <Text variant="heading" className="mb-3">
          Favourites
        </Text>
        {favoriteRecipes.length > 0 ? (
          <View className="flex-row flex-wrap" style={{ gap: 13 }}>
            {favoriteRecipes.map((recipe) => (
              <View key={recipe.id} style={{ width: "47.8%" }}>
                <RecipeCard
                  recipe={recipe}
                  layout="grid"
                  isFavorite
                  onPress={() => router.push(`/recipes/${recipe.id}/`)}
                  onToggleFavorite={() => favorites.toggleFavorite(recipe.id)}
                />
              </View>
            ))}
          </View>
        ) : (
          <Text variant="body" tone="secondary">
            Tap the heart on a recipe to save it here.
          </Text>
        )}

        <Text variant="heading" className="mt-8 mb-2">
          Last made
        </Text>
        {lastMade.length > 0 ? (
          <View>
            {lastMade.map((recipe) => {
              const imageUri = recipe.images?.[0];
              return (
                <Pressable
                  key={recipe.id}
                  accessibilityRole="button"
                  accessibilityLabel={recipe.name}
                  onPress={() => router.push(`/recipes/${recipe.id}/`)}
                  className="flex-row items-center gap-3 py-3.5 border-b border-border"
                >
                  <View
                    style={{ borderCurve: "continuous" }}
                    className="w-16 h-16 rounded-2xl overflow-hidden bg-surface items-center justify-center"
                  >
                    {imageUri ? (
                      <Image
                        source={imageUri}
                        contentFit="cover"
                        style={{ width: "100%", height: "100%" }}
                      />
                    ) : (
                      <Icon
                        name="ChefHat"
                        size={24}
                        color={appTheme.colors.accent}
                      />
                    )}
                  </View>
                  <View className="flex-1 gap-1">
                    <Text
                      variant="headline"
                      className="font-display leading-[22px]"
                      numberOfLines={2}
                    >
                      {recipe.name}
                    </Text>
                    {recipe.lastCookedAt ? (
                      <Text variant="caption" tone="secondary">
                        {formatDistanceToNowInDays(
                          new Date(recipe.lastCookedAt),
                        )}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <Text variant="body" tone="secondary">
            You haven’t logged any recipes yet.
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

export default Account;
