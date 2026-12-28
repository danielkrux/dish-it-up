import { useEffect, useMemo, useState } from "react";
import type { Recipe } from "~/features/recipe/recipe.types";
import { getAppleAIAvailability } from "../../../../modules/dish-ai";
import {
  buildRecipeTimersKey,
  getCachedRecipeTimers,
  getOrFetchRecipeTimers,
} from "../cookModeAI";
import { extractStepTimersFallback, mergeStepTimers } from "../timerMatcher";
import type { ParsedStepTimer } from "../timerTypes";

export default function useCookStepTimers(
  recipe: Recipe | undefined,
): Record<number, ParsedStepTimer[]> {
  const cacheKey = useMemo(() => buildRecipeTimersKey(recipe), [recipe]);

  const [aiState, setAiState] = useState<{
    key: string | null;
    timers: Record<number, ParsedStepTimer[]> | null;
  }>(() => ({
    key: cacheKey,
    timers: getCachedRecipeTimers(recipe),
  }));

  useEffect(() => {
    if (!cacheKey || !recipe) {
      return;
    }

    const cached = getCachedRecipeTimers(recipe);
    if (cached) {
      return;
    }

    if (getAppleAIAvailability() !== "available") {
      return;
    }

    let cancelled = false;

    void getOrFetchRecipeTimers(recipe).then((timers) => {
      if (cancelled || !timers) return;
      setAiState({ key: cacheKey, timers });
    });

    return () => {
      cancelled = true;
    };
  }, [cacheKey, recipe]);

  return useMemo(() => {
    const fallbackMap: Record<number, ParsedStepTimer[]> = {};
    const instructions = recipe?.instructions ?? [];
    const recipeId = recipe?.id ?? "recipe";

    for (let i = 0; i < instructions.length; i++) {
      const found = extractStepTimersFallback(recipeId, instructions[i], i);
      if (found.length) {
        fallbackMap[i] = found;
      }
    }

    const resolvedAI =
      cacheKey && aiState.key === cacheKey
        ? aiState.timers
        : getCachedRecipeTimers(recipe);

    if (resolvedAI) {
      return mergeStepTimers(resolvedAI, fallbackMap, instructions.length);
    }

    return fallbackMap;
  }, [aiState, cacheKey, recipe]);
}
