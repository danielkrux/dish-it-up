import type { UseFieldArrayReturn, UseFormReturn } from "react-hook-form";
import { View } from "react-native";

import Button from "~/components/Button";
import IconButton from "~/components/IconButton";
import ControlledInput from "~/components/Inputs/ControlledInputs";
import Text from "~/components/Text";
import type { RecipeUpdateForm } from "./types";

export type InstructionsInputProps = {
  form: UseFormReturn<RecipeUpdateForm, any, RecipeUpdateForm>;
  fieldArray: UseFieldArrayReturn<RecipeUpdateForm, "instructions", "fieldId">;
  className?: string;
};

function InstructionsInput({
  form,
  fieldArray,
  className,
}: InstructionsInputProps) {
  function removeInput(index: number) {
    fieldArray.remove(index);
  }

  function appendInput() {
    fieldArray.append({ value: "" });
  }

  return (
    <View className={className}>
      <Text variant="subheading" className="mb-3">
        Instructions
      </Text>
      <View className="gap-2.5">
        {fieldArray.fields.map((field, index) => (
          <View key={field.fieldId} className="flex-row items-start gap-2.5">
            <Text
              variant="caption"
              weight="bold"
              tone="accent"
              className="min-w-[20px] mt-3.5"
            >
              {index + 1}
            </Text>
            <ControlledInput
              control={form.control}
              name={`instructions.${index}.value`}
              placeholder="Describe this step"
              containerClassName="flex-1"
              className="min-h-[76px]"
              style={{ textAlignVertical: "top" }}
              multiline
            />
            {fieldArray.fields.length > 1 ? (
              <IconButton
                icon="X"
                size="sm"
                accessibilityLabel={`Remove instruction ${index + 1}`}
                onPress={() => removeInput(index)}
                className="mt-1.5"
              />
            ) : null}
          </View>
        ))}
      </View>
      <Button
        label="Add instruction"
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

export default InstructionsInput;
