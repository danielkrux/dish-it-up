import { Stack, router, useGlobalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import IconButton from "~/components/IconButton";
import Text from "~/components/Text";
import type { HomeSearchParams } from "~/features/home/types";
import LogRecipe from "~/features/recipe/components/LogRecipe";
import { PlanRecipeSheet } from "~/features/recipe/components/PlanRecipeSheet";
import RecipeDetailMenu from "~/features/recipe/components/RecipeDetail/Menu";
import RecipeDetail from "~/features/recipe/components/RecipeDetail/RecipeDetail";
import useFetchRecipe from "~/features/recipe/hooks/useFetchRecipe";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { getHeaderOptions, isTablet, isWeb } from "~/theme";

export default function HomeTabLayout() {
  const [logSheetOpen, setLogSheetOpen] = useState(false);
  const [planSheetOpen, setPlanSheetOpen] = useState(false);
  const appTheme = useAppTheme();

  const params = useGlobalSearchParams<HomeSearchParams>();
  const recipeId = params.recipe;
  const { data } = useFetchRecipe(recipeId);

  return (
    <View className="flex-1 flex-row bg-background">
      <View className="flex-1 max-w-xl md:border-r md:border-r-border">
        <Stack screenOptions={getHeaderOptions(appTheme)}>
          <Stack.Screen
            name="index"
            options={getHeaderOptions(appTheme, {
              variant: "tab",
              title: "Recipes",
            })}
          />
          <Stack.Screen
            name="add/index"
            options={{
              headerShown: false,
              presentation: "formSheet",
              sheetAllowedDetents: "fitToContents",
              sheetGrabberVisible: true,
              headerShadowVisible: false,
            }}
          />
          <Stack.Screen
            name="add/custom"
            options={{ title: "Custom recipe" }}
          />
          <Stack.Screen
            name="add/[url]"
            options={{
              presentation: "modal",
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="[id]/cook"
            options={{
              headerShown: false,
              presentation: "fullScreenModal",
            }}
          />
          <Stack.Screen
            name="[id]/edit"
            options={getHeaderOptions(appTheme, {
              variant: "transparent",
              title: "Edit recipe",
            })}
          />
          <Stack.Screen
            name="[id]/select-groceries"
            options={{
              headerShown: false,
              presentation: "modal",
            }}
          />
        </Stack>
      </View>
      {recipeId && isTablet && (
        <View
          style={{ paddingTop: isTablet && isWeb ? 40 : 0 }}
          className="flex-1 pt-0 bg-background"
        >
          <View className="flex-row justify-between items-start px-4 py-2">
            <Text variant="title" className="max-w-screen-md leading-snug">
              {data?.name}
            </Text>
            <View className="flex-row items-center gap-2 ml-auto">
              <IconButton
                size="medium"
                icon="Maximize2"
                accessibilityLabel="Open full recipe"
                onPress={() => router.navigate(`/recipes/${recipeId}/`)}
              />
              <RecipeDetailMenu
                recipeId={recipeId}
                onShowLogRecipe={() => setLogSheetOpen(true)}
              />
            </View>
          </View>
          <RecipeDetail
            testID="home-recipe-detail"
            id={recipeId}
            onOpenLogRecipe={() => setLogSheetOpen(true)}
            onOpenPlanSheet={() => setPlanSheetOpen(true)}
          />
        </View>
      )}
      <LogRecipe
        open={logSheetOpen}
        onDismiss={() => setLogSheetOpen(false)}
        recipeId={recipeId}
      />
      <PlanRecipeSheet
        open={planSheetOpen}
        onDismiss={() => setPlanSheetOpen(false)}
        recipeId={recipeId}
        recipeName={data?.name}
      />
    </View>
  );
}
