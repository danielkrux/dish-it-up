import type { UseFieldArrayReturn, UseFormReturn } from "react-hook-form";
import { View } from "react-native";

import Button from "~/components/Button";
import IconButton from "~/components/IconButton";
import ControlledInput from "~/components/Inputs/ControlledInputs";
import Text from "~/components/Text";
import type { RecipeUpdateForm } from "./types";

export type IngredientsInputProps = {
  form: UseFormReturn<RecipeUpdateForm, any, RecipeUpdateForm>;
  fieldArray: UseFieldArrayReturn<RecipeUpdateForm, "ingredients", "fieldId">;
  className?: string;
};

function IngredientsInput({
  form,
  fieldArray,
  className,
}: IngredientsInputProps) {
  function removeInput(index: number) {
    fieldArray.remove(index);
  }

  function appendInput() {
    fieldArray.append({ name: "", position: fieldArray.fields.length });
  }

  return (
    <View className={className}>
      <Text variant="subheading" className="mb-3">
        Ingredients
      </Text>
      <View className="gap-2.5">
        {fieldArray.fields.map((field, index) => (
          <View key={field.fieldId} className="flex-row items-center gap-2.5">
            <Text
              variant="caption"
              weight="bold"
              tone="accent"
              className="min-w-[20px]"
            >
              {index + 1}
            </Text>
            <ControlledInput
              control={form.control}
              name={`ingredients.${index}.name`}
              placeholder="e.g. 250 g ricotta"
              containerClassName="flex-1"
              returnKeyType="next"
            />
            {fieldArray.fields.length > 1 ? (
              <IconButton
                icon="X"
                size="sm"
                accessibilityLabel={`Remove ingredient ${index + 1}`}
                onPress={() => removeInput(index)}
              />
            ) : null}
          </View>
        ))}
      </View>
      <Button
        label="Add ingredient"
        icon="Plus"
        variant="ghost"
        size="sm"
        fullWidth={false}
        className="mt-2 -ml-2"
        onPress={appendInput}
      />
    </View>
  );
}

export default IngredientsInput;
