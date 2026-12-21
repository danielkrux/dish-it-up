import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { FormProvider } from "react-hook-form";
import { ActivityIndicator, ScrollView, View } from "react-native";
import Toast from "react-native-toast-message";

import Button from "~/components/Button";
import Chip from "~/components/Chip";
import Icon from "~/components/Icon";
import IconButton from "~/components/IconButton";
import { Pressable } from "~/components/Pressable";
import Text from "~/components/Text";
import { CategoryFormSheet } from "~/features/recipe/components/CategoryFormSheet";
import Ingredients from "~/features/recipe/components/RecipeDetail/Ingredients";
import Instructions from "~/features/recipe/components/RecipeDetail/Instructions";
import Meta from "~/features/recipe/components/RecipeDetail/Meta";
import RecipeForm from "~/features/recipe/components/RecipeForm";
import useRecipeForm from "~/features/recipe/components/RecipeForm/useRecipeForm";
import useCreateRecipe from "~/features/recipe/hooks/useCreateRecipe";
import useFetchCategories from "~/features/recipe/hooks/useFetchCategories";
import { parseRecipe } from "~/features/recipe/recipe.service";
import type { RecipeCreate } from "~/features/recipe/recipe.types";
import { parseIngredients } from "~/features/recipe/recipe.utils";
import useSafeAreaInsets from "~/hooks/useSafeAreaInsets";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { isValidUrl } from "~/utils/url";

function extractHostname(url?: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

function ImportReviewContent({
  imported,
  onBack,
}: {
  imported: RecipeCreate;
  onBack: () => void;
}) {
  const insets = useSafeAreaInsets();
  const appTheme = useAppTheme();
  const [editing, setEditing] = useState(false);
  const [categorySheetOpen, setCategorySheetOpen] = useState(false);
  const categoriesQuery = useFetchCategories();
  const { mutate, isLoading: isCreating } = useCreateRecipe();

  const form = useRecipeForm(imported);
  const watched = form.watch();
  const sourceHost = extractHostname(imported.sourceUrl);

  const selectedCategories = useMemo(
    () => watched.categories ?? [],
    [watched.categories],
  );

  const availableCategories = useMemo(() => {
    const byKey = new Map<string, { id?: string; name: string }>();
    for (const category of categoriesQuery.data ?? []) {
      byKey.set(category.name.trim().toLowerCase(), {
        id: category.id,
        name: category.name,
      });
    }
    for (const category of selectedCategories) {
      const name = category.name?.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (!byKey.has(key)) {
        byKey.set(key, { id: category.id, name });
      }
    }
    return Array.from(byKey.values());
  }, [categoriesQuery.data, selectedCategories]);

  function isCategorySelected(category: { id?: string; name: string }) {
    const lower = category.name.trim().toLowerCase();
    return selectedCategories.some(
      (selected) =>
        (category.id && selected.id === category.id) ||
        selected.name?.trim().toLowerCase() === lower,
    );
  }

  function toggleCategory(category: { id?: string; name: string }) {
    const lower = category.name.trim().toLowerCase();
    const current = form.getValues("categories") ?? [];
    if (isCategorySelected(category)) {
      form.setValue(
        "categories",
        current.filter(
          (selected) =>
            !(category.id && selected.id === category.id) &&
            selected.name?.trim().toLowerCase() !== lower,
        ),
      );
      return;
    }
    form.setValue("categories", [
      ...current,
      category.id ? { id: category.id, name: category.name } : { name: category.name },
    ]);
  }

  const handleSave = form.handleSubmit((values) => {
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
      ...imported,
      ...values,
      name: trimmedName,
      categories: values.categories ?? [],
      ingredients: cleanedIngredients,
      instructions: cleanedInstructions,
    });
  });

  const previewData = {
    ...imported,
    ...watched,
    ingredients: parseIngredients(
      (watched.ingredients ?? [])
        .map((i) => ({ name: i.name.trim() }))
        .filter((i) => i.name.length > 0),
    ),
    instructions: (watched.instructions ?? [])
      .map((i) => i.value.trim())
      .filter(Boolean),
  };

  const heroImage = watched.images?.[0];

  return (
    <FormProvider {...form}>
      <View className="flex-1 bg-background">
        <View
          className="flex-row items-center justify-between px-5 pb-3 border-b border-border"
          style={{ paddingTop: Math.max(insets.top, 12) + 4 }}
        >
          <IconButton
            icon="ArrowLeft"
            size="sm"
            accessibilityLabel={editing ? "Back to review" : "Back"}
            onPress={() => (editing ? setEditing(false) : onBack())}
          />
          <Text variant="headline">
            {editing ? "Edit import" : "Review import"}
          </Text>
          <Button
            label={editing ? "Preview" : "Edit"}
            size="sm"
            variant="ghost"
            fullWidth={false}
            onPress={() => setEditing((prev) => !prev)}
          />
        </View>

        {editing ? (
          <RecipeForm className="flex-1" sourceHost={sourceHost} />
        ) : (
          <ScrollView
            className="flex-1"
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingTop: 16,
              paddingBottom: 32,
            }}
            showsVerticalScrollIndicator={false}
          >
            {heroImage ? (
              <Image
                source={heroImage}
                contentFit="cover"
                style={{ borderCurve: "continuous" }}
                className="w-full h-[212px] rounded-[20px] bg-surface mb-4"
              />
            ) : null}

            {sourceHost ? (
              <View className="flex-row items-center gap-1.5 mb-2">
                <Icon
                  name="Sparkles"
                  size={15}
                  color={appTheme.colors.accent}
                />
                <Text variant="caption" tone="secondary">
                  Imported from {sourceHost}
                </Text>
              </View>
            ) : null}

            <Text variant="title" className="mb-2">
              {previewData.name}
            </Text>

            <Meta recipe={previewData} className="mb-3" />

            {previewData.description ? (
              <Text variant="body" tone="secondary" className="mb-4">
                {previewData.description}
              </Text>
            ) : null}

            <View className="mb-6">
              <Text variant="subheading" className="mb-3">
                Suggested categories
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {availableCategories.map((category) => (
                  <Chip
                    key={category.id ?? category.name}
                    label={category.name}
                    value={category.id ?? category.name}
                    showCheck
                    isSelected={isCategorySelected(category)}
                    onPress={() => toggleCategory(category)}
                  />
                ))}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="New category"
                  onPress={() => setCategorySheetOpen(true)}
                  className="flex-row items-center gap-1 rounded-full border border-dashed border-accent px-3.5 min-h-[37px]"
                >
                  <Icon
                    name="Plus"
                    size={15}
                    color={appTheme.colors.accent}
                  />
                  <Text variant="caption" weight="bold" tone="accent">
                    New category
                  </Text>
                </Pressable>
              </View>
            </View>

            <Ingredients recipe={previewData} className="mb-7" />
            <Instructions recipe={previewData} className="mb-4" />
          </ScrollView>
        )}

        <View
          className="border-t border-border bg-background px-5 pt-3"
          style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        >
          <Button
            testID="add-recipe"
            label="Add recipe"
            icon="Check"
            variant="primary"
            fullWidth
            loading={isCreating}
            onPress={() => handleSave()}
          />
        </View>
      </View>

      <CategoryFormSheet
        open={categorySheetOpen}
        onDismiss={() => setCategorySheetOpen(false)}
        existingNames={availableCategories.map((c) => c.name)}
        onCreated={(created) => {
          const current = form.getValues("categories") ?? [];
          if (!isCategorySelected(created)) {
            form.setValue("categories", [
              ...current,
              { id: created.id, name: created.name },
            ]);
          }
        }}
      />
    </FormProvider>
  );
}

export default function AddRecipeConfirmScreen() {
  const { url } = useLocalSearchParams<{ url: string }>();
  const router = useRouter();
  const appTheme = useAppTheme();
  const urlValid = isValidUrl(url);

  const { data, error, isError, isLoading } = useQuery(
    ["parse-recipe", url],
    ({ signal }) => parseRecipe(url, signal),
    {
      enabled: urlValid,
      retry: false,
    },
  );

  if (!urlValid || isError) {
    return (
      <View className="flex-1 bg-background justify-center px-6">
        <View
          style={{ borderCurve: "continuous" }}
          className="rounded-3xl bg-surface p-8 items-center gap-3"
        >
          <Icon name="CircleAlert" size={44} color={appTheme.colors.danger} />
          <Text variant="heading" className="text-center">
            Couldn’t import recipe
          </Text>
          <Text variant="body" tone="secondary" className="text-center">
            {error instanceof Error
              ? error.message
              : "Please enter a valid recipe URL."}
          </Text>
          <View className="flex-row gap-3 mt-3 self-stretch">
            <Button
              label="Go back"
              variant="secondary"
              fullWidth={false}
              className="flex-1"
              onPress={() => router.back()}
            />
            <Button
              label="Write custom"
              variant="primary"
              fullWidth={false}
              className="flex-1"
              onPress={() => router.replace("/recipes/add/custom")}
            />
          </View>
        </View>
      </View>
    );
  }

  if (isLoading || !data) {
    return (
      <View className="flex-1 bg-background justify-center items-center gap-3 px-6">
        <ActivityIndicator size="large" color={appTheme.colors.primary} />
        <Text variant="body" tone="secondary">
          Importing recipe…
        </Text>
      </View>
    );
  }

  return <ImportReviewContent imported={data} onBack={() => router.back()} />;
}
