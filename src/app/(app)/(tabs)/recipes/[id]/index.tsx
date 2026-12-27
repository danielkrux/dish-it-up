import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Platform } from "react-native";
import Toast from "react-native-toast-message";

import FloatingButton from "~/components/FloatingButton";
import LogRecipe from "~/features/recipe/components/LogRecipe";
import { PlanRecipeSheet } from "~/features/recipe/components/PlanRecipeSheet";
import RecipeDetailMenu from "~/features/recipe/components/RecipeDetail/Menu";
import RecipeDetail from "~/features/recipe/components/RecipeDetail/RecipeDetail";
import useFetchRecipe from "~/features/recipe/hooks/useFetchRecipe";
import { useAppTheme } from "~/hooks/useThemeConfig";

export default function RecipeDetailPage() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const appTheme = useAppTheme();
  const [logSheetOpen, setLogSheetOpen] = useState(false);
  const [planSheetOpen, setPlanSheetOpen] = useState(false);

  const { data } = useFetchRecipe(id);

  function handleDeleteSuccess() {
    router.back();
    Toast.show({
      type: "success",
      text1: "Recipe deleted",
    });
  }

  function handleAddToMealPlan() {
    Toast.show({
      type: "success",
      text1: "Added to meal plan",
    });
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: "",
          headerShadowVisible: false,
          headerTransparent: Platform.OS === "ios",
          headerStyle:
            Platform.OS === "ios"
              ? undefined
              : { backgroundColor: appTheme.colors.background },
          contentStyle: { backgroundColor: appTheme.colors.background },
        }}
      />
      <RecipeDetailMenu
        onShowLogRecipe={() => setLogSheetOpen(true)}
        onDeleteSucces={handleDeleteSuccess}
        onAddToMealPlan={handleAddToMealPlan}
        recipeId={id}
      />
      <RecipeDetail
        id={id}
        onOpenLogRecipe={() => setLogSheetOpen(true)}
        onOpenPlanSheet={() => setPlanSheetOpen(true)}
      />
      <FloatingButton
        label="Start cooking"
        icon="Play"
        onPress={() => router.push(`/recipes/${id}/cook`)}
      />
      <LogRecipe
        open={logSheetOpen}
        onDismiss={() => setLogSheetOpen(false)}
        recipeId={id}
      />
      <PlanRecipeSheet
        open={planSheetOpen}
        onDismiss={() => setPlanSheetOpen(false)}
        recipeId={id}
        recipeName={data?.name}
      />
    </>
  );
}
