import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { useRouter } from "expo-router";
import { useMemo } from "react";
import { View } from "react-native";
import Toast from "react-native-toast-message";

import Icon from "~/components/Icon";
import { Pressable } from "~/components/Pressable";
import { Sheet } from "~/components/Sheet";
import Text from "~/components/Text";
import { MEAL_PLAN_QUERY_KEY } from "~/features/app/app.constants";
import { useCreateMealPlan } from "~/features/meal-planner/hooks/useCreateMealPlan";
import { fetchMealPlan } from "~/features/meal-planner/mealPlanner.service";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { formatRelativeWithoutTime, getNextSevenDays } from "~/utils/date";
import { cn } from "~/utils/tailwind";

export type PlanRecipeSheetProps = {
  open: boolean;
  onDismiss: () => void;
  recipeId: string | undefined;
  recipeName?: string;
};

export function PlanRecipeSheet({
  open,
  onDismiss,
  recipeId,
  recipeName,
}: PlanRecipeSheetProps) {
  const router = useRouter();
  const appTheme = useAppTheme();
  const nextSevenDays = useMemo(() => getNextSevenDays(), []);

  const { data: mealPlans = [] } = useQuery(
    [MEAL_PLAN_QUERY_KEY],
    () => fetchMealPlan(),
    { enabled: Boolean(open && recipeId) },
  );

  const plannedDates = useMemo(() => {
    const set = new Set<string>();
    if (!recipeId) return set;
    for (const plan of mealPlans) {
      if (plan.recipeId === recipeId) {
        set.add(plan.date);
      }
    }
    return set;
  }, [mealPlans, recipeId]);

  const createMutation = useCreateMealPlan({
    onCompleted: () => {
      onDismiss();
      Toast.show({
        type: "success",
        text1: "Added to meal plan",
      });
    },
  });

  function handleSelectDay(day: Date) {
    if (!recipeId) return;
    const isoDate = format(day, "yyyy-MM-dd");
    if (plannedDates.has(isoDate)) {
      onDismiss();
      router.navigate({
        pathname: "/meal-planner",
        params: { date: isoDate, view: "day" },
      });
      return;
    }

    createMutation.mutate([{ recipeId, date: isoDate }]);
  }

  return (
    <Sheet
      name="plan-recipe"
      open={open}
      onDismiss={onDismiss}
      title="Add to meal plan"
      subtitle={recipeName}
    >
      <View className="pb-2">
        {nextSevenDays.map((day, index) => {
          const isoDate = format(day, "yyyy-MM-dd");
          const isPlanned = plannedDates.has(isoDate);
          const dayTitle = formatRelativeWithoutTime(day);
          const shortDate = format(day, "d MMM");

          return (
            <Pressable
              key={isoDate}
              disabled={createMutation.isLoading}
              accessibilityRole="button"
              accessibilityLabel={`${dayTitle}, ${shortDate}${isPlanned ? ", view planned meal" : ""}`}
              onPress={() => handleSelectDay(day)}
              className={cn(
                "flex-row items-center justify-between min-h-[54px] py-2 gap-3",
                index < nextSevenDays.length - 1 && "border-b border-border",
              )}
            >
              <Text
                variant="body"
                weight="bold"
                tone={isPlanned ? "accent" : "primary"}
              >
                {dayTitle}
              </Text>
              <View className="flex-row items-center gap-3">
                <Text variant="caption" tone="secondary">
                  {shortDate}
                </Text>
                <Icon
                  name={isPlanned ? "CircleCheck" : "Plus"}
                  size={20}
                  color={
                    isPlanned
                      ? appTheme.colors.accent
                      : appTheme.colors.muted
                  }
                />
              </View>
            </Pressable>
          );
        })}
      </View>
    </Sheet>
  );
}

export default PlanRecipeSheet;
