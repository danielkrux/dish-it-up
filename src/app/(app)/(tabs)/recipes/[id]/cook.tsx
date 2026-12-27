import { impactAsync, ImpactFeedbackStyle } from "expo-haptics";
import { useKeepAwake } from "expo-keep-awake";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Platform, ScrollView, View } from "react-native";
import Toast from "react-native-toast-message";

import Button from "~/components/Button";
import IconButton from "~/components/IconButton";
import Text from "~/components/Text";
import IngredientsList from "~/features/cook-mode/components/IngredientsList";
import Instruction from "~/features/cook-mode/components/Instruction";
import useCookModeMatches from "~/features/cook-mode/hooks/useCookModeMatches";
import LogRecipe from "~/features/recipe/components/LogRecipe";
import useFetchRecipe from "~/features/recipe/hooks/useFetchRecipe";
import useSafeAreaInsets from "~/hooks/useSafeAreaInsets";
import { isTablet, useAppTheme } from "~/theme";

function Cook() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = params.id;
  const { data } = useFetchRecipe(id);
  const appTheme = useAppTheme();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [completedIds, setCompletedIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [showAllIngredients, setShowAllIngredients] = useState(false);
  const [logSheetOpen, setLogSheetOpen] = useState(false);

  const stepMatches = useCookModeMatches(data, currentIndex);
  const insets = useSafeAreaInsets();

  useKeepAwake();

  const instructions = data?.instructions ?? [];
  const totalSteps = instructions.length;
  const isLastStep = totalSteps > 0 && currentIndex >= totalSteps - 1;
  const currentInstruction = instructions[currentIndex] ?? "";
  const progressRatio =
    totalSteps > 0 ? Math.min(1, (currentIndex + 1) / totalSteps) : 0;

  const toggleIngredient = useCallback((ingredientId: string) => {
    setCompletedIds((prev) => {
      const next = new Set(prev);
      if (next.has(ingredientId)) {
        next.delete(ingredientId);
      } else {
        next.add(ingredientId);
      }
      return next;
    });
  }, []);

  function goToStep(nextIndex: number) {
    if (Platform.OS !== "web") {
      impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
    }
    setCurrentIndex(nextIndex);
  }

  function handlePrevious() {
    if (currentIndex > 0) {
      goToStep(currentIndex - 1);
    }
  }

  function handleNext() {
    if (isLastStep || totalSteps === 0) {
      setLogSheetOpen(true);
      return;
    }
    goToStep(currentIndex + 1);
  }

  function handleLogSave() {
    router.back();
    Toast.show({
      type: "success",
      text1: "Recipe logged!",
    });
  }

  return (
    <View className="flex-1 bg-background pt-safe">
      <View className="flex-row items-center justify-between px-5 pb-2">
        <IconButton
          icon="X"
          size="md"
          accessibilityLabel="Exit cooking"
          onPress={() => router.back()}
        />
        <Text variant="body" weight="bold">
          {totalSteps > 0
            ? `Step ${currentIndex + 1} of ${totalSteps}`
            : (data?.name ?? "Cooking")}
        </Text>
        <Button
          label="Done"
          size="sm"
          variant="ghost"
          fullWidth={false}
          onPress={() => setLogSheetOpen(true)}
        />
      </View>

      <View className="mx-5 mt-2 mb-4 h-[5px] rounded-full bg-surface overflow-hidden">
        <View
          className="h-full rounded-full bg-primary"
          style={{ width: `${Math.round(progressRatio * 100)}%` }}
        />
      </View>

      {isTablet ? (
        <View className="flex-1 flex-row px-6 gap-8">
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ paddingTop: 16, paddingBottom: 32 }}
            showsVerticalScrollIndicator={false}
          >
            {currentInstruction ? (
              <Instruction
                instruction={currentInstruction}
                ingredients={data?.ingredients}
                match={stepMatches[currentIndex]}
              />
            ) : (
              <Text variant="body" tone="secondary">
                No cooking instructions for this recipe yet.
              </Text>
            )}
          </ScrollView>
          <ScrollView
            className="flex-[0.65]"
            contentContainerStyle={{ paddingTop: 16, paddingBottom: 32 }}
            showsVerticalScrollIndicator={false}
          >
            <IngredientsList
              currentInstruction={currentInstruction}
              ingredients={data?.ingredients}
              matchedIngredientIds={stepMatches[currentIndex]?.ingredientIds}
              completedIds={completedIds}
              onToggleIngredient={toggleIngredient}
              expanded
              showToggle={false}
              onToggleExpanded={() => {}}
            />
          </ScrollView>
        </View>
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 12,
            paddingBottom: 120,
          }}
          showsVerticalScrollIndicator={false}
        >
          {currentInstruction ? (
            <Instruction
              instruction={currentInstruction}
              ingredients={data?.ingredients}
              match={stepMatches[currentIndex]}
            />
          ) : (
            <Text variant="body" tone="secondary" className="mb-6">
              No cooking instructions for this recipe yet.
            </Text>
          )}
          <IngredientsList
            currentInstruction={currentInstruction}
            ingredients={data?.ingredients}
            matchedIngredientIds={stepMatches[currentIndex]?.ingredientIds}
            completedIds={completedIds}
            onToggleIngredient={toggleIngredient}
            expanded={showAllIngredients}
            onToggleExpanded={() => setShowAllIngredients((prev) => !prev)}
          />
        </ScrollView>
      )}

      <LinearGradient
        colors={[
          appTheme.isDark ? "transparent" : appTheme.colors.background + "60",
          appTheme.colors.background,
        ]}
        end={{ x: 0.5, y: 0.4 }}
        className="absolute bottom-0 px-6 w-full pt-10 pb-safe flex-row gap-4"
        pointerEvents="box-none"
      >
        {currentIndex > 0 ? (
          <IconButton
            icon="ArrowLeft"
            size="lg"
            accessibilityLabel="Previous step"
            className="border border-border"
            onPress={handlePrevious}
          />
        ) : null}
        <Button
          label={
            isLastStep || totalSteps === 0 ? "Finish cooking" : "Next step"
          }
          icon={isLastStep || totalSteps === 0 ? "Check" : "ArrowRight"}
          iconPosition={isLastStep || totalSteps === 0 ? "left" : "right"}
          variant="primary"
          fullWidth={false}
          className="flex-1"
          onPress={handleNext}
        />
      </LinearGradient>

      <LogRecipe
        open={logSheetOpen}
        onDismiss={() => setLogSheetOpen(false)}
        recipeId={data?.id}
        onSave={handleLogSave}
      />
    </View>
  );
}

export default Cook;
