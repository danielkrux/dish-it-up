import { useMemo, useState } from "react";
import { useController, useFieldArray, useFormContext } from "react-hook-form";
import { View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import Chip from "~/components/Chip";
import Icon from "~/components/Icon";
import ControlledInput from "~/components/Inputs/ControlledInputs";
import { Pressable } from "~/components/Pressable";
import Text from "~/components/Text";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { isTruthy } from "~/utils/typescript";
import useFetchCategories from "../../hooks/useFetchCategories";
import { CategoryFormSheet } from "../CategoryFormSheet";
import ImageInput from "./ImageInput";
import IngredientsInput from "./IngredientsInput";
import InstructionsInput from "./InstructionsInput";
import type { RecipeUpdateForm } from "./types";

export type RecipeFormProps = {
  className?: string;
  sourceHost?: string | null;
};

function RecipeForm({ className, sourceHost }: RecipeFormProps) {
  const appTheme = useAppTheme();
  const categoriesQuery = useFetchCategories();
  const [categorySheetOpen, setCategorySheetOpen] = useState(false);

  const form = useFormContext<RecipeUpdateForm>();
  const { control, setValue, getValues } = form;

  const { field: categoriesField } = useController({
    control,
    name: "categories",
  });

  const ingredientsFieldArray = useFieldArray({
    control,
    name: "ingredients",
    keyName: "fieldId",
  });

  const instructionsFieldArray = useFieldArray({
    control,
    name: "instructions",
    keyName: "fieldId",
  });

  const selectedCategories = useMemo(
    () => categoriesField.value ?? [],
    [categoriesField.value],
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
    if (isCategorySelected(category)) {
      categoriesField.onChange(
        selectedCategories.filter(
          (selected) =>
            !(category.id && selected.id === category.id) &&
            selected.name?.trim().toLowerCase() !== lower,
        ),
      );
      return;
    }
    categoriesField.onChange([
      ...selectedCategories,
      category.id ? { id: category.id, name: category.name } : { name: category.name },
    ]);
  }

  return (
    <>
      <KeyboardAwareScrollView
        className={className}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: 32,
        }}
        showsVerticalScrollIndicator={false}
      >
        {sourceHost ? (
          <View className="flex-row items-center gap-1.5 mb-4">
            <Icon name="Sparkles" size={15} color={appTheme.colors.accent} />
            <Text variant="caption" tone="secondary">
              Imported from {sourceHost}
            </Text>
          </View>
        ) : null}

        <ImageInput
          initialImages={getValues("images")?.filter(isTruthy)}
          onChange={(images) => setValue("images", images)}
        />

        <ControlledInput
          label="Recipe name"
          name="name"
          placeholder="Give your dish a name"
          control={control}
          containerClassName="mb-4"
          returnKeyType="next"
          autoComplete="off"
        />

        <ControlledInput
          label="Description"
          name="description"
          placeholder="What makes it special?"
          control={control}
          containerClassName="mb-4"
          multiline
          className="min-h-[84px]"
          style={{ textAlignVertical: "top" }}
        />

        <View className="flex-row gap-3 mb-5">
          <ControlledInput
            label="Time"
            name="totalTimeText"
            placeholder="e.g. 25 min"
            control={control}
            containerClassName="flex-1"
            returnKeyType="next"
            autoCorrect={false}
            spellCheck={false}
          />
          <ControlledInput
            label="Servings"
            name="yieldText"
            placeholder="e.g. 4"
            control={control}
            containerClassName="flex-1"
            returnKeyType="next"
            autoCorrect={false}
            spellCheck={false}
          />
        </View>

        <View className="mb-6">
          <Text variant="subheading" className="mb-3">
            Categories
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
              <Icon name="Plus" size={15} color={appTheme.colors.accent} />
              <Text variant="caption" weight="bold" tone="accent">
                New category
              </Text>
            </Pressable>
          </View>
        </View>

        <IngredientsInput
          className="mb-6"
          form={form}
          fieldArray={ingredientsFieldArray}
        />

        <InstructionsInput
          className="mb-4"
          form={form}
          fieldArray={instructionsFieldArray}
        />
      </KeyboardAwareScrollView>

      <CategoryFormSheet
        open={categorySheetOpen}
        onDismiss={() => setCategorySheetOpen(false)}
        existingNames={availableCategories.map((c) => c.name)}
        onCreated={(created) => {
          if (!isCategorySelected(created)) {
            categoriesField.onChange([
              ...selectedCategories,
              { id: created.id, name: created.name },
            ]);
          }
        }}
      />
    </>
  );
}

export default RecipeForm;
