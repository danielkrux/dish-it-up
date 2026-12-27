export type ExistingCategory = {
  id: string;
  name: string;
};

const NULL_LIKE_VALUES = new Set([
  "nil",
  "null",
  "none",
  "n/a",
  "na",
  "undefined",
  "unknown",
]);

export function normalizeRecipeYield(
  raw: string | null | undefined
): string | null {
  const trimmed = (raw ?? "").trim();
  if (!trimmed || NULL_LIKE_VALUES.has(trimmed.toLowerCase())) return null;

  const match = trimmed.match(/\d+/);
  if (!match) return trimmed;

  const parsed = Number(match[0]);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;

  return String(parsed);
}

const YIELD_PATTERNS: RegExp[] = [
  /(?:voor|serves?|serving|porties?|personen)\s*(?:ca\.?\s*|ongeveer\s*)?(\d+)/i,
  /(\d+)\s*(?:-\s*\d+\s*)?(?:personen|porties|servings?|people)/i,
  /(?:verdeel\s+(?:het\s+deeg\s+)?in|maak(?:t)?|makes|yields?)\s+(?:ca\.?\s*|ongeveer\s*)?(\d+)\s*(?:bollen|deegbollen|stuks|pizza(?:'s|s)?|porties|pannenkoeken|wafels|koekjes|muffins|cupcakes|burgers|wraps|taco(?:'s|s)?)/i,
];

export function inferRecipeYieldFromText(
  texts: (string | null | undefined)[]
): string | null {
  for (const raw of texts) {
    const text = (raw ?? "").trim();
    if (!text) continue;
    for (const pattern of YIELD_PATTERNS) {
      const match = text.match(pattern);
      if (!match?.[1]) continue;
      const parsed = Number(match[1]);
      if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 100) {
        return String(parsed);
      }
    }
  }
  return null;
}

function formatDurationParts(hours: number, minutes: number): string | null {
  const totalMinutes = hours * 60 + minutes;
  if (totalMinutes <= 0) return null;

  const normalizedHours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;

  if (normalizedHours > 0 && remainingMinutes > 0) {
    return `${normalizedHours} hr ${remainingMinutes} min`;
  }
  if (normalizedHours > 0) {
    return `${normalizedHours} hr`;
  }
  return `${remainingMinutes} min`;
}

export function normalizeTotalTime(
  raw: string | null | undefined
): string | null {
  const trimmed = (raw ?? "").trim();
  if (!trimmed || NULL_LIKE_VALUES.has(trimmed.toLowerCase())) return null;

  // ISO 8601 duration (e.g. PT45M, PT1H30M, P0DT1H15M, PT0M)
  const isoMatch = trimmed.match(
    /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/i
  );
  if (isoMatch) {
    const days = Number(isoMatch[1] ?? 0);
    const hours = Number(isoMatch[2] ?? 0) + days * 24;
    const minutes = Number(isoMatch[3] ?? 0);
    return formatDurationParts(hours, minutes);
  }

  // Verbose English / Dutch hours & minutes strings
  const hoursMatch = trimmed.match(
    /(\d+)\s*(?:hours?|hrs?|h|uur|uren)(?!\p{L})/iu
  );
  const minutesMatch = trimmed.match(
    /(\d+)\s*(?:minutes?|mins?|minuten|min\.?|m)(?!\p{L})/iu
  );

  if (hoursMatch || minutesMatch) {
    const hours = hoursMatch ? Number(hoursMatch[1]) : 0;
    const minutes = minutesMatch ? Number(minutesMatch[1]) : 0;
    const formatted = formatDurationParts(hours, minutes);
    if (formatted) return formatted;
  }

  return trimmed;
}

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  dessert: [
    "dessert",
    "toetje",
    "toetjes",
    "mousse",
    "ijs",
    "taart",
    "cake",
    "tiramisu",
    "pudding",
    "brownie",
    "hemelse modder",
    "meringue",
    "chocolademousse",
  ],
  toetje: [
    "dessert",
    "toetje",
    "toetjes",
    "mousse",
    "ijs",
    "taart",
    "cake",
    "tiramisu",
    "pudding",
    "brownie",
    "hemelse modder",
    "meringue",
    "chocolademousse",
  ],
  toetjes: [
    "dessert",
    "toetje",
    "toetjes",
    "mousse",
    "ijs",
    "taart",
    "cake",
    "tiramisu",
    "pudding",
    "brownie",
    "hemelse modder",
    "meringue",
    "chocolademousse",
  ],
  bakken: [
    "bakken",
    "gebak",
    "taart",
    "cake",
    "koekjes",
    "kruidnoten",
    "pepernoten",
    "muffin",
    "brood",
    "deeg",
    "scones",
    "brownie",
    "meringue",
    "cupcake",
    "pizza",
  ],
  baking: [
    "bakken",
    "baking",
    "cake",
    "cookie",
    "cookies",
    "muffin",
    "bread",
    "dough",
    "scones",
    "brownie",
    "meringue",
    "cupcake",
    "pastry",
    "pie",
    "tart",
  ],
  ontbijt: [
    "ontbijt",
    "breakfast",
    "havermout",
    "granola",
    "pannenkoek",
    "pannenkoeken",
    "wafel",
    "wafels",
    "smoothie",
    "yoghurt",
    "ei",
    "omelet",
  ],
  breakfast: [
    "ontbijt",
    "breakfast",
    "oatmeal",
    "granola",
    "pancake",
    "pancakes",
    "waffle",
    "waffles",
    "smoothie",
    "yogurt",
    "omelette",
    "omelet",
  ],
  hoofdgerecht: [
    "hoofdgerecht",
    "avondeten",
    "dinner",
    "pizza",
    "pasta",
    "risotto",
    "curry",
    "soep",
    "ovenschotel",
    "stamppot",
    "wok",
    "rijst",
    "aardappel",
    "kip",
    "gehakt",
    "zalm",
    "lasagne",
    "chili",
    "burger",
    "taco",
    "bowl",
    "shoarma",
    "couscous",
  ],
  dinner: [
    "hoofdgerecht",
    "avondeten",
    "dinner",
    "pizza",
    "pasta",
    "risotto",
    "curry",
    "soup",
    "casserole",
    "stir-fry",
    "rice",
    "chicken",
    "beef",
    "salmon",
    "lasagna",
    "chili",
    "burger",
    "taco",
    "bowl",
  ],
  avondeten: [
    "hoofdgerecht",
    "avondeten",
    "dinner",
    "pizza",
    "pasta",
    "risotto",
    "curry",
    "soep",
    "ovenschotel",
    "stamppot",
    "wok",
    "rijst",
    "aardappel",
    "kip",
    "gehakt",
    "zalm",
    "lasagne",
    "chili",
    "burger",
    "taco",
    "bowl",
    "shoarma",
    "couscous",
  ],
  lunch: ["lunch", "broodje", "tosti", "wrap", "salade", "sandwich", "soep"],
  soep: ["soep", "soup", "bouillon", "bisque"],
  soup: ["soep", "soup", "broth", "bisque"],
  salade: ["salade", "salad", "slaw"],
  salad: ["salade", "salad", "slaw"],
  pasta: ["pasta", "spaghetti", "penne", "tagliatelle", "linguine", "lasagne", "tortellini", "macaroni", "rigatoni"],
  pizza: ["pizza", "pizzadeeg", "margherita", "calzone"],
  vegetarisch: ["vegetarisch", "vegetarian", "veggie", "tofu", "tempeh"],
  vegetarian: ["vegetarisch", "vegetarian", "veggie", "tofu", "tempeh"],
  snack: ["snack", "borrel", "borrelhapje", "dip", "nachos", "tussendoortje", "koekjes"],
  borrel: ["snack", "borrel", "borrelhapje", "dip", "nachos"],
};

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesKeyword(haystack: string, keyword: string): boolean {
  const regex = new RegExp(
    `(?<![\\p{L}\\p{N}])${escapeRegExp(keyword)}(?![\\p{L}\\p{N}])`,
    "iu"
  );
  return regex.test(haystack);
}

export function suggestCategoriesDeterministic(input: {
  name: string;
  description?: string | null;
  ingredientLines?: string[];
  instructions?: string[];
  existingCategories: ExistingCategory[];
  limit?: number;
}): ExistingCategory[] {
  const limit = input.limit ?? 3;
  if (!input.existingCategories.length) return [];

  const primaryText = [input.name, input.description ?? ""].join(" ");
  const fullText = [
    primaryText,
    ...(input.instructions ?? []),
  ].join(" ");

  const scored: { category: ExistingCategory; score: number }[] = [];

  for (const category of input.existingCategories) {
    const key = category.name.trim().toLowerCase();
    if (!key) continue;

    let score = 0;

    if (matchesKeyword(primaryText, key)) {
      score += 4;
    } else if (matchesKeyword(fullText, key)) {
      score += 2;
    }

    const keywords = CATEGORY_KEYWORDS[key] ?? [];
    for (const kw of keywords) {
      if (matchesKeyword(primaryText, kw)) {
        score += 2;
      } else if (matchesKeyword(fullText, kw)) {
        score += 1;
      }
    }

    if (score > 0) {
      scored.push({ category, score });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.category);
}

export function matchExistingCategories(
  suggestedNames: string[],
  existingCategories: ExistingCategory[],
  limit = 3
): ExistingCategory[] {
  if (!suggestedNames.length || !existingCategories.length) return [];

  const byLowerName = new Map<string, ExistingCategory>();
  for (const category of existingCategories) {
    const key = category.name.trim().toLowerCase();
    if (key && !byLowerName.has(key)) {
      byLowerName.set(key, category);
    }
  }

  const seenIds = new Set<string>();
  const matched: ExistingCategory[] = [];

  for (const name of suggestedNames) {
    const key = name.trim().toLowerCase();
    if (!key) continue;
    const found = byLowerName.get(key);
    if (!found || seenIds.has(found.id)) continue;
    seenIds.add(found.id);
    matched.push(found);
    if (matched.length >= limit) break;
  }

  return matched;
}
