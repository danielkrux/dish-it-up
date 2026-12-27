import { parseIngredientAmount } from "../recipe/recipe.utils";
import type { Ingredient, IngredientCreate } from "../recipe/recipe.types";

export function formatScaledNumber(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded)
    ? String(rounded)
    : String(rounded).replace(/\.?0+$/, "");
}

export function scaleIngredientAmount(
  amount: string | null | undefined,
  multiplier: number,
): string | null {
  const trimmed = amount?.trim();
  if (!trimmed) return null;
  const parsed = parseIngredientAmount(trimmed);
  if (parsed === null || Number.isNaN(parsed)) {
    return trimmed;
  }
  return formatScaledNumber(parsed * multiplier);
}

export function formatGroceryLabel(
  item: {
    amount?: string | null;
    unit?: string | null;
    name?: string | null;
  },
  multiplier = 1,
): string {
  const scaledAmount = scaleIngredientAmount(item.amount, multiplier);
  return [scaledAmount, item.unit?.trim(), item.name?.trim()]
    .filter(Boolean)
    .join(" ");
}

export function mergeIngredientsForGroceries(
  ingredients: Ingredient[],
): IngredientCreate[] {
  const merged: IngredientCreate[] = [];

  for (const ingredient of ingredients) {
    const nameKey = ingredient.name.trim().toLowerCase();
    const unitKey = (ingredient.unit ?? "").trim().toLowerCase();
    const incomingAmount = parseIngredientAmount(ingredient.amount);

    const existingIndex = merged.findIndex(
      (entry) =>
        entry.name.trim().toLowerCase() === nameKey &&
        (entry.unit ?? "").trim().toLowerCase() === unitKey,
    );

    if (existingIndex === -1) {
      merged.push({
        name: ingredient.name.trim(),
        amount:
          incomingAmount !== null && !Number.isNaN(incomingAmount)
            ? formatScaledNumber(incomingAmount)
            : (ingredient.amount?.trim() || null),
        unit: ingredient.unit?.trim() || null,
      });
      continue;
    }

    const existing = merged[existingIndex];
    const existingAmount = parseIngredientAmount(existing.amount ?? null);

    if (
      existingAmount !== null &&
      !Number.isNaN(existingAmount) &&
      incomingAmount !== null &&
      !Number.isNaN(incomingAmount)
    ) {
      merged[existingIndex] = {
        ...existing,
        amount: formatScaledNumber(existingAmount + incomingAmount),
      };
    } else if (!existing.amount && ingredient.amount?.trim()) {
      merged[existingIndex] = {
        ...existing,
        amount: ingredient.amount.trim(),
      };
    }
  }

  return merged;
}
