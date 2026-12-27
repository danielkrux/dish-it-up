import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback } from "react";
import { FormProvider } from "react-hook-form";
import { View } from "react-native";
import Toast from "react-native-toast-message";

import Button from "~/components/Button";
import RecipeDetail from "~/features/recipe/components/RecipeDetail/RecipeDetail";
import RecipeForm from "~/features/recipe/components/RecipeForm";
import useRecipeForm from "~/features/recipe/components/RecipeForm/useRecipeForm";
import useFetchRecipe from "~/features/recipe/hooks/useFetchRecipe";
import useUpdateRecipe from "~/features/recipe/hooks/useUpdateRecipe";
import { parseIngredients } from "~/features/recipe/recipe.utils";
import useSafeAreaInsets from "~/hooks/useSafeAreaInsets";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { isTablet } from "~/theme";

export default function EditRecipe() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const appTheme = useAppTheme();
  const insets = useSafeAreaInsets();

  const { data } = useFetchRecipe(id);
  const { mutate, isLoading } = useUpdateRecipe({
    onSuccess: () => router.back(),
  });

  const form = useRecipeForm(data);
  const { handleSubmit } = form;

  const handleSave = useCallback(() => {
    handleSubmit((recipeInputs) => {
      const trimmedName = recipeInputs.name?.trim();
      if (!trimmedName) {
        Toast.show({
          type: "error",
          text1: "Add a recipe name",
        });
        return;
      }

      const cleanedIngredients = parseIngredients(
        recipeInputs.ingredients
          .map((i) => ({ id: i.id, name: i.name.trim(), position: i.position }))
          .filter((i) => i.name.length > 0),
      );
      const cleanedInstructions = recipeInputs.instructions
        .map((i) => i.value.trim())
        .filter((step) => step.length > 0);

      mutate({
        ...data,
        ...recipeInputs,
        name: trimmedName,
        ingredients: cleanedIngredients,
        instructions: cleanedInstructions,
      });
    })();
  }, [data, mutate, handleSubmit]);

  if (!data) return null;

  const currentValues = isTablet ? form.watch() : null;

  return (
    <FormProvider {...form}>
      <Stack.Screen
        options={{
          title: "Edit recipe",
          headerShadowVisible: false,
          headerStyle: { backgroundColor: appTheme.colors.background },
          contentStyle: { backgroundColor: appTheme.colors.background },
          headerTitleStyle: {
            fontFamily: "Fraunces-Bold",
            color: appTheme.colors.foreground,
          },
        }}
      />
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button onPress={router.back}>
          <Stack.Toolbar.Icon sf="chevron.left" />
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button onPress={handleSave} disabled={isLoading}>
          <Stack.Toolbar.Label>Save</Stack.Toolbar.Label>
        </Stack.Toolbar.Button>
      </Stack.Toolbar>

      <View className="flex-1 bg-background">
        <View className="flex-1 flex-row">
          <RecipeForm className="flex-1 max-w-4xl" />
          {isTablet ? (
            <RecipeDetail
              id={id}
              formData={{
                name: currentValues?.name,
                description: currentValues?.description,
                instructions: currentValues?.instructions.map((i) => i.value),
                yieldText: currentValues?.yieldText,
                totalTimeText: currentValues?.totalTimeText,
                images: currentValues?.images,
                ingredients: parseIngredients(
                  currentValues?.ingredients.map((i) => i),
                ),
              }}
            />
          ) : null}
        </View>
        <View
          className="border-t border-border bg-background px-5 pt-3"
          style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        >
          <Button
            label="Save recipe"
            icon="Check"
            variant="primary"
            fullWidth
            loading={isLoading}
            onPress={handleSave}
          />
        </View>
      </View>
    </FormProvider>
  );
}
