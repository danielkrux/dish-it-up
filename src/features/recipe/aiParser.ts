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

const QUANTITY_CUE_REGEX =
  /\d|[¼½¾⅓⅔⅛⅜⅝⅞]|(?<![\p{L}\p{N}])(?:one|two|three|four|five|six|seven|eight|nine|ten|twelve|half|quarter|twee|drie|vier|vijf|zes|zeven|acht|negen|tien|twaalf|halve|kwart)(?![\p{L}\p{N}])/iu;

function extractWords(text: string): string[] {
  return text.normalize("NFKC").toLowerCase().match(/\p{L}+/gu) ?? [];
}

function isNameGroundedInSource(aiName: string, originalText: string): boolean {
  const aiWords = extractWords(aiName);
  if (!aiWords.length) return false;
  const sourceWords = new Set(extractWords(originalText));
  return aiWords.every((word) => sourceWords.has(word));
}

function hasQuantityCue(text: string): boolean {
  return QUANTITY_CUE_REGEX.test(text);
}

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

  const results = lines.map(parseIngredientLine);
  const unresolvedIndices: number[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (results[i].amount === null) {
      unresolvedIndices.push(i);
    }
  }

  if (
    unresolvedIndices.length === 0 ||
    getAppleAIAvailability() !== "available"
  ) {
    return {
      ingredients: results,
      source: "rules",
    };
  }

  let usedAI = false;

  for (let start = 0; start < unresolvedIndices.length; start += BATCH_SIZE) {
    const batchIndices = unresolvedIndices.slice(start, start + BATCH_SIZE);
    const batchLines = batchIndices.map((idx) => lines[idx]);

    try {
      const parsed = await parseIngredientsWithAppleAI(batchLines);
      if (!Array.isArray(parsed) || parsed.length !== batchLines.length) {
        continue;
      }

      usedAI = true;
      for (let j = 0; j < batchIndices.length; j++) {
        const lineIndex = batchIndices[j];
        const originalText = lines[lineIndex];
        const aiItem = parsed[j];
        const deterministic = results[lineIndex];

        const aiName =
          typeof aiItem?.name === "string" ? capitalizeName(aiItem.name) : "";
        const name =
          aiName && isNameGroundedInSource(aiName, originalText)
            ? aiName
            : deterministic.name;

        let amount: string | null = null;
        let unit: string | null = null;

        if (
          hasQuantityCue(originalText) &&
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
          results[lineIndex] = { name, amount, unit };
        }
      }
    } catch {
      // Keep deterministic results for this batch on error.
    }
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
