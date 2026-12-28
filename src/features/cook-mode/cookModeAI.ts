import {
  extractCookStepTimersWithAppleAI,
  getAppleAIAvailability,
  mapRecipeIngredientAliasesWithAppleAI,
} from "../../../modules/dish-ai";
import type { Recipe } from "~/features/recipe/recipe.types";
import { sanitizeExtractedTimers } from "./timerMatcher";
import type { ParsedStepTimer } from "./timerTypes";
import { sanitizeRecipeAliases } from "./utils";

const recipeAliasCache = new Map<string, Record<string, string[]>>();
const inFlightAliasRequests = new Map<
  string,
  Promise<Record<string, string[]> | null>
>();

const recipeTimersCache = new Map<string, Record<number, ParsedStepTimer[]>>();
const inFlightTimersRequests = new Map<
  string,
  Promise<Record<number, ParsedStepTimer[]> | null>
>();

export function buildRecipeMatchKey(recipe: Recipe | undefined): string | null {
  if (!recipe?.instructions?.length || !recipe.ingredients?.length) {
    return null;
  }
  const instructionsKey = recipe.instructions.join("|");
  const ingredientsKey = recipe.ingredients
    .map((i) => `${i.id}:${i.name}`)
    .join("|");
  return `${recipe.id}:${instructionsKey}:${ingredientsKey}`;
}

export function buildRecipeTimersKey(recipe: Recipe | undefined): string | null {
  if (!recipe?.instructions?.length) {
    return null;
  }
  return `${recipe.id}:${recipe.instructions.join("|")}`;
}

export function getCachedRecipeAliases(
  recipe: Recipe | undefined
): Record<string, string[]> | null {
  const key = buildRecipeMatchKey(recipe);
  if (!key) return null;
  return recipeAliasCache.get(key) ?? null;
}

export function getCachedRecipeTimers(
  recipe: Recipe | undefined
): Record<number, ParsedStepTimer[]> | null {
  const key = buildRecipeTimersKey(recipe);
  if (!key) return null;
  return recipeTimersCache.get(key) ?? null;
}

export async function getOrFetchRecipeAliases(
  recipe: Recipe | undefined
): Promise<Record<string, string[]> | null> {
  const key = buildRecipeMatchKey(recipe);
  if (!key || !recipe?.instructions?.length || !recipe.ingredients?.length) {
    return null;
  }

  const cached = recipeAliasCache.get(key);
  if (cached) {
    return cached;
  }

  if (getAppleAIAvailability() !== "available") {
    return null;
  }

  const existingRequest = inFlightAliasRequests.get(key);
  if (existingRequest) {
    return existingRequest;
  }

  const request = (async () => {
    try {
      const rawEntries = await mapRecipeIngredientAliasesWithAppleAI(
        recipe.ingredients.map((item) => item.name),
        recipe.instructions
      );
      const sanitized = sanitizeRecipeAliases(
        recipe.ingredients,
        recipe.instructions,
        rawEntries
      );
      recipeAliasCache.set(key, sanitized);
      return sanitized;
    } catch {
      return null;
    } finally {
      inFlightAliasRequests.delete(key);
    }
  })();

  inFlightAliasRequests.set(key, request);
  return request;
}

export async function getOrFetchRecipeTimers(
  recipe: Recipe | undefined
): Promise<Record<number, ParsedStepTimer[]> | null> {
  const key = buildRecipeTimersKey(recipe);
  if (!key || !recipe?.instructions?.length) {
    return null;
  }

  const cached = recipeTimersCache.get(key);
  if (cached) {
    return cached;
  }

  if (getAppleAIAvailability() !== "available") {
    return null;
  }

  const existingRequest = inFlightTimersRequests.get(key);
  if (existingRequest) {
    return existingRequest;
  }

  const request = (async () => {
    try {
      const rawEntries = await extractCookStepTimersWithAppleAI(
        recipe.instructions
      );
      const sanitized = sanitizeExtractedTimers(
        recipe.id,
        recipe.instructions,
        rawEntries
      );
      recipeTimersCache.set(key, sanitized);
      return sanitized;
    } catch {
      return null;
    } finally {
      inFlightTimersRequests.delete(key);
    }
  })();

  inFlightTimersRequests.set(key, request);
  return request;
}

export function prefetchRecipeCookMatches(recipe: Recipe | undefined): void {
  // Run sequentially because Apple Intelligence serializes on-device generation.
  void (async () => {
    await getOrFetchRecipeAliases(recipe);
    await getOrFetchRecipeTimers(recipe);
  })();
}

export function clearRecipeAliasCache(): void {
  recipeAliasCache.clear();
  inFlightAliasRequests.clear();
  recipeTimersCache.clear();
  inFlightTimersRequests.clear();
}
