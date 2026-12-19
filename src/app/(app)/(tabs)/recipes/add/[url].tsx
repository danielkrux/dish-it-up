import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";

import { Image } from "expo-image";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StatusBar,
  View,
} from "react-native";

import BlurButton from "~/components/BlurButton";
import Button from "~/components/Button";
import ChipList from "~/components/ChipList";
import Icon from "~/components/Icon";
import Text from "~/components/Text";
import Ingredients from "~/features/recipe/components/RecipeDetail/Ingredients";
import Instructions from "~/features/recipe/components/RecipeDetail/Instructions";
import Meta from "~/features/recipe/components/RecipeDetail/Meta";
import useCreateRecipe from "~/features/recipe/hooks/useCreateRecipe";
import useFetchCategories from "~/features/recipe/hooks/useFetchCategories";
import { parseRecipe } from "~/features/recipe/recipe.service";
import theme from "~/theme";
import { isValidUrl } from "~/utils/url";
import { getAppleAIAvailability } from "../../../../../../modules/dish-ai";

export default function AddRecipeConfirmScreen() {
  const { mutate } = useCreateRecipe();
  const { url } = useLocalSearchParams<{ url: string }>();
  const statusBarHeight = StatusBar.currentHeight;
  const [categoryOverrides, setCategoryOverrides] = useState<
    Record<string, boolean>
  >({});

  const router = useRouter();
  const urlValid = isValidUrl(url);
  const categoriesQuery = useFetchCategories();
  const aiAvailability = getAppleAIAvailability();

  const { data, error, isError, isLoading } = useQuery(
    ["parse-recipe", url],
    ({ signal }) => parseRecipe(url, signal),
    {
      enabled: urlValid,
      retry: false,
    },
  );

  const suggestedCategoryIds = useMemo(() => {
    const ids = new Set<string>();
    for (const category of data?.categories ?? []) {
      if (category.id !== undefined) {
        ids.add(String(category.id));
      }
    }
    return ids;
  }, [data?.categories]);

  const availableCategories = useMemo(() => {
    const byId = new Map<string, { id: string; name: string }>();
    for (const category of categoriesQuery.data ?? []) {
      byId.set(category.id, { id: category.id, name: category.name });
    }
    for (const category of data?.categories ?? []) {
      if (category.id !== undefined && category.name && !byId.has(category.id)) {
        byId.set(category.id, { id: category.id, name: category.name });
      }
    }
    return Array.from(byId.values());
  }, [categoriesQuery.data, data?.categories]);

  const selectedCategoryIds = useMemo(() => {
    const selected: string[] = [];
    for (const category of availableCategories) {
      const id = String(category.id);
      const isSelected =
        id in categoryOverrides
          ? categoryOverrides[id]
          : suggestedCategoryIds.has(id);
      if (isSelected) {
        selected.push(id);
      }
    }
    return selected;
  }, [availableCategories, categoryOverrides, suggestedCategoryIds]);

  function toggleCategory(value: string) {
    setCategoryOverrides((prev) => {
      const currentlySelected =
        value in prev ? prev[value] : suggestedCategoryIds.has(value);
      return {
        ...prev,
        [value]: !currentlySelected,
      };
    });
  }

  function handleAddRecipe() {
    if (!data) return;
    const selectedIdSet = new Set(selectedCategoryIds);
    const selectedCategories = availableCategories.filter((category) =>
      selectedIdSet.has(String(category.id)),
    );
    mutate({
      ...data,
      categories: selectedCategories,
    });
  }

  if (!urlValid || isError) {
    return (
      <View className="flex-1 justify-center items-center max-w-xl mx-auto w-full h-screen">
        <Icon name="CircleAlert" size={48} />
        <Text className="mb-6 mt-6" type="body">
          {error instanceof Error
            ? error.message
            : "Please enter a valid recipe URL."}
        </Text>
        <Button className="self-center" onPress={() => router.back()}>
          Go back
        </Button>
      </View>
    );
  }

  if (isLoading || !data) {
    return (
      <View className="flex-1 justify-center items-center h-screen">
        <ActivityIndicator className="flex-1" size={48} />
      </View>
    );
  }

  const hasMeta = Boolean(data.servings || data.yieldText || data.totalTimeText);
  const categoryChips = availableCategories.map((category) => ({
    value: category.id,
    label: category.name,
  }));

  return (
    <ScrollView
      className="pb-6"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerClassName="pb-6"
    >
      {data.images?.length ? (
        <Image className="h-72 mb-5" source={data.images[0]} />
      ) : null}
      <View
        className="absolute top-0 left-0 right-0 z-10 flex-row justify-between px-5"
        style={[
          {
            top: Platform.select({
              ios: theme.spacing.xl,
              android: (statusBarHeight ?? 0) + theme.spacing.m,
            }),
          },
        ]}
      >
        <BlurButton icon="ChevronLeft" onPress={() => router.back()} />
        <BlurButton
          testID="add-recipe"
          label="Add recipe"
          icon="CirclePlus"
          onPress={handleAddRecipe}
        />
      </View>
      <View className="px-4">
        <Text className="mb-1 font-display text-4xl">{data.name}</Text>
        {__DEV__ && (
          <Text className="mb-2 text-xs text-gray-400">
            {aiAvailability === "available"
              ? "Parsed with Apple Intelligence"
              : `On-device AI unavailable (${aiAvailability}) — using rule parser`}
          </Text>
        )}
        <Text className="mb-5" type="body">
          {data.description}
        </Text>
        {hasMeta && <Meta recipe={data} className="mb-5" />}
        {categoryChips.length > 0 && (
          <ChipList
            className="mb-5"
            data={categoryChips}
            selectedValues={selectedCategoryIds}
            onPress={toggleCategory}
          />
        )}
        <Ingredients recipe={data} className="mb-7" />
        <Instructions recipe={data} className="mb-5" />
      </View>
    </ScrollView>
  );
}
