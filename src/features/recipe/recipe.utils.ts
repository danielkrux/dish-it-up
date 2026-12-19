import { parseIngredientLine, parseNumericAmount } from "./ingredientParser";
import type { IngredientCreate, IngredientUpdate } from "./recipe.types";

export function findRecipeYieldAmount(
  servings?: number | null,
  yieldText?: string | null,
): number | null {
  if (typeof servings === "number" && servings > 0) {
    return servings;
  }
  if (!yieldText) return null;
  const match = yieldText.match(/\d+/);
  return match ? Number(match[0]) : null;
}

export function formatRecipeYield(
  servings?: number | null,
  yieldText?: string | null,
): string | null {
  const trimmed = yieldText?.trim();
  if (trimmed) return trimmed;
  if (typeof servings === "number" && servings > 0) {
    return `${servings} servings`;
  }
  return null;
}

export function parseIngredientAmount(amount: string | null) {
  return parseNumericAmount(amount);
}

export function parseIngredients(
  _ingredients?: IngredientUpdate[] | IngredientCreate[],
): IngredientCreate[] {
  if (!_ingredients) return [];

  return _ingredients.map((ingredient, index) => {
    const position = ingredient.position ?? index;

    // Already-structured ingredients (e.g. parsed during import) must not be re-parsed.
    if (ingredient.amount !== undefined || ingredient.unit !== undefined) {
      return {
        ...ingredient,
        name: ingredient.name ?? "",
        position,
      };
    }

    const parsed = parseIngredientLine(ingredient.name ?? "");
    return {
      ...ingredient,
      name: parsed.name,
      amount: parsed.amount,
      unit: parsed.unit,
      position,
    };
  });
}
