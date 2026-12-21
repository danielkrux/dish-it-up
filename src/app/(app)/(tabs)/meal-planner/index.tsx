import { useQuery } from "@tanstack/react-query";
import { format, isSameDay } from "date-fns";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { groupBy } from "lodash";
import { useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import Toast from "react-native-toast-message";

import Button from "~/components/Button";
import Icon from "~/components/Icon";
import IconButton from "~/components/IconButton";
import { Pressable } from "~/components/Pressable";
import { SegmentedPicker } from "~/components/SegmentedPicker";
import Text from "~/components/Text";
import { MEAL_PLAN_QUERY_KEY } from "~/features/app/app.constants";
import { formatRecipeTime } from "~/features/home/home.utils";
import { MealPlanManageSheet } from "~/features/meal-planner/components/MealPlanManageSheet";
import { MealPlanNoteModal } from "~/features/meal-planner/components/MealPlanNoteModal";
import RecipeSelectDialog from "~/features/meal-planner/components/RecipeSelectDialog.web";
import { fetchMealPlan } from "~/features/meal-planner/mealPlanner.service";
import type { MealPlan } from "~/features/meal-planner/mealPlanner.types";
import {
  formatWeekRange,
  getWeekDates,
  getWeekRecipeIds,
  parseDateKey,
  shiftWeek,
  toDateKey,
} from "~/features/meal-planner/mealPlanner.utils";
import { formatRecipeYield } from "~/features/recipe/recipe.utils";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { isWeb } from "~/theme";
import { cn } from "~/utils/tailwind";

type PlannerView = "week" | "day";

function MealThumb({ imageUri, size = 46 }: { imageUri?: string; size?: number }) {
  const appTheme = useAppTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderCurve: "continuous",
      }}
      className="rounded-xl overflow-hidden bg-surface items-center justify-center"
    >
      {imageUri ? (
        <Image
          source={imageUri}
          contentFit="cover"
          style={{ width: "100%", height: "100%" }}
        />
      ) : (
        <Icon name="ChefHat" size={20} color={appTheme.colors.accent} />
      )}
    </View>
  );
}

function MealPlanner() {
  const params = useLocalSearchParams<{ date?: string; view?: string }>();
  const router = useRouter();
  const appTheme = useAppTheme();

  const [view, setView] = useState<PlannerView>(
    params.view === "day" ? "day" : "week",
  );
  const [selectedDate, setSelectedDate] = useState<Date>(() =>
    parseDateKey(params.date),
  );
  const [noteSheetOpen, setNoteSheetOpen] = useState(false);
  const [noteDate, setNoteDate] = useState<Date>(() => parseDateKey());
  const [editingNote, setEditingNote] = useState<MealPlan | undefined>();
  const [managingMeal, setManagingMeal] = useState<{
    plan: MealPlan;
    date: Date;
  } | null>(null);

  const paramsKey =
    params.date || params.view
      ? `${params.date ?? ""}|${params.view ?? ""}`
      : null;
  const [lastParamsKey, setLastParamsKey] = useState<string | null>(paramsKey);

  if (paramsKey && paramsKey !== lastParamsKey) {
    setLastParamsKey(paramsKey);
    if (params.date) {
      setSelectedDate(parseDateKey(params.date));
    }
    if (params.view === "day" || params.view === "week") {
      setView(params.view);
    }
  }

  const today = useMemo(() => parseDateKey(), []);
  const weekDates = useMemo(() => getWeekDates(selectedDate), [selectedDate]);
  const weekRangeLabel = useMemo(
    () => formatWeekRange(weekDates),
    [weekDates],
  );

  const { data: allPlans = [] } = useQuery([MEAL_PLAN_QUERY_KEY], () =>
    fetchMealPlan(),
  );

  const plansByDate = useMemo(
    () => groupBy(allPlans, (item) => item.date),
    [allPlans],
  );

  const weekRecipeIds = useMemo(
    () => getWeekRecipeIds(plansByDate, weekDates),
    [plansByDate, weekDates],
  );

  const selectedDateKey = toDateKey(selectedDate);
  const selectedDayPlans = plansByDate[selectedDateKey] ?? [];

  function handleOpenAdd(date: Date, mode: "recipe" | "note" = "recipe") {
    if (isWeb) {
      router.navigate({
        pathname: "/meal-planner",
        params: { date: toDateKey(date), note: "false" },
      });
      return;
    }

    router.navigate({
      pathname: "/meal-planner/select-recipe",
      params: { date: toDateKey(date), mode },
    });
  }

  function handleEditNote(date: Date, plan: MealPlan) {
    setNoteDate(date);
    setEditingNote(plan);
    setNoteSheetOpen(true);
  }

  function handleCreateGroceryList() {
    if (!weekRecipeIds.length) {
      Toast.show({
        type: "error",
        text1: "No recipes planned this week",
        text2: "Plan a recipe to build this week’s grocery list.",
      });
      return;
    }

    router.navigate(`/meal-planner/grocery-list?ids=${weekRecipeIds.join(",")}`);
  }

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: 112,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="gap-4 mb-3">
          <SegmentedPicker
            value={view}
            options={[
              { value: "week", label: "Week" },
              { value: "day", label: "Day" },
            ]}
            accessibilityLabel="Meal planner view"
            onChange={setView}
          />

          <View className="flex-row items-center justify-between">
            <IconButton
              icon="ChevronLeft"
              size="md"
              ghost
              accessibilityLabel="Previous week"
              onPress={() => setSelectedDate((prev) => shiftWeek(prev, -1))}
            />
            <Text variant="body" weight="bold">
              {weekRangeLabel}
            </Text>
            <IconButton
              icon="ChevronRight"
              size="md"
              ghost
              accessibilityLabel="Next week"
              onPress={() => setSelectedDate((prev) => shiftWeek(prev, 1))}
            />
          </View>
        </View>

        {view === "week" ? (
          <View>
            {weekDates.map((date) => {
              const dateKey = toDateKey(date);
              const dayPlans = plansByDate[dateKey] ?? [];
              const isToday = isSameDay(date, today);

              return (
                <View
                  key={dateKey}
                  className="flex-row items-center gap-3 border-t border-border py-2.5 min-h-[64px]"
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`View ${format(date, "EEEE, d MMM")}`}
                    onPress={() => {
                      setSelectedDate(date);
                      setView("day");
                    }}
                    style={{ borderCurve: "continuous" }}
                    className={cn(
                      "w-[46px] py-1.5 rounded-[13px] items-center justify-center",
                      isToday ? "bg-primary" : "bg-transparent",
                    )}
                  >
                    <Text
                      variant="footnote"
                      weight="bold"
                      tone={isToday ? "onPrimary" : "secondary"}
                    >
                      {format(date, "EEE")}
                    </Text>
                    <Text
                      className={cn(
                        "font-body-bold text-[18px] leading-[22px]",
                        isToday ? "text-on-primary" : "text-foreground",
                      )}
                    >
                      {format(date, "d")}
                    </Text>
                  </Pressable>

                  <View className="flex-1 gap-2">
                    {dayPlans.length > 0 ? (
                      dayPlans.map((plan) => {
                        if (plan.note) {
                          return (
                            <Pressable
                              key={plan.id}
                              accessibilityRole="button"
                              accessibilityLabel={`${format(date, "EEEE")}: ${plan.note}`}
                              onPress={() => handleEditNote(date, plan)}
                              className="flex-row items-center gap-2.5 min-h-[44px]"
                            >
                              <Icon
                                name="NotebookPen"
                                size={18}
                                color={appTheme.colors.highlightForeground}
                              />
                              <Text
                                variant="body"
                                tone="secondary"
                                className="flex-1"
                                numberOfLines={2}
                              >
                                {plan.note}
                              </Text>
                            </Pressable>
                          );
                        }

                        return (
                          <Pressable
                            key={plan.id}
                            accessibilityRole="button"
                            accessibilityLabel={`${format(date, "EEEE")}: ${plan.recipe?.name ?? "Recipe"}`}
                            onPress={() => setManagingMeal({ plan, date })}
                            className="flex-row items-center gap-2.5 min-h-[46px]"
                          >
                            <MealThumb imageUri={plan.recipe?.images?.[0]} />
                            <Text
                              variant="body"
                              weight="bold"
                              className="flex-1"
                              numberOfLines={2}
                            >
                              {plan.recipe?.name ?? "Recipe"}
                            </Text>
                          </Pressable>
                        );
                      })
                    ) : (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Add meal for ${format(date, "EEEE")}`}
                        onPress={() => handleOpenAdd(date)}
                        className="flex-row items-center gap-2 min-h-[44px]"
                      >
                        <Icon
                          name="Plus"
                          size={17}
                          color={appTheme.colors.muted}
                        />
                        <Text variant="body" tone="secondary">
                          Plan a meal
                        </Text>
                      </Pressable>
                    )}
                  </View>

                  {dayPlans.length > 0 ? (
                    <IconButton
                      icon="ChevronRight"
                      size="sm"
                      ghost
                      accessibilityLabel={`Open ${format(date, "EEEE")}`}
                      onPress={() => {
                        setSelectedDate(date);
                        setView("day");
                      }}
                    />
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : (
          <View className="gap-4">
            <View className="flex-row gap-1">
              {weekDates.map((date) => {
                const dateKey = toDateKey(date);
                const isSelected = isSameDay(date, selectedDate);
                const hasMeals = (plansByDate[dateKey]?.length ?? 0) > 0;

                return (
                  <Pressable
                    key={dateKey}
                    accessibilityRole="button"
                    accessibilityLabel={format(date, "EEEE, d MMM")}
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => setSelectedDate(date)}
                    style={{ borderCurve: "continuous" }}
                    className={cn(
                      "flex-1 h-[68px] rounded-[14px] items-center justify-center gap-0.5",
                      isSelected ? "bg-primary" : "bg-transparent",
                    )}
                  >
                    <Text
                      variant="footnote"
                      weight="bold"
                      tone={isSelected ? "onPrimary" : "secondary"}
                    >
                      {format(date, "EEE")}
                    </Text>
                    <Text
                      className={cn(
                        "font-body-bold text-[18px] leading-[22px]",
                        isSelected ? "text-on-primary" : "text-foreground",
                      )}
                    >
                      {format(date, "d")}
                    </Text>
                    <View
                      className={cn(
                        "w-1.5 h-1.5 rounded-full mt-0.5",
                        hasMeals
                          ? isSelected
                            ? "bg-on-primary"
                            : "bg-muted"
                          : "bg-transparent",
                      )}
                    />
                  </Pressable>
                );
              })}
            </View>

            <Text variant="heading">
              {format(selectedDate, "EEEE, d MMM")}
            </Text>

            {selectedDayPlans.length > 0 ? (
              <View className="gap-4">
                {selectedDayPlans.map((plan) => {
                  if (plan.note) {
                    return (
                      <Pressable
                        key={plan.id}
                        accessibilityRole="button"
                        accessibilityLabel={`Edit note: ${plan.note}`}
                        onPress={() => handleEditNote(selectedDate, plan)}
                        style={{ borderCurve: "continuous" }}
                        className="flex-row items-center gap-3 rounded-2xl bg-surface px-4 py-4 min-h-[56px]"
                      >
                        <Icon
                          name="NotebookPen"
                          size={20}
                          color={appTheme.colors.highlightForeground}
                        />
                        <Text variant="body" className="flex-1">
                          {plan.note}
                        </Text>
                        <Icon
                          name="Pencil"
                          size={16}
                          color={appTheme.colors.muted}
                        />
                      </Pressable>
                    );
                  }

                  const recipe = plan.recipe;
                  const timeLabel = formatRecipeTime(recipe);
                  const yieldLabel = formatRecipeYield(
                    recipe?.servings,
                    recipe?.yieldText,
                  );

                  return (
                    <View key={plan.id} className="relative">
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={recipe?.name ?? "Recipe"}
                        onPress={() => {
                          if (plan.recipeId) {
                            router.navigate({
                              pathname: "/recipes/[id]",
                              params: { id: plan.recipeId },
                            });
                          }
                        }}
                        className="gap-2.5"
                      >
                        <View
                          style={{ borderCurve: "continuous" }}
                          className="h-[168px] rounded-[20px] overflow-hidden bg-surface items-center justify-center"
                        >
                          {recipe?.images?.[0] ? (
                            <Image
                              source={recipe.images[0]}
                              contentFit="cover"
                              style={{ width: "100%", height: "100%" }}
                            />
                          ) : (
                            <Icon
                              name="ChefHat"
                              size={36}
                              color={appTheme.colors.accent}
                            />
                          )}
                        </View>
                        <Text variant="subheading">
                          {recipe?.name ?? "Recipe"}
                        </Text>
                        {timeLabel || yieldLabel ? (
                          <View className="flex-row flex-wrap items-center gap-2">
                            {timeLabel ? (
                              <View className="flex-row items-center gap-1">
                                <Icon
                                  name="Clock"
                                  size={14}
                                  color={appTheme.colors.muted}
                                />
                                <Text variant="caption" tone="secondary">
                                  {timeLabel}
                                </Text>
                              </View>
                            ) : null}
                            {timeLabel && yieldLabel ? (
                              <Text variant="caption" tone="secondary">
                                ·
                              </Text>
                            ) : null}
                            {yieldLabel ? (
                              <View className="flex-row items-center gap-1">
                                <Icon
                                  name="UsersRound"
                                  size={14}
                                  color={appTheme.colors.muted}
                                />
                                <Text variant="caption" tone="secondary">
                                  {yieldLabel}
                                </Text>
                              </View>
                            ) : null}
                          </View>
                        ) : null}
                      </Pressable>

                      <IconButton
                        icon="Pencil"
                        size="sm"
                        accessibilityLabel={`Manage ${recipe?.name ?? "meal"}`}
                        onPress={() =>
                          setManagingMeal({ plan, date: selectedDate })
                        }
                        className="absolute top-2.5 right-2.5 bg-background"
                      />
                    </View>
                  );
                })}
              </View>
            ) : (
              <View
                style={{ borderCurve: "continuous" }}
                className="rounded-[18px] bg-highlight-surface py-10 px-6 items-center gap-2"
              >
                <Icon
                  name="Utensils"
                  size={30}
                  color={appTheme.colors.highlightForeground}
                />
                <Text variant="subheading" tone="highlight" className="mt-1">
                  What’s for dinner?
                </Text>
                <Text variant="caption" tone="secondary" className="text-center">
                  Choose a recipe or leave a note.
                </Text>
              </View>
            )}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add meal or note"
              onPress={() => handleOpenAdd(selectedDate)}
              style={{ borderCurve: "continuous" }}
              className="flex-row items-center justify-center gap-2 min-h-[48px] rounded-2xl border border-dashed border-border"
            >
              <Icon name="Plus" size={18} color={appTheme.colors.accent} />
              <Text variant="body" weight="bold" tone="accent">
                Add meal or note
              </Text>
            </Pressable>
          </View>
        )}

        <View className="mt-6">
          {weekRecipeIds.length > 0 ? (
            <Button
              label={`Shop this week · ${weekRecipeIds.length} recipe${weekRecipeIds.length === 1 ? "" : "s"}`}
              icon="ShoppingBasket"
              variant="primary"
              fullWidth
              onPress={handleCreateGroceryList}
            />
          ) : (
            <Text variant="caption" tone="secondary" className="text-center">
              Plan a recipe to build this week’s grocery list.
            </Text>
          )}
        </View>
      </ScrollView>

      <RecipeSelectDialog />
      <MealPlanNoteModal
        open={noteSheetOpen}
        date={noteDate}
        initialMealPlan={editingNote}
        onDismiss={() => {
          setNoteSheetOpen(false);
          setEditingNote(undefined);
        }}
      />
      <MealPlanManageSheet
        open={Boolean(managingMeal)}
        date={managingMeal?.date ?? selectedDate}
        mealPlan={managingMeal?.plan ?? null}
        onDismiss={() => setManagingMeal(null)}
      />
    </View>
  );
}

export default MealPlanner;
