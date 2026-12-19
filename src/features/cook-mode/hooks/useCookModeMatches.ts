import { useEffect, useMemo, useState } from "react";
import { getAppleAIAvailability } from "../../../../modules/dish-ai";
import type { Recipe } from "~/features/recipe/recipe.types";
import { matchStepIngredientsWithAI } from "../cookModeAI";
import {
  type StepIngredientMatch,
  matchStepIngredientsDeterministic,
} from "../utils";

const stepMatchCache = new Map<string, Record<number, StepIngredientMatch>>();

function buildCacheKey(recipe: Recipe | undefined): string | null {
  if (!recipe?.instructions?.length || !recipe.ingredients?.length) {
    return null;
  }
  const instructionsKey = recipe.instructions.join("|");
  const ingredientsKey = recipe.ingredients
    .map((i) => `${i.id}:${i.name}`)
    .join("|");
  return `${recipe.id}:${instructionsKey}:${ingredientsKey}`;
}

function getOrderedStepIndices(total: number, startIndex: number): number[] {
  if (total <= 0) return [];
  const safeStart = Math.max(0, Math.min(startIndex, total - 1));
  const ordered: number[] = [safeStart];
  if (safeStart + 1 < total) {
    ordered.push(safeStart + 1);
  }
  for (let i = 0; i < total; i++) {
    if (!ordered.includes(i)) {
      ordered.push(i);
    }
  }
  return ordered;
}

export default function useCookModeMatches(
  recipe: Recipe | undefined,
  currentIndex: number
): Record<number, StepIngredientMatch> {
  const cacheKey = useMemo(() => buildCacheKey(recipe), [recipe]);

  const deterministicMatches = useMemo(() => {
    const map: Record<number, StepIngredientMatch> = {};
    const instructions = recipe?.instructions ?? [];
    const ingredients = recipe?.ingredients ?? [];
    for (let i = 0; i < instructions.length; i++) {
      map[i] = matchStepIngredientsDeterministic(instructions[i], ingredients);
    }
    return map;
  }, [recipe?.instructions, recipe?.ingredients]);

  const [aiState, setAiState] = useState<{
    key: string | null;
    matches: Record<number, StepIngredientMatch>;
  }>({
    key: null,
    matches: {},
  });

  useEffect(() => {
    if (!cacheKey || !recipe?.instructions?.length || !recipe.ingredients?.length) {
      return;
    }

    if (getAppleAIAvailability() !== "available") {
      return;
    }

    const cached = stepMatchCache.get(cacheKey) ?? {};
    const instructions = recipe.instructions;
    const ingredients = recipe.ingredients;
    const orderedIndices = getOrderedStepIndices(
      instructions.length,
      currentIndex
    );
    const pendingIndices = orderedIndices.filter((idx) => !(idx in cached));
    if (!pendingIndices.length) {
      return;
    }

    let cancelled = false;

    async function runSequentialMatching() {
      for (const stepIndex of pendingIndices) {
        if (cancelled) break;
        const instruction = instructions[stepIndex];
        const match = await matchStepIngredientsWithAI(
          instruction,
          ingredients
        );
        if (cancelled) break;
        if (!match) continue;

        const existing = stepMatchCache.get(cacheKey!) ?? {};
        const updated = { ...existing, [stepIndex]: match };
        stepMatchCache.set(cacheKey!, updated);
        setAiState({ key: cacheKey, matches: updated });
      }
    }

    void runSequentialMatching();

    return () => {
      cancelled = true;
    };
  }, [cacheKey, currentIndex, recipe?.instructions, recipe?.ingredients]);

  return useMemo(() => {
    if (!cacheKey) {
      return deterministicMatches;
    }
    const cached = stepMatchCache.get(cacheKey);
    const resolved =
      aiState.key === cacheKey ? aiState.matches : cached ?? undefined;
    if (!resolved) {
      return deterministicMatches;
    }
    return {
      ...deterministicMatches,
      ...resolved,
    };
  }, [aiState, cacheKey, deterministicMatches]);
}
