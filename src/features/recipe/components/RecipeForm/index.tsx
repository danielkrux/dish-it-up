import { useController, useFieldArray, useFormContext } from "react-hook-form";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import ChipInput from "~/components/Inputs/ChipInput";
import ControlledInput from "~/components/Inputs/ControlledInputs";
import { isTruthy } from "~/utils/typescript";
import useFetchCategories from "../../hooks/useFetchCategories";
import ImageInput from "./ImageInput";
import IngredientsInput from "./IngredientsInput";
import InstructionsInput from "./InstructionsInput";
import type { RecipeUpdateForm } from "./types";

function RecipeForm({ className }: { className?: string }) {
  const categoriesQuery = useFetchCategories();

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

  const selectedCategories = categoriesField.value ?? [];

  return (
    <KeyboardAwareScrollView
      className={className}
      contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
    >
      <ImageInput
        initialImages={getValues("images")?.filter(isTruthy)}
        onChange={(images) => setValue("images", images)}
      />
      <ControlledInput
        label="Name"
        name="name"
        control={control}
        containerClassName="mb-4"
        returnKeyType="next"
        autoComplete="off"
      />
      <ControlledInput
        label="Description"
        name="description"
        placeholder="Write a short description about your recipe"
        control={control}
        containerClassName="mb-4"
        returnKeyType="next"
        multiline
        inputContainerClassName="min-h-[100px]"
      />
      <ControlledInput
        label="Total time"
        name="totalTimeText"
        control={control}
        containerClassName="mb-4"
        returnKeyType="next"
        autoCorrect={false}
        spellCheck={false}
      />
      <ControlledInput
        label="Number of servings"
        name="yieldText"
        control={control}
        containerClassName="mb-4"
        returnKeyType="next"
        keyboardType="number-pad"
        autoCorrect={false}
        spellCheck={false}
      />
      <ChipInput
        label="Categories"
        className="mb-4"
        value={selectedCategories.map((c) => ({
          value: c.id || c.name || "",
          label: c.name ?? "",
        }))}
        data={categoriesQuery.data?.map((c) => ({
          value: c.id,
          label: c.name,
        }))}
        onAdd={(item) => {
          const trimmedLabel = item.label?.trim();
          if (!trimmedLabel) return;
          const lowerLabel = trimmedLabel.toLowerCase();

          const alreadySelected = selectedCategories.some(
            (c) =>
              (c.id && c.id === item.value) ||
              c.name?.trim().toLowerCase() === lowerLabel,
          );
          if (alreadySelected) return;

          const existingCategory = categoriesQuery.data?.find(
            (c) =>
              c.id === item.value ||
              c.name.trim().toLowerCase() === lowerLabel,
          );

          categoriesField.onChange([
            ...selectedCategories,
            existingCategory
              ? { id: existingCategory.id, name: existingCategory.name }
              : { name: trimmedLabel },
          ]);
        }}
        onRemove={(item) => {
          const lowerLabel = item.label?.trim().toLowerCase();
          categoriesField.onChange(
            selectedCategories.filter(
              (c) =>
                (c.id || c.name || "") !== item.value &&
                c.name?.trim().toLowerCase() !== lowerLabel,
            ),
          );
        }}
      />
      <IngredientsInput
        className="mb-4"
        form={form}
        fieldArray={ingredientsFieldArray}
      />
      <InstructionsInput
        className="mb-4"
        form={form}
        fieldArray={instructionsFieldArray}
      />
    </KeyboardAwareScrollView>
  );
}

export default RecipeForm;
