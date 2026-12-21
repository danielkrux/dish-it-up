import { useLocalSearchParams, useRouter } from "expo-router";
import type React from "react";
import { useCallback } from "react";
import { FlatList, type ListRenderItemInfo, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

import Text from "~/components/Text";
import type { Recipe } from "~/features/recipe/recipe.types";
import { isTablet } from "~/theme";
import type { HomeSearchParams, RecipesLayout } from "../types";
import { RecipeCard } from "./RecipeCard";
import { TonightsPickCard } from "./TonightsPickCard";

const extractKey = (item: Recipe) => item.id.toString();

const skeletonData = Array.from({ length: 6 }).map((_, i) => ({
  id: `skeleton-${i}`,
})) as unknown as Recipe[];

export type RecipeListProps = {
  data: Recipe[] | undefined;
  isLoading: boolean;
  layout?: RecipesLayout;
  featuredRecipe?: Recipe | null;
  isFavorite?: (recipeId: string) => boolean;
  onToggleFavorite?: (recipeId: string) => void;
  sectionTitle?: string;
  layoutControl?: React.ReactNode;
  ListHeaderTop?: React.ReactNode;
  ListHeaderComponent?: React.JSX.Element;
  ListEmptyComponent?: React.JSX.Element;
};

function RecipeList({
  data,
  isLoading,
  layout = "grid",
  featuredRecipe = null,
  isFavorite,
  onToggleFavorite,
  sectionTitle,
  layoutControl,
  ListHeaderTop,
  ListHeaderComponent,
  ListEmptyComponent,
}: RecipeListProps) {
  const router = useRouter();
  const searchParams = useLocalSearchParams<HomeSearchParams>();
  const isGrid = layout === "grid";

  const openRecipe = useCallback(
    (recipeId: string) => {
      if (isTablet) {
        router.navigate({
          pathname: "/",
          params: {
            ...searchParams,
            recipe: String(recipeId),
          } satisfies HomeSearchParams,
        });
      } else {
        router.navigate(`/recipes/${recipeId}/`);
      }
    },
    [router, searchParams],
  );

  const renderItem = useCallback(
    ({ item, index }: ListRenderItemInfo<Recipe>) => {
      if (isLoading) {
        return (
          <Animated.View
            entering={FadeIn}
            exiting={FadeOut}
            style={isGrid ? { flex: 1, maxWidth: "50%" } : undefined}
          >
            {isGrid ? (
              <View className="gap-2">
                <View
                  style={{ borderCurve: "continuous" }}
                  className="h-[132px] rounded-[17px] bg-surface"
                />
                <View className="h-4 w-4/5 rounded-md bg-surface" />
                <View className="h-3.5 w-1/2 rounded-md bg-surface" />
              </View>
            ) : (
              <View className="flex-row items-center gap-3 py-3.5 border-b border-border">
                <View
                  style={{ borderCurve: "continuous" }}
                  className="w-[76px] h-[76px] rounded-[16px] bg-surface"
                />
                <View className="flex-1 gap-2">
                  <View className="h-4 w-3/4 rounded-md bg-surface" />
                  <View className="h-3.5 w-1/2 rounded-md bg-surface" />
                </View>
              </View>
            )}
          </Animated.View>
        );
      }

      const selected = isTablet && searchParams.recipe === item.id;

      return (
        <Animated.View
          entering={FadeIn}
          exiting={FadeOut}
          style={isGrid ? { flex: 1, maxWidth: "50%" } : undefined}
        >
          <RecipeCard
            testID={`recipe-card-${index}`}
            recipe={item}
            layout={layout}
            selected={selected}
            isFavorite={isFavorite ? isFavorite(item.id) : false}
            onPress={() => openRecipe(item.id)}
            onToggleFavorite={
              onToggleFavorite ? () => onToggleFavorite(item.id) : undefined
            }
          />
        </Animated.View>
      );
    },
    [
      isFavorite,
      isGrid,
      isLoading,
      layout,
      onToggleFavorite,
      openRecipe,
      searchParams.recipe,
    ],
  );

  const headerContent = (
    <View className="gap-4 pb-3">
      {ListHeaderTop ?? ListHeaderComponent}
      {isLoading ? (
        <View
          style={{ borderCurve: "continuous" }}
          className="h-[224px] rounded-[23px] bg-surface"
        />
      ) : featuredRecipe ? (
        <TonightsPickCard
          recipe={featuredRecipe}
          isFavorite={isFavorite ? isFavorite(featuredRecipe.id) : false}
          onPress={() => openRecipe(featuredRecipe.id)}
          onToggleFavorite={() => onToggleFavorite?.(featuredRecipe.id)}
        />
      ) : null}
      {sectionTitle || layoutControl ? (
        <View className="flex-row items-center justify-between gap-3 pt-1">
          {sectionTitle ? (
            <Text variant="heading" className="flex-1" numberOfLines={1}>
              {sectionTitle}
            </Text>
          ) : (
            <View className="flex-1" />
          )}
          {layoutControl}
        </View>
      ) : null}
    </View>
  );

  return (
    <FlatList
      key={layout}
      numColumns={isGrid ? 2 : 1}
      columnWrapperStyle={isGrid ? { gap: 13 } : undefined}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      testID="recipe-list"
      data={isLoading ? skeletonData : (data ?? [])}
      renderItem={renderItem}
      keyExtractor={extractKey}
      ListHeaderComponent={headerContent}
      ListEmptyComponent={ListEmptyComponent}
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingTop: 8,
        paddingBottom: 112,
        rowGap: isGrid ? 20 : 0,
      }}
      className="bg-background"
    />
  );
}

export default RecipeList;
