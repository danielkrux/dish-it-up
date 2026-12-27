import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback } from "react";
import { FormProvider, useWatch } from "react-hook-form";
import { View } from "react-native";
import Toast from "react-native-toast-message";

import FloatingButton from "~/components/FloatingButton";
import RecipeDetail from "~/features/recipe/components/RecipeDetail/RecipeDetail";
import RecipeForm from "~/features/recipe/components/RecipeForm";
import useRecipeForm from "~/features/recipe/components/RecipeForm/useRecipeForm";
import useFetchRecipe from "~/features/recipe/hooks/useFetchRecipe";
import useUpdateRecipe from "~/features/recipe/hooks/useUpdateRecipe";
import { parseIngredients } from "~/features/recipe/recipe.utils";
import { isTablet } from "~/theme";

export default function EditRecipe() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const { data } = useFetchRecipe(id);
  const { mutate, isLoading } = useUpdateRecipe({
    onSuccess: () => router.back(),
  });

  const form = useRecipeForm(data);
  const { handleSubmit } = form;
  const watchedValues = useWatch({
    control: form.control,
    disabled: !isTablet,
  });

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

  const currentValues = isTablet ? watchedValues : null;

  return (
    <FormProvider {...form}>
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

      {isTablet ? (
        <View className="flex-1 bg-background">
          <View className="flex-1 flex-row">
            <RecipeForm className="flex-1 max-w-4xl" />
            {isTablet ? (
              <RecipeDetail
                id={id}
                formData={{
                  name: currentValues?.name,
                  description: currentValues?.description,
                  instructions: currentValues?.instructions?.map(
                    (i) => i?.value ?? "",
                  ),
                  yieldText: currentValues?.yieldText,
                  totalTimeText: currentValues?.totalTimeText,
                  images: currentValues?.images?.filter((img): img is string =>
                    Boolean(img),
                  ),
                  ingredients: parseIngredients(
                    currentValues?.ingredients
                      ?.filter(
                        (
                          i,
                        ): i is {
                          name: string;
                          id?: string;
                          position: number;
                        } => Boolean(i),
                      )
                      .map((i) => ({ ...i, name: i.name ?? "" })),
                  ),
                }}
              />
            ) : null}
          </View>
        </View>
      ) : (
        <RecipeForm className="flex-1 max-w-4xl" />
      )}

      <FloatingButton
        label="Save recipe"
        icon="Check"
        loading={isLoading}
        onPress={handleSave}
      />
    </FormProvider>
  );
}
