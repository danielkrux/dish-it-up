import {
  getAppleAIAvailability,
  matchCookStepIngredientsWithAppleAI,
} from "../../../modules/dish-ai";
import {
  type CookIngredient,
  type StepIngredientMatch,
  validateAndFilterPhrases,
} from "./utils";

export async function matchStepIngredientsWithAI(
  instruction: string,
  ingredients: CookIngredient[]
): Promise<StepIngredientMatch | null> {
  const trimmedInstruction = instruction.trim();
  if (!trimmedInstruction || !ingredients.length) {
    return null;
  }

  if (getAppleAIAvailability() !== "available") {
    return null;
  }

  try {
    const result = await matchCookStepIngredientsWithAppleAI(
      trimmedInstruction,
      ingredients.map((item) => item.name)
    );

    const seenIds = new Set<number>();
    const ingredientIds: number[] = [];

    if (Array.isArray(result?.ingredientIndices)) {
      for (const index of result.ingredientIndices) {
        if (
          typeof index === "number" &&
          Number.isInteger(index) &&
          index >= 0 &&
          index < ingredients.length
        ) {
          const id = ingredients[index].id;
          if (!seenIds.has(id)) {
            seenIds.add(id);
            ingredientIds.push(id);
          }
        }
      }
    }

    const phrases = Array.isArray(result?.phrases)
      ? validateAndFilterPhrases(trimmedInstruction, result.phrases)
      : [];

    return { ingredientIds, phrases };
  } catch {
    return null;
  }
}
