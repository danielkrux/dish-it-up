import { useEffect, useMemo, useState } from "react";
import type { Recipe } from "~/features/recipe/recipe.types";
import { getAppleAIAvailability } from "../../../../modules/dish-ai";
import {
  buildRecipeMatchKey,
  getCachedRecipeAliases,
  getOrFetchRecipeAliases,
} from "../cookModeAI";
import {
  type StepIngredientMatch,
  matchStepIngredientsDeterministic,
  matchStepWithIngredientAliases,
} from "../utils";

export default function useCookModeMatches(
  recipe: Recipe | undefined,
): Record<number, StepIngredientMatch> {
  const cacheKey = useMemo(() => buildRecipeMatchKey(recipe), [recipe]);

  const [aiState, setAiState] = useState<{
    key: string | null;
    aliases: Record<string, string[]> | null;
  }>(() => ({
    key: cacheKey,
    aliases: getCachedRecipeAliases(recipe),
  }));

  useEffect(() => {
    if (!cacheKey || !recipe) {
      return;
    }

    const cached = getCachedRecipeAliases(recipe);
    if (cached) {
      setAiState((prev) =>
        prev.key === cacheKey && prev.aliases === cached
          ? prev
          : { key: cacheKey, aliases: cached },
      );
      return;
    }

    if (getAppleAIAvailability() !== "available") {
      return;
    }

    let cancelled = false;

    void getOrFetchRecipeAliases(recipe).then((aliases) => {
      if (cancelled || !aliases) return;
      setAiState({ key: cacheKey, aliases });
    });

    return () => {
      cancelled = true;
    };
  }, [cacheKey, recipe]);

  return useMemo(() => {
    const map: Record<number, StepIngredientMatch> = {};
    const instructions = recipe?.instructions ?? [];
    const ingredients = recipe?.ingredients ?? [];
    const resolvedAliases =
      cacheKey && aiState.key === cacheKey
        ? aiState.aliases
        : getCachedRecipeAliases(recipe);

    for (let i = 0; i < instructions.length; i++) {
      map[i] = resolvedAliases
        ? matchStepWithIngredientAliases(
            instructions[i],
            ingredients,
            resolvedAliases,
          )
        : matchStepIngredientsDeterministic(instructions[i], ingredients);
    }
    return map;
  }, [aiState, cacheKey, recipe]);
}
