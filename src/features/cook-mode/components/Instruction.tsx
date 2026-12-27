import { memo, useMemo } from "react";
import { View } from "react-native";

import Text from "~/components/Text";
import type { Ingredient } from "~/features/recipe/recipe.types";
import {
  type StepIngredientMatch,
  matchStepIngredientsDeterministic,
  splitInstructionByPhrases,
} from "../utils";

export type InstructionProps = {
  instruction: string;
  ingredients?: Ingredient[];
  match?: StepIngredientMatch;
};

function Instruction({ instruction, ingredients, match }: InstructionProps) {
  const segments = useMemo(() => {
    const resolvedMatch =
      match ?? matchStepIngredientsDeterministic(instruction, ingredients);
    return splitInstructionByPhrases(instruction, resolvedMatch.phrases);
  }, [ingredients, instruction, match]);

  return (
    <View className="mb-7">
      <Text
        accessibilityLiveRegion="polite"
        className="font-body text-[25px] leading-[38px] text-foreground"
      >
        {segments.map((segment, segIndex) =>
          segment.highlighted ? (
            <Text
              key={`seg-${segIndex}`}
              className="bg-highlight text-foreground font-body-bold text-[25px] leading-[38px]"
            >
              {segment.text}
            </Text>
          ) : (
            segment.text
          ),
        )}
      </Text>
    </View>
  );
}

export default memo(Instruction);
