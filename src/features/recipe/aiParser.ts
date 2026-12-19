import {
  enrichRecipeMetaWithAppleAI,
  getAppleAIAvailability,
  parseIngredientsWithAppleAI,
} from "../../../modules/dish-ai";
import {
  type ParsedIngredient,
  normalizeAmountAndUnit,
  parseIngredientLine,
} from "./ingredientParser";
import {
  type ExistingCategory,
  inferRecipeYieldFromText,
  matchExistingCategories,
  normalizeRecipeYield,
  normalizeTotalTime,
  suggestCategoriesDeterministic,
} from "./metaParser";

export type IngredientParserSource = "apple-ai" | "rules";

export type SmartParseResult = {
  ingredients: ParsedIngredient[];
  source: IngredientParserSource;
};

export type EnrichRecipeMetaInput = {
  name: string;
  description: string | null;
  ingredientLines: string[];
  instructions?: string[];
  rawYield: string | null;
  rawTime: string | null;
  existingCategories: ExistingCategory[];
};

export type EnrichRecipeMetaResult = {
  categories: ExistingCategory[];
  recipeYield: string | null;
  totalTime: string | null;
  source: IngredientParserSource;
};

const BATCH_SIZE = 15;

function capitalizeName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "";
  return trimmed[0].toUpperCase() + trimmed.slice(1);
}

function isCleanYield(value: string | null): boolean {
  return value === null || /^\d+$/.test(value);
}

function isCleanTime(value: string | null): boolean {
  return value === null || /^\d+\s+(?:hr|min)(?:\s+\d+\s+min)?$/.test(value);
}

export async function parseIngredientsSmart(
  rawLines: string[]
): Promise<SmartParseResult> {
  const lines = rawLines.map((line) => line.trim()).filter(Boolean);
  if (!lines.length) {
    return { ingredients: [], source: "rules" };
  }

  if (getAppleAIAvailability() !== "available") {
    return {
      ingredients: lines.map(parseIngredientLine),
      source: "rules",
    };
  }

  const results: ParsedIngredient[] = [];
  let usedAI = false;

  for (let start = 0; start < lines.length; start += BATCH_SIZE) {
    const batch = lines.slice(start, start + BATCH_SIZE);

    try {
      const parsed = await parseIngredientsWithAppleAI(batch);
      if (!Array.isArray(parsed) || parsed.length !== batch.length) {
        results.push(...batch.map(parseIngredientLine));
        continue;
      }

      usedAI = true;
      for (let i = 0; i < batch.length; i++) {
        const originalText = batch[i];
        const aiItem = parsed[i];
        const deterministic = parseIngredientLine(originalText);

        const aiName =
          typeof aiItem?.name === "string" ? capitalizeName(aiItem.name) : "";
        const name = aiName || deterministic.name;

        let amount: string | null = null;
        let unit: string | null = null;

        if (deterministic.amount !== null) {
          amount = deterministic.amount;
          unit = deterministic.unit;
        } else if (
          typeof aiItem?.amount === "number" &&
          Number.isFinite(aiItem.amount) &&
          aiItem.amount > 0
        ) {
          const converted = normalizeAmountAndUnit(
            aiItem.amount,
            typeof aiItem.unit === "string" ? aiItem.unit : null
          );
          amount = converted.amount;
          unit = converted.unit;
        }

        if (name) {
          results.push({ name, amount, unit });
        } else if (deterministic.name) {
          results.push(deterministic);
        }
      }
    } catch {
      results.push(...batch.map(parseIngredientLine));
    }
  }

  if (!results.length) {
    return {
      ingredients: lines.map(parseIngredientLine),
      source: "rules",
    };
  }

  return {
    ingredients: results,
    source: usedAI ? "apple-ai" : "rules",
  };
}

export async function enrichRecipeMetaSmart(
  input: EnrichRecipeMetaInput
): Promise<EnrichRecipeMetaResult> {
  const normalizedRawYield = normalizeRecipeYield(input.rawYield);
  const inferredYield = inferRecipeYieldFromText([
    input.description,
    ...(input.instructions ?? []),
  ]);
  const fallbackYield = normalizedRawYield ?? inferredYield;
  const fallbackTime = normalizeTotalTime(input.rawTime);
  const fallbackCategories = suggestCategoriesDeterministic({
    name: input.name,
    description: input.description,
    ingredientLines: input.ingredientLines,
    instructions: input.instructions,
    existingCategories: input.existingCategories,
  });

  if (getAppleAIAvailability() !== "available") {
    return {
      categories: fallbackCategories,
      recipeYield: fallbackYield,
      totalTime: fallbackTime,
      source: "rules",
    };
  }

  const timeAlreadyClean = !input.rawTime || isCleanTime(fallbackTime);

  if (
    input.existingCategories.length === 0 &&
    fallbackYield !== null &&
    isCleanYield(fallbackYield) &&
    timeAlreadyClean
  ) {
    return {
      categories: [],
      recipeYield: fallbackYield,
      totalTime: fallbackTime,
      source: "rules",
    };
  }

  try {
    const instructionExcerpt =
      !input.rawYield && input.instructions?.length
        ? input.instructions.join(" ").slice(0, 600)
        : "";
    const descriptionForAI = instructionExcerpt
      ? [input.description ?? "", `Instructions excerpt: ${instructionExcerpt}`]
          .filter(Boolean)
          .join("\n")
      : input.description;

    const aiMeta = await enrichRecipeMetaWithAppleAI({
      name: input.name,
      description: descriptionForAI,
      ingredients: input.ingredientLines,
      rawYield: input.rawYield,
      rawTime: input.rawTime,
      categories: input.existingCategories.map((c) => c.name),
    });

    const categories = matchExistingCategories(
      Array.isArray(aiMeta?.categories) ? aiMeta.categories : [],
      input.existingCategories
    );

    const normalizedAIYield = normalizeRecipeYield(aiMeta?.recipeYield);
    const normalizedAITime = normalizeTotalTime(aiMeta?.totalTime);

    const recipeYield = isCleanYield(fallbackYield)
      ? fallbackYield ?? normalizedAIYield
      : normalizedAIYield ?? fallbackYield;

    const totalTime = isCleanTime(fallbackTime)
      ? fallbackTime ?? normalizedAITime
      : normalizedAITime ?? fallbackTime;

    return {
      categories,
      recipeYield,
      totalTime,
      source: "apple-ai",
    };
  } catch {
    return {
      categories: fallbackCategories,
      recipeYield: fallbackYield,
      totalTime: fallbackTime,
      source: "rules",
    };
  }
}
