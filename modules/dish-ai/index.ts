import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

export type AppleAIAvailability =
  | "available"
  | "deviceNotEligible"
  | "appleIntelligenceNotEnabled"
  | "modelNotReady"
  | "unsupportedOS"
  | "nativeModuleMissing"
  | "unavailable";

export type ParsedIngredientAI = {
  name: string;
  amount: number | null;
  unit: string | null;
};

export type RecipeMetaAI = {
  categories: string[];
  recipeYield: string | null;
  totalTime: string | null;
};

export type RecipeIngredientAliasesAI = {
  ingredient: string;
  aliases: string[];
};

export type ExtractedStepTimerAI = {
  stepIndex: number;
  matchText: string;
  label: string;
  minSeconds: number;
  maxSeconds: number;
};

export type EnrichRecipeMetaInput = {
  name: string;
  description: string | null;
  ingredients: string[];
  rawYield: string | null;
  rawTime: string | null;
  categories: string[];
};

type DishAINativeModule = {
  getAvailability(): AppleAIAvailability;
  parseIngredients(lines: string[]): Promise<ParsedIngredientAI[]>;
  enrichRecipeMeta(
    name: string,
    description: string | null,
    ingredients: string[],
    rawYield: string | null,
    rawTime: string | null,
    categories: string[]
  ): Promise<RecipeMetaAI>;
  mapRecipeIngredientAliases(
    ingredients: string[],
    instructions: string[]
  ): Promise<RecipeIngredientAliasesAI[]>;
  extractCookStepTimers(instructions: string[]): Promise<ExtractedStepTimerAI[]>;
};

const nativeModule =
  Platform.OS === "ios"
    ? requireOptionalNativeModule<DishAINativeModule>("DishAI")
    : null;

export function getAppleAIAvailability(): AppleAIAvailability {
  if (!nativeModule) return "nativeModuleMissing";
  try {
    return nativeModule.getAvailability();
  } catch {
    return "unavailable";
  }
}

export async function parseIngredientsWithAppleAI(
  lines: string[]
): Promise<ParsedIngredientAI[]> {
  if (!nativeModule) {
    throw new Error("DishAI native module is not available in this build.");
  }
  return nativeModule.parseIngredients(lines);
}

export async function enrichRecipeMetaWithAppleAI(
  input: EnrichRecipeMetaInput
): Promise<RecipeMetaAI> {
  if (!nativeModule) {
    throw new Error("DishAI native module is not available in this build.");
  }
  return nativeModule.enrichRecipeMeta(
    input.name,
    input.description,
    input.ingredients,
    input.rawYield,
    input.rawTime,
    input.categories
  );
}

export async function mapRecipeIngredientAliasesWithAppleAI(
  ingredients: string[],
  instructions: string[]
): Promise<RecipeIngredientAliasesAI[]> {
  if (!nativeModule) {
    throw new Error("DishAI native module is not available in this build.");
  }
  return nativeModule.mapRecipeIngredientAliases(ingredients, instructions);
}

export async function extractCookStepTimersWithAppleAI(
  instructions: string[]
): Promise<ExtractedStepTimerAI[]> {
  if (!nativeModule) {
    throw new Error("DishAI native module is not available in this build.");
  }
  return nativeModule.extractCookStepTimers(instructions);
}
