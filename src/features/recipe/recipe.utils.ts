import { parseIngredientLine, parseNumericAmount } from "./ingredientParser";
import type { IngredientCreate, IngredientUpdate } from "./recipe.types";

export function findRecipeYieldAmount(recipeYield: string) {
  const numberRegex = new RegExp(/\d+/);
  const number = recipeYield.match(numberRegex);
  return number ? Number(number[0]) : null;
}

export function parseIngredientAmount(amount: string | null) {
  return parseNumericAmount(amount);
}

export function parseIngredients(
  _ingredients?: IngredientUpdate[] | IngredientCreate[]
): IngredientCreate[] {
  if (!_ingredients) return [];

  return _ingredients.map((ingredient, index) => {
    const order = ingredient.order ?? index;

    // Already-structured ingredients (e.g. parsed during import) must not be re-parsed.
    if (ingredient.amount !== undefined || ingredient.unit !== undefined) {
      return {
        ...ingredient,
        name: ingredient.name ?? "",
        order,
      };
    }

    const parsed = parseIngredientLine(ingredient.name ?? "");
    return {
      ...ingredient,
      name: parsed.name,
      amount: parsed.amount,
      unit: parsed.unit,
      order,
    };
  });
}

export function splitImagesByLocalAndRemote(
  images: string[] | null | undefined
) {
  if (!images) return { localImages: [], remoteImages: [] };

  const localImages = images.filter((image) => !image?.startsWith("https"));
  const remoteImages = images.filter((image) => image?.startsWith("https"));

  return { localImages, remoteImages };
}
