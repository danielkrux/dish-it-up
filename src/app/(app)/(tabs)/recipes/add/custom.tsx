import { useLocalSearchParams } from "expo-router";
import { FormProvider } from "react-hook-form";
import { View } from "react-native";
import Toast from "react-native-toast-message";

import Button from "~/components/Button";
import RecipeForm from "~/features/recipe/components/RecipeForm";
import useRecipeForm from "~/features/recipe/components/RecipeForm/useRecipeForm";
import useCreateRecipe from "~/features/recipe/hooks/useCreateRecipe";
import { parseIngredients } from "~/features/recipe/recipe.utils";
import useSafeAreaInsets from "~/hooks/useSafeAreaInsets";

function AddRecipe() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    title?: string;
    description?: string;
    ingredients?: string;
    instructions?: string;
  }>();

  const parsedInitialIngredients = (() => {
    if (!params.ingredients?.length) return undefined;
    try {
      return JSON.parse(params.ingredients);
    } catch {
      return undefined;
    }
  })();

  const parsedInitialInstructions = (() => {
    if (!params.instructions?.length) return undefined;
    try {
      return JSON.parse(params.instructions);
    } catch {
      return undefined;
    }
  })();

  const form = useRecipeForm({
    name: params.title ?? "",
    description: params.description ?? "",
    ingredients: parsedInitialIngredients ?? [{ name: "" }],
    instructions: parsedInitialInstructions ?? [""],
  });

  const { handleSubmit } = form;
  const { mutate, isLoading } = useCreateRecipe();

  const handleSave = handleSubmit((values) => {
    const trimmedName = values.name?.trim();
    if (!trimmedName) {
      Toast.show({
        type: "error",
        text1: "Add a recipe name",
      });
      return;
    }

    const cleanedIngredients = parseIngredients(
      values.ingredients
        .map((i) => ({ name: i.name.trim() }))
        .filter((i) => i.name.length > 0),
    );
    const cleanedInstructions = values.instructions
      .map((i) => i.value.trim())
      .filter((step) => step.length > 0);

    mutate({
      ...values,
      name: trimmedName,
      categories: values.categories ?? [],
      ingredients: cleanedIngredients,
      instructions: cleanedInstructions,
    });
  });

  return (
    <FormProvider {...form}>
      <View className="flex-1 bg-background">
        <RecipeForm className="flex-1" />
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
            onPress={() => handleSave()}
          />
        </View>
      </View>
    </FormProvider>
  );
}

export default AddRecipe;
