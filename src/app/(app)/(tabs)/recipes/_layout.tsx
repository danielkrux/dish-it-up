import { Stack, router, useGlobalSearchParams } from "expo-router";
import { useState } from "react";
import { Platform, View } from "react-native";

import IconButton from "~/components/IconButton";
import Text from "~/components/Text";
import type { HomeSearchParams } from "~/features/home/types";
import LogRecipe from "~/features/recipe/components/LogRecipe";
import { PlanRecipeSheet } from "~/features/recipe/components/PlanRecipeSheet";
import RecipeDetailMenu from "~/features/recipe/components/RecipeDetail/Menu";
import RecipeDetail from "~/features/recipe/components/RecipeDetail/RecipeDetail";
import useFetchRecipe from "~/features/recipe/hooks/useFetchRecipe";
import { useAppTheme } from "~/hooks/useThemeConfig";
import theme, { isTablet, isWeb } from "~/theme";

export default function HomeTabLayout() {
  const [logSheetOpen, setLogSheetOpen] = useState(false);
  const [planSheetOpen, setPlanSheetOpen] = useState(false);
  const appTheme = useAppTheme();

  const params = useGlobalSearchParams<HomeSearchParams>();
  const recipeId = params.recipe;
  const { data } = useFetchRecipe(recipeId);

  const settingsScreenOptions = {
    headerTransparent: false,
    headerShadowVisible: false,
    headerStyle: { backgroundColor: appTheme.colors.background },
    headerTintColor: appTheme.colors.foreground,
    headerTitleStyle: {
      fontFamily: "Fraunces-Bold",
      fontSize: theme.fontSize.xl,
      color: appTheme.colors.foreground,
    },
    contentStyle: { backgroundColor: appTheme.colors.background },
  };

  return (
    <View className="flex-1 flex-row bg-background">
      <View className="flex-1 max-w-xl md:border-r md:border-r-border">
        <Stack
          screenOptions={{
            ...settingsScreenOptions,
            headerShadowVisible: false,
            headerTintColor: appTheme.colors.foreground,
            contentStyle: { backgroundColor: appTheme.colors.background },
          }}
        >
          <Stack.Screen
            name="index"
            options={{
              headerShadowVisible: false,
              headerTransparent: Platform.OS === "ios",
              headerTitle: "Recipes",
              title: "Recipes",
              headerTitleStyle: {
                fontFamily: "Fraunces-Bold",
                fontSize: theme.fontSize.xxl,
                color: appTheme.colors.foreground,
              },
              headerStyle:
                Platform.OS === "ios"
                  ? undefined
                  : { backgroundColor: appTheme.colors.background },
            }}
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
            options={{
              headerTitle: "Custom recipe",
              headerShadowVisible: false,
              headerTitleStyle: {
                fontFamily: "Fraunces-Bold",
                fontSize: theme.fontSize.xl,
                color: appTheme.colors.foreground,
              },
              headerStyle: { backgroundColor: appTheme.colors.background },
            }}
          />
          <Stack.Screen
            name="add/[url]"
            options={{
              presentation: "modal",
              headerShown: false,
            }}
          />
          <Stack.Screen name="[id]/edit" options={{}} />
          <Stack.Screen
            name="[id]/cook"
            options={{
              headerShadowVisible: false,
              headerTitle: "",
              headerTransparent: true,
              presentation: "fullScreenModal",
            }}
          />
          <Stack.Screen
            name="[id]/select-groceries"
            options={{
              headerShadowVisible: false,
              headerTitle: "",
              headerTransparent: true,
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
