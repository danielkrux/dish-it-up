export type ParsedIngredient = {
  name: string;
  amount: string | null;
  unit: string | null;
};

type MetricConversion = {
  unit: "ml" | "g";
  factor: number;
};

const UNICODE_FRACTIONS: Record<string, string> = {
  "¼": "1/4",
  "½": "1/2",
  "¾": "3/4",
  "⅓": "1/3",
  "⅔": "2/3",
  "⅛": "1/8",
  "⅜": "3/8",
  "⅝": "5/8",
  "⅞": "7/8",
};

const METRIC_UNIT_CONVERSIONS: Record<string, MetricConversion> = {
  // Volume -> ml
  ml: { unit: "ml", factor: 1 },
  milliliter: { unit: "ml", factor: 1 },
  milliliters: { unit: "ml", factor: 1 },
  millilitre: { unit: "ml", factor: 1 },
  millilitres: { unit: "ml", factor: 1 },
  cl: { unit: "ml", factor: 10 },
  centiliter: { unit: "ml", factor: 10 },
  centiliters: { unit: "ml", factor: 10 },
  centilitre: { unit: "ml", factor: 10 },
  centilitres: { unit: "ml", factor: 10 },
  dl: { unit: "ml", factor: 100 },
  deciliter: { unit: "ml", factor: 100 },
  deciliters: { unit: "ml", factor: 100 },
  decilitre: { unit: "ml", factor: 100 },
  decilitres: { unit: "ml", factor: 100 },
  l: { unit: "ml", factor: 1000 },
  liter: { unit: "ml", factor: 1000 },
  liters: { unit: "ml", factor: 1000 },
  litre: { unit: "ml", factor: 1000 },
  litres: { unit: "ml", factor: 1000 },
  "fl oz": { unit: "ml", factor: 30 },
  "fluid ounce": { unit: "ml", factor: 30 },
  "fluid ounces": { unit: "ml", factor: 30 },
  tsp: { unit: "ml", factor: 5 },
  teaspoon: { unit: "ml", factor: 5 },
  teaspoons: { unit: "ml", factor: 5 },
  tl: { unit: "ml", factor: 5 },
  theelepel: { unit: "ml", factor: 5 },
  theelepels: { unit: "ml", factor: 5 },
  tbsp: { unit: "ml", factor: 15 },
  tablespoon: { unit: "ml", factor: 15 },
  tablespoons: { unit: "ml", factor: 15 },
  el: { unit: "ml", factor: 15 },
  eetlepel: { unit: "ml", factor: 15 },
  eetlepels: { unit: "ml", factor: 15 },
  cup: { unit: "ml", factor: 240 },
  cups: { unit: "ml", factor: 240 },
  kop: { unit: "ml", factor: 240 },
  kopje: { unit: "ml", factor: 240 },
  kopjes: { unit: "ml", factor: 240 },
  pt: { unit: "ml", factor: 473 },
  pint: { unit: "ml", factor: 473 },
  pints: { unit: "ml", factor: 473 },
  qt: { unit: "ml", factor: 946 },
  quart: { unit: "ml", factor: 946 },
  quarts: { unit: "ml", factor: 946 },
  // Weight -> g
  g: { unit: "g", factor: 1 },
  gr: { unit: "g", factor: 1 },
  gram: { unit: "g", factor: 1 },
  grams: { unit: "g", factor: 1 },
  grammen: { unit: "g", factor: 1 },
  kg: { unit: "g", factor: 1000 },
  kilogram: { unit: "g", factor: 1000 },
  kilograms: { unit: "g", factor: 1000 },
  kilo: { unit: "g", factor: 1000 },
  oz: { unit: "g", factor: 28.35 },
  ounce: { unit: "g", factor: 28.35 },
  ounces: { unit: "g", factor: 28.35 },
  lb: { unit: "g", factor: 454 },
  lbs: { unit: "g", factor: 454 },
  pound: { unit: "g", factor: 454 },
  pounds: { unit: "g", factor: 454 },
};

const COUNTABLE_UNITS = new Set([
  // Cloves
  "clove",
  "cloves",
  "teen",
  "tenen",
  "teentje",
  "teentjes",
  // Cans / jars
  "can",
  "cans",
  "blik",
  "blikken",
  "blikje",
  "blikjes",
  "jar",
  "jars",
  "pot",
  "potje",
  "potjes",
  // Bunches / herbs
  "bunch",
  "bunches",
  "bos",
  "bosje",
  "bosjes",
  "sprig",
  "sprigs",
  "tak",
  "takje",
  "takjes",
  "leaf",
  "leaves",
  "blad",
  "blaadje",
  "blaadjes",
  // Cuts / pieces
  "slice",
  "slices",
  "plak",
  "plakje",
  "plakjes",
  "schijf",
  "schijfje",
  "schijfjes",
  "wedge",
  "wedges",
  "partje",
  "partjes",
  "piece",
  "pieces",
  "stuk",
  "stuks",
  "stukje",
  "stukjes",
  "strip",
  "strips",
  "reep",
  "reepjes",
  // Small amounts
  "pinch",
  "pinches",
  "snuf",
  "snufje",
  "snufjes",
  "handful",
  "handfuls",
  "hand",
  "handje",
  "handjes",
  "dash",
  "dashes",
  "scheut",
  "scheutje",
  "scheutjes",
  "drop",
  "drops",
  "druppel",
  "druppels",
  "splash",
  "splashes",
  // Produce / packaging
  "stalk",
  "stalks",
  "stengel",
  "stengels",
  "head",
  "heads",
  "stronk",
  "bol",
  "bollen",
  "sheet",
  "sheets",
  "vel",
  "vellen",
  "pack",
  "package",
  "packages",
  "pak",
  "pakje",
  "pakjes",
  "zak",
  "zakje",
  "zakjes",
]);

const NULL_LIKE_UNITS = new Set([
  "nil",
  "null",
  "none",
  "n/a",
  "na",
  "undefined",
  "-",
]);

const WORD_NUMBERS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  twelve: 12,
  half: 0.5,
  quarter: 0.25,
  twee: 2,
  drie: 3,
  vier: 4,
  vijf: 5,
  zes: 6,
  zeven: 7,
  acht: 8,
  negen: 9,
  tien: 10,
  twaalf: 12,
  halve: 0.5,
  kwart: 0.25,
};

const WORD_NUMBER_PATTERN = new RegExp(
  `^(${Object.keys(WORD_NUMBERS).join("|")})(?![\\p{L}\\p{N}])\\s+(.*)$`,
  "iu"
);

function normalizeUnicodeFractions(text: string): string {
  let result = text;
  for (const [symbol, replacement] of Object.entries(UNICODE_FRACTIONS)) {
    result = result.replaceAll(symbol, ` ${replacement} `);
  }
  return result.replace(/\s+/g, " ").trim();
}

function parseNumberToken(token: string): number | null {
  const normalized = token.replace(",", ".").trim();
  if (normalized.includes("/")) {
    const parts = normalized.split("/");
    if (parts.length !== 2) return null;
    const numerator = Number(parts[0]);
    const denominator = Number(parts[1]);
    if (
      Number.isFinite(numerator) &&
      Number.isFinite(denominator) &&
      denominator > 0
    ) {
      return numerator / denominator;
    }
    return null;
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function parseLeadingQuantity(input: string): {
  amount: number | null;
  rest: string;
} {
  // Mixed fraction, optionally followed by a range (e.g. "1 1/2 cups", "1 1/2 - 2 cups")
  const mixedMatch = input.match(
    /^(\d+)\s+(\d+\/\d+)(?:\s*(?:-|–|—|\bto\b|\btot\b)\s*\d+(?:\s+\d+\/\d+|\/\d+|[.,]\d+)?)?\s*(.*)$/i
  );
  if (mixedMatch) {
    const whole = Number(mixedMatch[1]);
    const frac = parseNumberToken(mixedMatch[2]);
    if (frac !== null) {
      return { amount: whole + frac, rest: mixedMatch[3] };
    }
  }

  // Range (e.g. "2-3 cloves", "1 to 2 tbsp", "1 tot 2 el") -> lower bound
  const rangeMatch = input.match(
    /^(\d+(?:[.,]\d+)?|\d+\/\d+)\s*(?:-|–|—|\bto\b|\btot\b)\s*\d+(?:[.,]\d+)?(?:\/\d+)?\s*(.*)$/i
  );
  if (rangeMatch) {
    const lower = parseNumberToken(rangeMatch[1]);
    if (lower !== null) {
      return { amount: lower, rest: rangeMatch[2] };
    }
  }

  // Simple fraction or decimal/integer, allowing attached units (e.g. "200g", "500ml", "2el")
  const singleMatch = input.match(/^(\d+\/\d+|\d+(?:[.,]\d+)?)\s*(.*)$/);
  if (singleMatch) {
    const value = parseNumberToken(singleMatch[1]);
    if (value !== null) {
      return { amount: value, rest: singleMatch[2] };
    }
  }

  // Compound word fractions (e.g. "een halve citroen", "half a cup flour")
  const compoundHalfMatch = input.match(
    /^(?:een\s+halve?|half\s+an?)(?![\p{L}\p{N}])\s+(.*)$/iu
  );
  if (compoundHalfMatch) {
    return { amount: 0.5, rest: compoundHalfMatch[1] };
  }

  // Explicit English/Dutch word numbers (e.g. "Two tablespoons olive oil", "twee tenen knoflook")
  const wordNumberMatch = input.match(WORD_NUMBER_PATTERN);
  if (wordNumberMatch) {
    const value = WORD_NUMBERS[wordNumberMatch[1].toLowerCase()];
    if (value !== undefined) {
      return { amount: value, rest: wordNumberMatch[2] };
    }
  }

  // Indefinite articles only when immediately followed by a recognized unit (e.g. "een snuf zout", "a pinch of salt")
  const articleMatch = input.match(/^(?:a|an|een)(?![\p{L}\p{N}])\s+(.*)$/iu);
  if (articleMatch && extractUnit(articleMatch[1]).unitToken !== null) {
    return { amount: 1, rest: articleMatch[1] };
  }

  return { amount: null, rest: input };
}

function extractUnit(rest: string): {
  unitToken: string | null;
  remainingName: string;
} {
  const trimmed = rest.trim();
  if (!trimmed) {
    return { unitToken: null, remainingName: "" };
  }

  const fluidOzMatch = trimmed.match(/^(fl\.?\s*oz\.?|fluid\s+ounces?)\s+(.*)$/i);
  if (fluidOzMatch) {
    const normalized = fluidOzMatch[1].toLowerCase();
    const unitToken = normalized.startsWith("fluid")
      ? normalized
      : "fl oz";
    return { unitToken, remainingName: fluidOzMatch[2] };
  }

  const wordMatch = trimmed.match(/^([a-zA-Z]+)\.?(?:\s+(.*))?$/);
  if (!wordMatch) {
    return { unitToken: null, remainingName: trimmed };
  }

  const candidate = wordMatch[1].toLowerCase();
  if (candidate in METRIC_UNIT_CONVERSIONS || COUNTABLE_UNITS.has(candidate)) {
    return {
      unitToken: candidate,
      remainingName: wordMatch[2] ?? "",
    };
  }

  return { unitToken: null, remainingName: trimmed };
}

function roundMetric(value: number): number {
  if (value < 1) {
    return Math.max(0.1, Math.round(value * 10) / 10);
  }
  if (value < 15) {
    return Math.round(value * 2) / 2;
  }
  return Math.round(value);
}

function formatNumber(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

function cleanIngredientName(raw: string, hasExtractedUnit: boolean): string {
  const collapsed = raw.replace(/\s+/g, " ").trim();
  const stripped = hasExtractedUnit
    ? collapsed.replace(/^(?:of|van)\s+/i, "").trim()
    : collapsed;
  if (!stripped) return "";
  return stripped[0].toUpperCase() + stripped.slice(1);
}

export function normalizeAmountAndUnit(
  rawAmount: number | null,
  rawUnit: string | null
): { amount: string | null; unit: string | null } {
  if (rawAmount === null || !Number.isFinite(rawAmount) || rawAmount <= 0) {
    return { amount: null, unit: null };
  }

  const cleanedUnit = (rawUnit ?? "")
    .trim()
    .replace(/\.$/, "")
    .toLowerCase();
  if (cleanedUnit && NULL_LIKE_UNITS.has(cleanedUnit)) {
    return {
      amount: formatNumber(rawAmount),
      unit: null,
    };
  }
  const normalizedKey = cleanedUnit
    .replace(/^fl\.?\s*oz$/i, "fl oz")
    .replace(/^fluid\s+ounces?$/i, (m) => m.replace(/\s+/g, " "));

  if (normalizedKey && normalizedKey in METRIC_UNIT_CONVERSIONS) {
    const conversion = METRIC_UNIT_CONVERSIONS[normalizedKey];
    return {
      amount: formatNumber(roundMetric(rawAmount * conversion.factor)),
      unit: conversion.unit,
    };
  }

  if (normalizedKey && COUNTABLE_UNITS.has(normalizedKey)) {
    return {
      amount: formatNumber(rawAmount),
      unit: cleanedUnit,
    };
  }

  return {
    amount: formatNumber(rawAmount),
    unit: cleanedUnit || null,
  };
}

export function parseIngredientLine(raw: string): ParsedIngredient {
  const original = raw.trim();
  if (!original) {
    return { name: "", amount: null, unit: null };
  }

  const normalized = normalizeUnicodeFractions(original);
  const { amount: rawAmount, rest } = parseLeadingQuantity(normalized);
  const { unitToken, remainingName } =
    rawAmount !== null ? extractUnit(rest) : { unitToken: null, remainingName: rest };

  const hasExtractedUnit = unitToken !== null;
  const name = cleanIngredientName(
    remainingName || rest || normalized,
    hasExtractedUnit
  );
  const { amount, unit } = normalizeAmountAndUnit(rawAmount, unitToken);

  return {
    name,
    amount,
    unit,
  };
}

export function parseNumericAmount(
  amount: string | null | undefined
): number | null {
  if (!amount) return null;
  const normalized = normalizeUnicodeFractions(amount);
  if (!normalized) return null;

  const mixedMatch = normalized.match(/^(\d+)\s+(\d+\/\d+)$/);
  if (mixedMatch) {
    const whole = Number(mixedMatch[1]);
    const frac = parseNumberToken(mixedMatch[2]);
    return frac !== null ? whole + frac : null;
  }

  return parseNumberToken(normalized);
}

export function formatIngredientLabel(ingredient: {
  amount?: string | null;
  unit?: string | null;
  name?: string | null;
}): string {
  return [ingredient.amount, ingredient.unit, ingredient.name]
    .map((part) => (part ?? "").trim())
    .filter(Boolean)
    .join(" ");
}
