import { View } from "react-native";

import Text from "~/components/Text";
import type { RecipeUpdate } from "../../recipe.types";

export type InstructionsProps = { recipe?: RecipeUpdate; className?: string };

function Instructions({ recipe, className }: InstructionsProps) {
  const instructions = recipe?.instructions ?? [];
  if (!instructions.length) return null;

  return (
    <View className={className}>
      <Text variant="heading" className="mb-3">
        Instructions
      </Text>
      <View className="gap-4">
        {instructions.map((instruction, i) => (
          <View key={`${instruction}-${i}`} className="flex-row items-start gap-3">
            <Text
              variant="body"
              weight="bold"
              tone="accent"
              className="min-w-[24px]"
            >
              {i + 1}.
            </Text>
            <Text variant="body" className="flex-1">
              {instruction}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export default Instructions;
