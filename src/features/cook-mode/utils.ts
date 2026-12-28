export type CookIngredient = {
  id: string;
  name: string;
  amount?: string | null;
  unit?: string | null;
};

export type StepIngredientMatch = {
  ingredientIds: string[];
  phrases: string[];
};

export type HighlightSegment = {
  text: string;
  highlighted: boolean;
};

export type RawIngredientAliasEntry = {
  ingredient: string;
  aliases: string[];
};

type VerbatimMatch = {
  text: string;
  start: number;
  end: number;
};

const PARENTHESIS_REGEX = /\([^)]*\)/g;
const DOTS_AND_COMMAS_REGEX = /[.,]/g;
const LEADING_ARTICLE_REGEX = /^(?:de|het|een|the|a|an)\s+/i;
const COMPOUND_SPLIT_REGEX = /[,;]|\s+(?:en|and|of|or)\s+/i;
const MAX_SHARED_ALIAS_INGREDIENTS = 3;

const FUNCTION_WORDS = new Set([
  // English
  "and",
  "the",
  "a",
  "an",
  "with",
  "for",
  "into",
  "from",
  "of",
  "or",
  "to",
  "in",
  "on",
  "at",
  "by",
  // Dutch
  "en",
  "de",
  "het",
  "een",
  "van",
  "met",
  "voor",
  "naar",
  "op",
  "uit",
  "aan",
  "bij",
  "tot",
  "over",
  "door",
  "af",
  "om",
]);

function stripDiacritics(text: string): string {
  try {
    return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  } catch {
    return text;
  }
}

function normalizeForLookup(text: string): string {
  return stripDiacritics(text.toLowerCase()).replace(/\s+/g, " ").trim();
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildBoundaryRegex(term: string): RegExp {
  return new RegExp(
    `(?<![\\p{L}\\p{N}])${escapeRegExp(term)}(?![\\p{L}\\p{N}])`,
    "giu"
  );
}

function getCoreIngredientName(name: string): string {
  return name
    .replace(PARENTHESIS_REGEX, " ")
    .replace(/[^\p{L}\p{N}\s,'’-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeWithOffsets(text: string): {
  normalized: string;
  starts: number[];
  ends: number[];
} {
  let normalized = "";
  const starts: number[] = [];
  const ends: number[] = [];

  for (let i = 0; i < text.length; ) {
    const codePoint = text.codePointAt(i);
    if (codePoint === undefined) break;
    const charLen = codePoint > 0xffff ? 2 : 1;
    const rawChar = text.slice(i, i + charLen);
    const normChar = stripDiacritics(rawChar.toLowerCase());
    for (let j = 0; j < normChar.length; j++) {
      normalized += normChar[j];
      starts.push(i);
      ends.push(i + charLen);
    }
    i += charLen;
  }

  return { normalized, starts, ends };
}

function findVerbatimMatches(
  text: string,
  phrase: string
): VerbatimMatch[] {
  const trimmed = phrase.trim();
  if (!text || !trimmed) return [];

  const normPhrase = normalizeForLookup(trimmed);
  if (!normPhrase) return [];

  const { normalized, starts, ends } = normalizeWithOffsets(text);
  const regex = buildBoundaryRegex(normPhrase);
  const matches: VerbatimMatch[] = [];

  let match: RegExpExecArray | null = regex.exec(normalized);
  while (match !== null) {
    if (match[0].length === 0) break;
    const origStart = starts[match.index];
    const origEnd = ends[match.index + match[0].length - 1];
    matches.push({
      text: text.slice(origStart, origEnd),
      start: origStart,
      end: origEnd,
    });
    match = regex.exec(normalized);
  }

  return matches;
}

function getBasicWordVariants(word: string): string[] {
  const lower = normalizeForLookup(word);
  if (!lower) return [];
  const variants = new Set<string>([lower]);

  if (lower.endsWith("ies") && lower.length > 4) {
    variants.add(`${lower.slice(0, -3)}y`);
  } else if (lower.endsWith("y") && lower.length > 3) {
    variants.add(`${lower.slice(0, -1)}ies`);
  } else if (lower.endsWith("es") && lower.length > 4) {
    variants.add(lower.slice(0, -2));
    variants.add(lower.slice(0, -1));
  } else if (lower.endsWith("s") && lower.length > 3) {
    variants.add(lower.slice(0, -1));
  } else if (lower.length >= 3) {
    variants.add(`${lower}s`);
    if (/(?:s|sh|ch|x|z|o)$/.test(lower)) {
      variants.add(`${lower}es`);
    }
  }

  // Only strip Dutch -en plural when stem has >= 4 chars
  if (lower.endsWith("en") && lower.length >= 6) {
    variants.add(lower.slice(0, -2));
  } else if (
    lower.length >= 4 &&
    !lower.endsWith("e") &&
    !lower.endsWith("en") &&
    !lower.endsWith("s")
  ) {
    variants.add(`${lower}en`);
  }

  return Array.from(variants);
}

function extractExactCandidatePhrases(name: string): string[] {
  const core = getCoreIngredientName(name);
  if (!core) return [];

  const seen = new Set<string>();
  const candidates: string[] = [];
  const add = (value: string) => {
    const trimmed = value.trim();
    const key = normalizeForLookup(trimmed);
    if (!key || seen.has(key)) return;
    seen.add(key);
    candidates.push(trimmed);
  };

  add(core);

  const prefix = core.split(",")[0]?.trim();
  if (prefix && prefix !== core) {
    add(prefix);
  }

  if (COMPOUND_SPLIT_REGEX.test(core)) {
    for (const part of core.split(COMPOUND_SPLIT_REGEX)) {
      const cleaned = part.replace(LEADING_ARTICLE_REGEX, "").trim();
      const norm = normalizeForLookup(cleaned);
      if (cleaned.length >= 3 && !FUNCTION_WORDS.has(norm)) {
        add(cleaned);
      }
    }
  }

  return candidates;
}

function orderMatchedIds(
  ingredients: CookIngredient[],
  matchedIds: Set<string>
): string[] {
  const ordered: string[] = [];
  const seen = new Set<string>();
  for (const ingredient of ingredients) {
    if (matchedIds.has(ingredient.id) && !seen.has(ingredient.id)) {
      seen.add(ingredient.id);
      ordered.push(ingredient.id);
    }
  }
  return ordered;
}

function rangesOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number
): boolean {
  return aStart < bEnd && aEnd > bStart;
}

export function matchStepIngredientsDeterministic(
  instruction: string,
  ingredients?: CookIngredient[]
): StepIngredientMatch {
  if (!instruction.trim() || !ingredients?.length) {
    return { ingredientIds: [], phrases: [] };
  }

  type CandidateHit = VerbatimMatch & { ingredientId: string };
  const hits: CandidateHit[] = [];

  for (const ingredient of ingredients) {
    const core = getCoreIngredientName(ingredient.name);
    if (!core) continue;

    const terms = new Set<string>(extractExactCandidatePhrases(ingredient.name));
    const words = core
      .replace(/[,;]/g, " ")
      .split(/\s+/)
      .map((w) => w.trim())
      .filter((w) => {
        const norm = normalizeForLookup(w);
        return norm.length >= 3 && !FUNCTION_WORDS.has(norm);
      });

    // Include contiguous multi-word sub-phrases (e.g. "olive oil" from "Extra virgin olive oil")
    // when not a comma-separated list, so longest-phrase-first keeps them highlighted together.
    if (!core.includes(",") && words.length >= 3) {
      for (let i = 0; i < words.length; i++) {
        for (let j = i + 2; j <= Math.min(words.length, i + 3); j++) {
          terms.add(words.slice(i, j).join(" "));
        }
      }
    }

    for (const word of words) {
      for (const variant of getBasicWordVariants(word)) {
        if (variant.length >= 3 && !FUNCTION_WORDS.has(variant)) {
          terms.add(variant);
        }
      }
    }

    for (const term of terms) {
      for (const match of findVerbatimMatches(instruction, term)) {
        hits.push({ ...match, ingredientId: ingredient.id });
      }
    }
  }

  // Prefer longest phrase matches first (e.g. "Red wine vinegar" over "Red wine")
  hits.sort((a, b) => b.end - b.start - (a.end - a.start) || a.start - b.start);

  const accepted: VerbatimMatch[] = [];
  const matchedIds = new Set<string>();
  const matchedPhrases = new Set<string>();

  for (const hit of hits) {
    const exactSameSpan = accepted.some(
      (r) => r.start === hit.start && r.end === hit.end
    );
    const overlapsOtherSpan =
      !exactSameSpan &&
      accepted.some((r) => rangesOverlap(r.start, r.end, hit.start, hit.end));
    if (overlapsOtherSpan) continue;

    if (!exactSameSpan) {
      accepted.push({ text: hit.text, start: hit.start, end: hit.end });
    }
    matchedIds.add(hit.ingredientId);
    matchedPhrases.add(hit.text);
  }

  return {
    ingredientIds: orderMatchedIds(ingredients, matchedIds),
    phrases: Array.from(matchedPhrases),
  };
}

export function sanitizeRecipeAliases(
  ingredients: CookIngredient[],
  instructions: string[],
  rawEntries: RawIngredientAliasEntry[]
): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  if (!ingredients.length || !instructions.length || !rawEntries.length) {
    return result;
  }

  const combinedInstructions = instructions.join("\n");

  const lookupIds = new Map<string, string[]>();
  const registerKey = (rawKey: string, id: string) => {
    const key = normalizeForLookup(rawKey);
    if (!key) return;
    const list = lookupIds.get(key) ?? [];
    if (!list.includes(id)) {
      list.push(id);
      lookupIds.set(key, list);
    }
  };

  for (const ingredient of ingredients) {
    registerKey(ingredient.name, ingredient.id);
    const core = getCoreIngredientName(ingredient.name);
    if (core) {
      registerKey(core, ingredient.id);
    }
  }

  const perIngredientSeen = new Map<string, Set<string>>();
  const aliasToIngredientIds = new Map<string, Set<string>>();

  for (const entry of rawEntries) {
    if (!entry?.ingredient || !Array.isArray(entry.aliases)) continue;

    const exactKey = normalizeForLookup(entry.ingredient);
    const coreKey = normalizeForLookup(getCoreIngredientName(entry.ingredient));
    const targetIds = lookupIds.get(exactKey) ?? lookupIds.get(coreKey);
    if (!targetIds?.length) continue;

    for (const rawAlias of entry.aliases) {
      if (typeof rawAlias !== "string") continue;
      const cleaned = rawAlias
        .trim()
        .replace(LEADING_ARTICLE_REGEX, "")
        .trim();
      if (cleaned.length < 2 || cleaned.length > 40) continue;

      const wordCount = cleaned.split(/\s+/).length;
      if (wordCount > 3) continue;

      const normAlias = normalizeForLookup(cleaned);
      if (!normAlias || FUNCTION_WORDS.has(normAlias)) continue;

      if (findVerbatimMatches(combinedInstructions, cleaned).length === 0) {
        continue;
      }

      for (const id of targetIds) {
        let seenSet = perIngredientSeen.get(id);
        if (!seenSet) {
          seenSet = new Set<string>();
          perIngredientSeen.set(id, seenSet);
        }
        if (seenSet.has(normAlias)) continue;
        seenSet.add(normAlias);

        const list = result[id] ?? [];
        list.push(cleaned);
        result[id] = list;

        let idSet = aliasToIngredientIds.get(normAlias);
        if (!idSet) {
          idSet = new Set<string>();
          aliasToIngredientIds.set(normAlias, idSet);
        }
        idSet.add(id);
      }
    }
  }

  // Safety valve: drop aliases assigned to more than 3 distinct ingredients
  const overlyBroadAliases = new Set<string>();
  for (const [normAlias, ids] of aliasToIngredientIds.entries()) {
    if (ids.size > MAX_SHARED_ALIAS_INGREDIENTS) {
      overlyBroadAliases.add(normAlias);
    }
  }

  if (overlyBroadAliases.size > 0) {
    for (const id of Object.keys(result)) {
      const filtered = result[id].filter(
        (alias) => !overlyBroadAliases.has(normalizeForLookup(alias))
      );
      if (filtered.length > 0) {
        result[id] = filtered;
      } else {
        delete result[id];
      }
    }
  }

  return result;
}

export function matchStepWithIngredientAliases(
  instruction: string,
  ingredients: CookIngredient[] | undefined,
  aliasMap: Record<string, string[]> | null | undefined
): StepIngredientMatch {
  if (!aliasMap) {
    return matchStepIngredientsDeterministic(instruction, ingredients);
  }
  if (!instruction.trim() || !ingredients?.length) {
    return { ingredientIds: [], phrases: [] };
  }

  type CandidateHit = VerbatimMatch & { ingredientId: string };
  const hits: CandidateHit[] = [];

  for (const ingredient of ingredients) {
    const seenTerms = new Set<string>();
    const terms: string[] = [];
    const addTerm = (term: string) => {
      const trimmed = term.trim();
      const key = normalizeForLookup(trimmed);
      if (!key || seenTerms.has(key)) return;
      seenTerms.add(key);
      terms.push(trimmed);
    };

    const aiAliases = aliasMap[ingredient.id];
    if (Array.isArray(aiAliases)) {
      for (const alias of aiAliases) {
        addTerm(alias);
      }
    }

    // Always include exact ingredient name / comma-prefix / compound-list parts
    // so verbatim mentions are never dropped even if the AI made a typo or omission.
    for (const exact of extractExactCandidatePhrases(ingredient.name)) {
      addTerm(exact);
    }

    for (const term of terms) {
      for (const match of findVerbatimMatches(instruction, term)) {
        hits.push({ ...match, ingredientId: ingredient.id });
      }
    }
  }

  hits.sort((a, b) => b.end - b.start - (a.end - a.start) || a.start - b.start);

  const accepted: VerbatimMatch[] = [];
  const matchedIds = new Set<string>();
  const matchedPhrases = new Set<string>();

  for (const hit of hits) {
    const exactSameSpan = accepted.some(
      (r) => r.start === hit.start && r.end === hit.end
    );
    const overlapsOtherSpan =
      !exactSameSpan &&
      accepted.some((r) => rangesOverlap(r.start, r.end, hit.start, hit.end));
    if (overlapsOtherSpan) continue;

    if (!exactSameSpan) {
      accepted.push({ text: hit.text, start: hit.start, end: hit.end });
    }
    matchedIds.add(hit.ingredientId);
    matchedPhrases.add(hit.text);
  }

  return {
    ingredientIds: orderMatchedIds(ingredients, matchedIds),
    phrases: Array.from(matchedPhrases),
  };
}

export function validateAndFilterPhrases(
  instruction: string,
  phrases: string[]
): string[] {
  if (!instruction.trim() || !phrases.length) return [];

  const seen = new Set<string>();
  const valid: string[] = [];

  for (const raw of phrases) {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.length > 50) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;

    const regex = buildBoundaryRegex(trimmed);
    if (regex.test(instruction)) {
      seen.add(key);
      valid.push(trimmed);
    }
  }

  return valid;
}

export function splitInstructionByPhrases(
  instruction: string,
  phrases: string[]
): HighlightSegment[] {
  if (!instruction) return [];
  if (!phrases.length) return [{ text: instruction, highlighted: false }];

  const sortedPhrases = Array.from(
    new Set(phrases.map((p) => p.trim()).filter(Boolean))
  ).sort((a, b) => b.length - a.length);

  if (!sortedPhrases.length) {
    return [{ text: instruction, highlighted: false }];
  }

  type Range = { start: number; end: number };
  const ranges: Range[] = [];

  const overlaps = (start: number, end: number) =>
    ranges.some((r) => rangesOverlap(start, end, r.start, r.end));

  for (const phrase of sortedPhrases) {
    const regex = buildBoundaryRegex(phrase);
    let match: RegExpExecArray | null = regex.exec(instruction);
    while (match !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (end > start && !overlaps(start, end)) {
        ranges.push({ start, end });
      }
      if (match[0].length === 0) break;
      match = regex.exec(instruction);
    }
  }

  if (!ranges.length) {
    return [{ text: instruction, highlighted: false }];
  }

  ranges.sort((a, b) => a.start - b.start);

  const segments: HighlightSegment[] = [];
  let cursor = 0;

  for (const range of ranges) {
    if (range.start > cursor) {
      segments.push({
        text: instruction.slice(cursor, range.start),
        highlighted: false,
      });
    }
    segments.push({
      text: instruction.slice(range.start, range.end),
      highlighted: true,
    });
    cursor = range.end;
  }

  if (cursor < instruction.length) {
    segments.push({
      text: instruction.slice(cursor),
      highlighted: false,
    });
  }

  return segments;
}

export function findMatchingIngredient(
  word: string,
  ingredients?: CookIngredient[]
) {
  if (!ingredients) return undefined;

  const wordSanitized = word
    .toLowerCase()
    .replace(PARENTHESIS_REGEX, "")
    .replace(DOTS_AND_COMMAS_REGEX, "")
    .trim();

  return ingredients.find((ingredient) => {
    const ingredientName = ingredient.name
      .toLowerCase()
      .replace(PARENTHESIS_REGEX, "")
      .replace(DOTS_AND_COMMAS_REGEX, "")
      .trim();
    return ingredientName === wordSanitized;
  });
}
