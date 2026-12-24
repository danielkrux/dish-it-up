import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { type ReactNode, useMemo } from "react";
import { View } from "react-native";

import Button from "~/components/Button";
import Icon from "~/components/Icon";
import { Pressable } from "~/components/Pressable";
import ScrollView from "~/components/ScrollView";
import Text from "~/components/Text";
import { MEAL_PLAN_QUERY_KEY } from "~/features/app/app.constants";
import { fetchMealPlan } from "~/features/meal-planner/mealPlanner.service";
import useFetchRecipe from "~/features/recipe/hooks/useFetchRecipe";
import useContainerBreakpoint from "~/hooks/useContainerBreakpoint";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { formatRelativeWithoutTime, getNextSevenDays } from "~/utils/date";
import { cn } from "~/utils/tailwind";
import type { RecipeUpdate } from "../../recipe.types";
import Ingredients from "./Ingredients";
import Instructions from "./Instructions";
import Meta from "./Meta";

export default function RecipeDetail({
  id,
  formData,
  header,
  onOpenLogRecipe,
  onOpenPlanSheet,
  testID,
}: {
  id?: string;
  formData?: Partial<RecipeUpdate>;
  header?: ReactNode;
  onOpenLogRecipe?: () => void;
  onOpenPlanSheet?: () => void;
  testID?: string;
}) {
  const router = useRouter();
  const appTheme = useAppTheme();
  const fetchRecipe = useFetchRecipe(id);
  const { containerSize, onLayout, isLoading } = useContainerBreakpoint();

  const { data: mealPlans = [] } = useQuery(
    [MEAL_PLAN_QUERY_KEY],
    () => fetchMealPlan(),
    { enabled: Boolean(id) },
  );

  const data = { ...fetchRecipe.data, ...formData };
  const imageUri = data?.images?.[0];
  const categoryNames = (data?.categories ?? [])
    .map((c) => c.name?.trim())
    .filter((name): name is string => Boolean(name));

  const nextSevenDateKeys = useMemo(
    () => getNextSevenDays().map((day) => format(day, "yyyy-MM-dd")),
    [],
  );

  const upcomingPlannedDates = useMemo(() => {
    if (!id) return [];
    const seen = new Set<string>();
    for (const plan of mealPlans) {
      if (plan.recipeId === id && nextSevenDateKeys.includes(plan.date)) {
        seen.add(plan.date);
      }
    }
    return nextSevenDateKeys.filter((dateKey) => seen.has(dateKey));
  }, [id, mealPlans, nextSevenDateKeys]);

  const firstPlannedDate = upcomingPlannedDates[0];
  const plannedLabel = firstPlannedDate
    ? (() => {
        const [year, month, day] = firstPlannedDate.split("-").map(Number);
        const parsed = new Date(year, month - 1, day);
        const extraCount = upcomingPlannedDates.length - 1;
        return `Planned for ${formatRelativeWithoutTime(parsed)}${extraCount > 0 ? ` +${extraCount}` : ""}`;
      })()
    : null;

  const lastMadeLabel = data?.lastCookedAt
    ? (() => {
        const parsed = new Date(data.lastCookedAt);
        if (Number.isNaN(parsed.getTime())) return null;
        return `Last made ${format(parsed, "d MMM yyyy")}${data.rating ? ` · ${data.rating}/5` : ""}`;
      })()
    : null;

  const hero = (
    <View
      style={{ borderCurve: "continuous" }}
      className={cn(
        "rounded-[20px] overflow-hidden bg-surface items-center justify-center mb-4",
        imageUri ? "h-[216px]" : "h-[148px]",
      )}
    >
      {imageUri ? (
        <Image
          source={imageUri}
          contentFit="cover"
          transition={150}
          style={{ width: "100%", height: "100%" }}
        />
      ) : (
        <Icon name="ChefHat" size={40} color={appTheme.colors.accent} />
      )}
    </View>
  );

  if (containerSize === "lg") {
    return (
      <View testID={testID} className="px-10 flex-1 bg-background">
        <View className="flex-1 flex-row justify-evenly gap-12 pb-6">
          <ScrollView contentContainerClassName="pt-4 pb-8" className="flex-1">
            {hero}
            {data?.description ? (
              <Text variant="body" tone="secondary" className="mb-3">
                {data.description}
              </Text>
            ) : null}
            <Meta
              recipe={data}
              onPressRating={onOpenLogRecipe}
              className="mb-3"
            />
            {categoryNames.length ? (
              <Text variant="caption" tone="secondary" className="mb-4">
                {categoryNames.join(" · ")}
              </Text>
            ) : null}
          </ScrollView>
          <ScrollView
            contentContainerClassName="pt-4 pb-8"
            className="flex-[0.8]"
          >
            <Ingredients recipe={data} />
          </ScrollView>
          <ScrollView contentContainerClassName="pt-4 pb-8" className="flex-1">
            <Instructions recipe={data} />
          </ScrollView>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      testID={testID}
      onLayout={onLayout}
      contentInsetAdjustmentBehavior="automatic"
      className={cn("flex-1 bg-background px-5", isLoading && "opacity-0")}
      contentContainerClassName="pt-4 pb-20"
    >
      {header}
      {hero}
      <Text variant="title" className="mb-2">
        {data?.name}
      </Text>
      <Meta recipe={data} onPressRating={onOpenLogRecipe} className="mb-3" />
      {data?.description ? (
        <Text variant="body" tone="secondary" className="mb-3">
          {data.description}
        </Text>
      ) : null}
      {categoryNames.length ? (
        <Text variant="caption" tone="secondary" className="mb-4">
          {categoryNames.join(" · ")}
        </Text>
      ) : null}

      {id ? (
        <View className="gap-2.5 mb-2">
          <View className="flex-row gap-3">
            {onOpenPlanSheet ? (
              <Button
                label="Plan"
                icon="CalendarDays"
                variant="secondary"
                fullWidth={false}
                className="flex-1"
                onPress={onOpenPlanSheet}
              />
            ) : null}
            <Button
              label="Add to groceries"
              icon="ShoppingBasket"
              variant="secondary"
              fullWidth={false}
              className="flex-1"
              onPress={() => router.push(`/recipes/${id}/select-groceries`)}
            />
          </View>
          {plannedLabel && firstPlannedDate ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${plannedLabel}. Open in meal planner.`}
              onPress={() =>
                router.navigate({
                  pathname: "/meal-planner",
                  params: { date: firstPlannedDate, view: "day" },
                })
              }
              className="flex-row items-center gap-1.5 self-start py-1"
            >
              <Icon name="Check" size={16} color={appTheme.colors.accent} />
              <Text variant="caption" tone="accent" weight="bold">
                {plannedLabel}
              </Text>
              <Icon
                name="ChevronRight"
                size={15}
                color={appTheme.colors.accent}
              />
            </Pressable>
          ) : null}
          {lastMadeLabel ? (
            <Pressable
              accessibilityRole="button"
              disabled={!onOpenLogRecipe}
              onPress={onOpenLogRecipe}
              className="self-start"
            >
              <Text variant="caption" tone="secondary">
                {lastMadeLabel}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <Ingredients recipe={data} className="mt-6" />
      <Instructions recipe={data} className="mt-7 mb-4" />
    </ScrollView>
  );
}
