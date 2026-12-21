import { useQuery } from "@tanstack/react-query";
import {
  Stack,
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from "expo-router";
import { useIncomingShare } from "expo-sharing";
import { useCallback, useEffect } from "react";
import { Platform, View } from "react-native";

import Button from "~/components/Button";
import Icon from "~/components/Icon";
import Text from "~/components/Text";
import RecipeList from "~/features/home/components/RecipeList";
import SearchAndFilter from "~/features/home/components/SearchAndFilter";
import { DEFAULT_FILTER } from "~/features/home/home.constants";
import { filterRecipesByCategory } from "~/features/home/home.utils";
import useSortRecipes from "~/features/home/hooks/useSortRecipes";
import type { HomeSearchParams } from "~/features/home/types";
import recipeKeys from "~/features/recipe/recipe.queryKeys";
import { getRecipes, getRecipesCount } from "~/features/recipe/recipe.service";
import type { Recipe } from "~/features/recipe/recipe.types";
import { useRefreshOnFocus } from "~/hooks/useRefreshOnFocus";

export default function Home() {
  const { sharedPayloads, clearSharedPayloads } = useIncomingShare();
  const router = useRouter();
  const { q, c, s } = useLocalSearchParams<HomeSearchParams>();
  const query = q;
  const sortBy = s;
  const { sortOptions, handleSort, isSelected } = useSortRecipes();

  const { data: count } = useQuery(recipeKeys.count, getRecipesCount);

  const { data, refetch, isLoading } = useQuery(
    recipeKeys.list(query, sortBy),
    () => getRecipes(query, sortBy),
    {
      keepPreviousData: true,
      select: useCallback(
        (data: Recipe[]) => filterRecipesByCategory(data, c),
        [c],
      ),
    },
  );

  useRefreshOnFocus(refetch);

  useEffect(() => {
    const urlPayload = sharedPayloads.find((p) => p.shareType === "url");
    if (urlPayload?.value) {
      console.log(sharedPayloads);
      router.navigate(`/recipes/add/${encodeURIComponent(urlPayload.value)}`);
      clearSharedPayloads();
    }
  }, [router, sharedPayloads, clearSharedPayloads]);

  useFocusEffect(
    useCallback(() => {
      if (!data?.length) return;
      router.setParams({
        recipe: data?.[0].id.toString(),
      });
    }, [data]),
  );

  if (!count && !isLoading) {
    return (
      <View className="flex-1">
        <View className="bg-gray-100 dark:bg-gray-900 rounded-lg mx-3 p-10 py-12 mt-12 items-center">
          <Icon name="BookDashed" size={64} />
          <Text type="header" size="l" className="text-center mt-5 mb-2">
            You have not added any recipes yet.
          </Text>
          <Text className="text-center">
            {Platform.OS === "web"
              ? "Add a recipe with the button below!"
              : "Add a recipe with the button below or open recipe in a browser and share it to Dish It Up!"}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Menu
          icon="arrow.up.arrow.down"
          title="Sort"
          accessibilityLabel="Sort recipes"
        >
          {sortOptions.map((option) => (
            <Stack.Toolbar.MenuAction
              key={option.value}
              isOn={isSelected(option)}
              onPress={() => handleSort(option.value)}
            >
              {option.label}
            </Stack.Toolbar.MenuAction>
          ))}
        </Stack.Toolbar.Menu>
        <Stack.Toolbar.Button
          icon="plus"
          onPress={() => router.push("/recipes/add")}
        />
      </Stack.Toolbar>
      <RecipeList
        data={data}
        isLoading={isLoading}
        ListHeaderComponent={
          <SearchAndFilter contentPaddingHorizontal={12} className="pt-2 pb-1" />
        }
        ListEmptyComponent={
          !isLoading && data?.length === 0 ? (
            <View className="items-center pt-10 px-6 gap-2">
              <Text type="header" size="l" className="text-center">
                No recipes found
              </Text>
              <Button
                variant="ghost"
                className="self-center"
                onPress={() =>
                  router.setParams({ q: undefined, c: DEFAULT_FILTER })
                }
              >
                Clear filters
              </Button>
            </View>
          ) : undefined
        }
      />
    </>
  );
}
