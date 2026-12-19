import { View, type ViewProps } from "react-native";
import Text from "~/components/Text";
import type { RecipeUpdate } from "../../recipe.types";

function Ingredients({
  recipe,
  ...props
}: { recipe?: RecipeUpdate } & ViewProps) {
  return (
    <View className={props.className}>
      <View className="gap-1">
        {recipe?.ingredients?.map((ingredient, i) => {
          const quantity = [ingredient.amount, ingredient.unit]
            .filter(Boolean)
            .join(" ");

          return (
            <View
              key={`${ingredient.name}-${i}`}
              className="flex-row items-center gap-1"
            >
              <Text>
                {quantity ? (
                  <Text className="font-body-bold text-base">{quantity} </Text>
                ) : null}
                <Text>{ingredient.name}</Text>
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export default Ingredients;
