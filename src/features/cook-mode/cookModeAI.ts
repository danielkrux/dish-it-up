import {
  getAppleAIAvailability,
  mapRecipeIngredientAliasesWithAppleAI,
} from "../../../modules/dish-ai";
import type { Recipe } from "~/features/recipe/recipe.types";
import { sanitizeRecipeAliases } from "./utils";

const recipeAliasCache = new Map<string, Record<string, string[]>>();
const inFlightAliasRequests = new Map<
  string,
  Promise<Record<string, string[]> | null>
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

export function getCachedRecipeAliases(
  recipe: Recipe | undefined
): Record<string, string[]> | null {
  const key = buildRecipeMatchKey(recipe);
  if (!key) return null;
  return recipeAliasCache.get(key) ?? null;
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

export function prefetchRecipeCookMatches(recipe: Recipe | undefined): void {
  void getOrFetchRecipeAliases(recipe);
}

export function clearRecipeAliasCache(): void {
  recipeAliasCache.clear();
  inFlightAliasRequests.clear();
}
