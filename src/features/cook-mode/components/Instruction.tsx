import { memo, useMemo } from "react";
import { View } from "react-native";

import ScrollView from "~/components/ScrollView";
import Text from "~/components/Text";
import type { Recipe } from "~/features/recipe/recipe.types";
import { ITEM_SIZE } from "../constants";
import {
  type StepIngredientMatch,
  matchStepIngredientsDeterministic,
  splitInstructionByPhrases,
} from "../utils";

function Instruction({
  data,
  item,
  index,
  match,
}: {
  data: Recipe | undefined;
  item: string;
  index: number;
  match?: StepIngredientMatch;
}) {
  const segments = useMemo(() => {
    const resolvedMatch =
      match ?? matchStepIngredientsDeterministic(item, data?.ingredients);
    return splitInstructionByPhrases(item, resolvedMatch.phrases);
  }, [data?.ingredients, item, match]);

  return (
    <View className="px-5 flex-1" style={{ width: ITEM_SIZE }}>
      <View className="mx-auto lg:max-w-2xl flex-1">
        <Text className="font-display mb-4 text-6xl text-gray-300 dark:text-gray-400">
          Step {index + 1}
        </Text>
        <ScrollView showsVerticalScrollIndicator={false} className="">
          <Text
            style={{ lineHeight: 40 }}
            className="font-body text-2xl lg:text-3xl"
          >
            {segments.map((segment, segIndex) =>
              segment.highlighted ? (
                <Text
                  key={`${index}-${segIndex}`}
                  className="font-body-bold text-2xl leading-relaxed lg:text-3xl text-acapulco-400 dark:text-acapulco-500"
                >
                  {segment.text}
                </Text>
              ) : (
                segment.text
              )
            )}
          </Text>
        </ScrollView>
      </View>
    </View>
  );
}

export default memo(Instruction);
