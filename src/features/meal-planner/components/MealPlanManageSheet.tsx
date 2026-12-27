import { format } from "date-fns";
import { useRouter } from "expo-router";
import { View } from "react-native";

import Button from "~/components/Button";
import { Sheet } from "~/components/Sheet";
import useDeleteMealPlan from "../hooks/useDeleteMealPlan";
import type { MealPlan } from "../mealPlanner.types";
import { toDateKey } from "../mealPlanner.utils";

export type MealPlanManageSheetProps = {
  open: boolean;
  onDismiss: () => void;
  date: Date;
  mealPlan: MealPlan | null;
};

export function MealPlanManageSheet({
  open,
  onDismiss,
  date,
  mealPlan,
}: MealPlanManageSheetProps) {
  const router = useRouter();
  const deleteMutation = useDeleteMealPlan({
    onSettled: () => onDismiss(),
  });

  const recipeId = mealPlan?.recipeId;

  // Keep TrueSheet mounted when `mealPlan` clears so native dismiss animation finishes cleanly.
  return (
    <Sheet
      name="manage-meal-plan"
      open={Boolean(open && mealPlan)}
      onDismiss={onDismiss}
      title={format(date, "EEEE, d MMM")}
      subtitle={mealPlan?.recipe?.name ?? undefined}
    >
      {mealPlan ? (
        <View className="gap-3 pb-2">
          {recipeId ? (
            <>
              <Button
                label="Open recipe"
                icon="BookOpen"
                variant="primary"
                fullWidth
                onPress={() => {
                  onDismiss();
                  router.navigate({
                    pathname: "/recipes/[id]",
                    params: { id: recipeId },
                  });
                }}
              />
              <Button
                label="Add to groceries"
                icon="ShoppingBasket"
                variant="secondary"
                fullWidth
                onPress={() => {
                  onDismiss();
                  router.push(`/recipes/${recipeId}/select-groceries`);
                }}
              />
              <Button
                label="Replace recipe"
                icon="ArrowLeftRight"
                variant="secondary"
                fullWidth
                onPress={() => {
                  onDismiss();
                  router.navigate({
                    pathname: "/meal-planner/select-recipe",
                    params: {
                      date: toDateKey(date),
                      replaceId: mealPlan.id,
                    },
                  });
                }}
              />
            </>
          ) : null}
          <Button
            label="Remove from plan"
            icon="Trash2"
            variant="destructive"
            fullWidth
            loading={deleteMutation.isLoading}
            onPress={() => deleteMutation.mutate(mealPlan.id)}
          />
        </View>
      ) : null}
    </Sheet>
  );
}

export default MealPlanManageSheet;
