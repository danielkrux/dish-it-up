const cookMatcher = (()=>{
const PARENTHESIS_REGEX = /\([^)]*\)/g;
const DOTS_AND_COMMAS_REGEX = /[.,]/g;
const STOPWORDS = new Set([
    "and",
    "the",
    "with",
    "for",
    "into",
    "from",
    "your",
    "about",
    "fresh",
    "freshly",
    "large",
    "medium",
    "small",
    "warm",
    "cold",
    "hot",
    "cool",
    "extra",
    "virgin",
    "ground",
    "dried",
    "dry",
    "room",
    "temperature",
    "finely",
    "roughly",
    "thinly",
    "chopped",
    "diced",
    "minced",
    "sliced",
    "grated",
    "peeled",
    "melted",
    "softened",
    "optional",
    "taste",
    "en",
    "of",
    "or",
    "to",
    "met",
    "van",
    "voor",
    "naar",
    "een",
    "het",
    "der",
    "vers",
    "verse",
    "grote",
    "groot",
    "kleine",
    "klein",
    "middelgrote",
    "fijn",
    "grof",
    "gesneden",
    "gesnipperd",
    "fijngehakt",
    "geraspt",
    "geraspte",
    "geschild",
    "gesmolten",
    "smaak",
    "optioneel",
]);
const IRREGULAR_VARIANTS = {
    tomato: ["tomatoes"],
    tomatoes: ["tomato"],
    potato: ["potatoes"],
    potatoes: ["potato"],
    berry: ["berries"],
    berries: ["berry"],
    leaf: ["leaves"],
    leaves: ["leaf"],
    ui: ["uien"],
    uien: ["ui"],
    tomaat: ["tomaten"],
    tomaten: ["tomaat"],
    aardappel: ["aardappelen", "aardappels"],
    aardappelen: ["aardappel"],
    aardappels: ["aardappel"],
    kruid: ["kruiden"],
    kruiden: ["kruid"],
    teen: ["tenen", "teentje", "teentjes"],
    tenen: ["teen"],
    noot: ["noten"],
    noten: ["noot"],
    ei: ["eieren"],
    eieren: ["ei"],
    appel: ["appels", "appelen"],
    appels: ["appel"],
    appelen: ["appel"],
    peer: ["peren"],
    peren: ["peer"],
    boon: ["bonen"],
    bonen: ["boon"],
    wortel: ["wortels", "wortelen"],
    wortels: ["wortel"],
    roomboter: ["boter"],
    boter: ["roomboter"],
    slagroom: ["room"],
    knoflookteentjes: ["knoflook"],
    kippendijfilet: ["kip", "kippendijen"],
    kipfilet: ["kip"],
};
function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function buildBoundaryRegex(term) {
    return new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(term)}(?![\\p{L}\\p{N}])`, "giu");
}
function getCoreIngredientName(name) {
    return name
        .replace(PARENTHESIS_REGEX, " ")
        .replace(/[^\p{L}\p{N}\s,-]/gu, " ")
        .replace(/\s+/g, " ")
        .trim();
}
function getWordVariants(word) {
    const lower = word.toLowerCase();
    const variants = new Set([lower]);
    const irregular = IRREGULAR_VARIANTS[lower];
    if (irregular) {
        for (const v of irregular)
            variants.add(v);
    }
    if (lower.endsWith("ies") && lower.length > 4) {
        variants.add(`${lower.slice(0, -3)}y`);
    }
    else if (lower.endsWith("es") && lower.length > 4) {
        variants.add(lower.slice(0, -2));
        variants.add(lower.slice(0, -1));
    }
    else if (lower.endsWith("s") && lower.length > 3) {
        variants.add(lower.slice(0, -1));
    }
    else if (lower.length >= 3) {
        variants.add(`${lower}s`);
    }
    if (lower.endsWith("en") && lower.length > 4) {
        variants.add(lower.slice(0, -2));
    }
    return Array.from(variants);
}
function findMatchedSubstrings(instruction, candidate) {
    const trimmed = candidate.trim();
    if (!trimmed)
        return [];
    const regex = buildBoundaryRegex(trimmed);
    const matches = [];
    let match = regex.exec(instruction);
    while (match !== null) {
        matches.push(match[0]);
        if (match[0].length === 0)
            break;
        match = regex.exec(instruction);
    }
    return matches;
}
function matchStepIngredientsDeterministic(instruction, ingredients) {
    if (!instruction.trim() || !ingredients?.length) {
        return { ingredientIds: [], phrases: [] };
    }
    const matchedIds = new Set();
    const matchedPhrases = new Set();
    for (const ingredient of ingredients) {
        const core = getCoreIngredientName(ingredient.name);
        if (!core)
            continue;
        const prefix = core.split(",")[0].trim();
        const afterComma = core.includes(",")
            ? core.slice(core.indexOf(",") + 1)
            : "";
        const hasTrailingIngredients = afterComma
            .replace(/,/g, " ")
            .split(/\s+/)
            .some((w) => w.length >= 3 && !STOPWORDS.has(w.toLowerCase()));
        const fullMatches = findMatchedSubstrings(instruction, core);
        if (fullMatches.length > 0) {
            matchedIds.add(ingredient.id);
            for (const m of fullMatches)
                matchedPhrases.add(m);
            continue;
        }
        if (prefix && prefix !== core && !hasTrailingIngredients) {
            const prefixMatches = findMatchedSubstrings(instruction, prefix);
            if (prefixMatches.length > 0) {
                matchedIds.add(ingredient.id);
                for (const m of prefixMatches)
                    matchedPhrases.add(m);
                continue;
            }
        }
        const meaningfulWords = core
            .replace(/,/g, " ")
            .split(/\s+/)
            .map((w) => w.trim())
            .filter((w) => {
            const lower = w.toLowerCase();
            return ((w.length >= 3 || lower in IRREGULAR_VARIANTS) &&
                !STOPWORDS.has(lower));
        });
        if (meaningfulWords.length > 1) {
            const compactPhrase = meaningfulWords.join(" ");
            const compactMatches = findMatchedSubstrings(instruction, compactPhrase);
            if (compactMatches.length > 0) {
                matchedIds.add(ingredient.id);
                for (const m of compactMatches)
                    matchedPhrases.add(m);
                continue;
            }
        }
        let ingredientMatched = false;
        for (const word of meaningfulWords) {
            for (const variant of getWordVariants(word)) {
                const wordMatches = findMatchedSubstrings(instruction, variant);
                if (wordMatches.length > 0) {
                    ingredientMatched = true;
                    for (const m of wordMatches)
                        matchedPhrases.add(m);
                }
            }
        }
        if (ingredientMatched) {
            matchedIds.add(ingredient.id);
        }
    }
    return {
        ingredientIds: Array.from(matchedIds),
        phrases: Array.from(matchedPhrases),
    };
}
function validateAndFilterPhrases(instruction, phrases) {
    if (!instruction.trim() || !phrases.length)
        return [];
    const seen = new Set();
    const valid = [];
    for (const raw of phrases) {
        const trimmed = raw.trim();
        if (!trimmed || trimmed.length > 50)
            continue;
        const key = trimmed.toLowerCase();
        if (seen.has(key))
            continue;
        const regex = buildBoundaryRegex(trimmed);
        if (regex.test(instruction)) {
            seen.add(key);
            valid.push(trimmed);
        }
    }
    return valid;
}
function splitInstructionByPhrases(instruction, phrases) {
    if (!instruction)
        return [];
    if (!phrases.length)
        return [{ text: instruction, highlighted: false }];
    const sortedPhrases = Array.from(new Set(phrases.map((p) => p.trim()).filter(Boolean))).sort((a, b) => b.length - a.length);
    if (!sortedPhrases.length) {
        return [{ text: instruction, highlighted: false }];
    }
    const ranges = [];
    const overlaps = (start, end) => ranges.some((r) => start < r.end && end > r.start);
    for (const phrase of sortedPhrases) {
        const regex = buildBoundaryRegex(phrase);
        let match = regex.exec(instruction);
        while (match !== null) {
            const start = match.index;
            const end = start + match[0].length;
            if (end > start && !overlaps(start, end)) {
                ranges.push({ start, end });
            }
            if (match[0].length === 0)
                break;
            match = regex.exec(instruction);
        }
    }
    if (!ranges.length) {
        return [{ text: instruction, highlighted: false }];
    }
    ranges.sort((a, b) => a.start - b.start);
    const segments = [];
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
return {matchStepIngredientsDeterministic,splitInstructionByPhrases};
})();
