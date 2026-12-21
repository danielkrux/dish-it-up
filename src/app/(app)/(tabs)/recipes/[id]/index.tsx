import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Platform, View } from "react-native";
import Toast from "react-native-toast-message";

import Button from "~/components/Button";
import LogRecipe from "~/features/recipe/components/LogRecipe";
import { PlanRecipeSheet } from "~/features/recipe/components/PlanRecipeSheet";
import RecipeDetailMenu from "~/features/recipe/components/RecipeDetail/Menu";
import RecipeDetail from "~/features/recipe/components/RecipeDetail/RecipeDetail";
import useFetchRecipe from "~/features/recipe/hooks/useFetchRecipe";
import useSafeAreaInsets from "~/hooks/useSafeAreaInsets";
import { useAppTheme } from "~/hooks/useThemeConfig";

export default function RecipeDetailPage() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const appTheme = useAppTheme();
  const insets = useSafeAreaInsets();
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
    <View className="flex-1 bg-background">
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
      <View className="flex-1">
        <RecipeDetail
          id={id}
          onOpenLogRecipe={() => setLogSheetOpen(true)}
          onOpenPlanSheet={() => setPlanSheetOpen(true)}
        />
      </View>
      <View
        className="border-t border-border bg-background px-5 pt-3"
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
      >
        <Button
          label="Start cooking"
          icon="Play"
          variant="primary"
          fullWidth
          onPress={() => router.push(`/recipes/${id}/cook`)}
        />
      </View>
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
    </View>
  );
}
