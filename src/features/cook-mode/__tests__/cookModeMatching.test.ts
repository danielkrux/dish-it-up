import {
  getAppleAIAvailability,
  mapRecipeIngredientAliasesWithAppleAI,
} from "../../../../modules/dish-ai";
import type { Recipe } from "~/features/recipe/recipe.types";
import {
  clearRecipeAliasCache,
  getCachedRecipeAliases,
  getOrFetchRecipeAliases,
} from "../cookModeAI";
import {
  matchStepIngredientsDeterministic,
  matchStepWithIngredientAliases,
  sanitizeRecipeAliases,
  splitInstructionByPhrases,
  validateAndFilterPhrases,
} from "../utils";

jest.mock("../../../../modules/dish-ai", () => ({
  getAppleAIAvailability: jest.fn(),
  mapRecipeIngredientAliasesWithAppleAI: jest.fn(),
}));

const mockGetAvailability = getAppleAIAvailability as jest.MockedFunction<
  typeof getAppleAIAvailability
>;
const mockMapAliases =
  mapRecipeIngredientAliasesWithAppleAI as jest.MockedFunction<
    typeof mapRecipeIngredientAliasesWithAppleAI
  >;

const BEENHAM_INGREDIENTS = [
  { id: "1", name: "Winterpenen" },
  { id: "2", name: "Ui" },
  { id: "3", name: "Kaneel" },
  { id: "4", name: "Zonnebloemolie" },
  { id: "5", name: "Sinaasappelen" },
  { id: "6", name: "Abrikozenjam" },
  { id: "7", name: "Beenham" },
  { id: "8", name: "Parelcouscous" },
  { id: "9", name: "Krulpeterselie" },
  { id: "10", name: "Veldsla" },
  { id: "11", name: "Granaatappelpitjes" },
];

const BEENHAM_STEPS = [
  "Verwarm de oven voor op 175°C. Schil de peen en snijd in halve plakken van 1 cm. Snijd de uien in parten. Doe de groenten in de ovenschaal en meng met de kaneel, olie, zout en peper.",
  "Boen 1 sinaasappel schoon en rasp de oranje schil eraf. Pers de vrucht uit. Meng het sap en de rasp met de jam. Smeer de beenham rondom in met de helft van het mengsel en leg op de groenten in de ovenschaal.",
  "Rooster in ca. 1 uur in het midden van de oven gaar. Bestrijk het vlees halverwege met de rest van het sinaasappelmengsel.",
  "Bereid intussen de couscous volgens de aanwijzingen op de verpakking en spoel koud. Hak de peterselie fijn. Snijd de oranje en witte schil van de rest van de sinaasappelen en snijd de partjes tussen de vliesjes uit.",
  "Neem de schaal uit de oven, dek losjes af met aluminiumfolie en laat 15 min. rusten. Schep de groenten en saus uit de schaal om met de couscous en ¾ van de peterselie.",
  "Snijd het vlees in plakken. Verdeel de veldsla over een grote platte schaal en schep de couscous en sinaasappelpartjes erop. Leg de beenham erop, bestrooi met de granaatappelpitjes en de rest van de peterselie.",
];

function makeRecipe(
  overrides: Partial<Recipe> = {}
): Recipe {
  return {
    id: "recipe-1",
    name: "Beenham met sinaasappelglaze en couscous",
    description: null,
    instructions: BEENHAM_STEPS,
    images: [],
    servings: 4,
    yieldText: null,
    totalTimeMinutes: 100,
    totalTimeText: "1 hr 40 min",
    sourceUrl: null,
    rating: null,
    lastCookedAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    categories: [],
    ingredients: BEENHAM_INGREDIENTS.map((ing, idx) => ({
      ...ing,
      recipeId: "recipe-1",
      position: idx,
      amount: null,
      unit: null,
    })),
    ...overrides,
  };
}

describe("cook mode deterministic baseline", () => {
  it("matches exact, multi-word, and basic singular/plural ingredients with longest-phrase priority", () => {
    const ingredients = [
      { id: "1", name: "Red onion, finely chopped" },
      { id: "2", name: "Extra virgin olive oil" },
      { id: "3", name: "Tomato" },
      { id: "4", name: "Berry" },
    ];
    const match = matchStepIngredientsDeterministic(
      "Add the onion, olive oil, tomatoes, and fresh berries.",
      ingredients
    );

    expect(match.ingredientIds).toEqual(["1", "2", "3", "4"]);
    expect(new Set(match.phrases.map((p) => p.toLowerCase()))).toEqual(
      new Set(["onion", "olive oil", "tomatoes", "berries"])
    );

    const wineMatch = matchStepIngredientsDeterministic(
      "Deglaze with red wine vinegar.",
      [
        { id: "1", name: "Red wine" },
        { id: "2", name: "Red wine vinegar" },
      ]
    );
    expect(wineMatch).toEqual({
      ingredientIds: ["2"],
      phrases: ["red wine vinegar"],
    });
  });

  it("matches diacritics insensitively and handles compound comma-separated lists", () => {
    expect(
      matchStepIngredientsDeterministic("Roer de creme fraiche erdoor.", [
        { id: "1", name: "Crème fraîche" },
      ])
    ).toEqual({ ingredientIds: ["1"], phrases: ["creme fraiche"] });

    expect(
      matchStepIngredientsDeterministic("Roer de crème fraîche erdoor.", [
        { id: "1", name: "Creme fraiche" },
      ])
    ).toEqual({ ingredientIds: ["1"], phrases: ["crème fraîche"] });

    const listMatch = matchStepIngredientsDeterministic(
      "Breng op smaak met peper, zout en nootmuskaat.",
      [{ id: "1", name: "peper, zout en nootmuskaat" }]
    );
    expect(listMatch.ingredientIds).toEqual(["1"]);
    expect(listMatch.phrases).toEqual(["peper, zout en nootmuskaat"]);
  });

  it("splits instructions by phrases preserving punctuation, whitespace, and longest-phrase priority", () => {
    const instruction = "Heat olive oil, then add extra oil.";
    const segments = splitInstructionByPhrases(instruction, ["oil", "olive oil"]);

    expect(segments).toEqual([
      { text: "Heat ", highlighted: false },
      { text: "olive oil", highlighted: true },
      { text: ", then add extra ", highlighted: false },
      { text: "oil", highlighted: true },
      { text: ".", highlighted: false },
    ]);
  });

  it("filters out hallucinated phrases", () => {
    const valid = validateAndFilterPhrases("Add garlic and simmer.", [
      "garlic",
      "butter",
      "a".repeat(60),
    ]);
    expect(valid).toEqual(["garlic"]);
  });
});

describe("sanitizeRecipeAliases", () => {
  it("strips leading articles, rejects typos/hallucinations/overlong/stopwords, and drops overly broad aliases", () => {
    const ingredients = [
      { id: "1", name: "Kaneel" },
      { id: "2", name: "Beenham" },
      { id: "3", name: "Olijfolie" },
      { id: "4", name: "Knoflook" },
      { id: "5", name: "Ui" },
      { id: "6", name: "Olie" },
      { id: "7", name: "Olie" },
    ];
    const instructions = [
      "Verhit de olie met knoflook en ui. Voeg de kaneel en het vlees toe.",
    ];

    const sanitized = sanitizeRecipeAliases(ingredients, instructions, [
      {
        ingredient: "Kaneel",
        aliases: [
          "kanel", // typo not in instructions
          "de kaneel", // leading article stripped -> "kaneel"
          "kaneel", // duplicate after stripping
          "de", // function word
          "a very long hallucinated cooking phrase", // > 3 words
          "x".repeat(45), // > 40 chars
        ],
      },
      {
        ingredient: "Beenham",
        aliases: ["het vlees", "nietbestaand"],
      },
      {
        ingredient: "Olijfolie",
        aliases: ["olie"],
      },
      {
        ingredient: "Knoflook",
        aliases: ["olie"],
      },
      {
        ingredient: "Ui",
        aliases: ["olie"],
      },
      {
        // Duplicate name "Olie" maps to both id "6" and "7" (5 total ids -> dropped)
        ingredient: "Olie",
        aliases: ["olie"],
      },
    ]);

    expect(sanitized["1"]).toEqual(["kaneel"]);
    expect(sanitized["2"]).toEqual(["vlees"]);
    // "olie" appeared on > 3 distinct ingredients so safety valve drops it everywhere
    expect(sanitized["3"]).toBeUndefined();
    expect(sanitized["4"]).toBeUndefined();
    expect(sanitized["5"]).toBeUndefined();
    expect(sanitized["6"]).toBeUndefined();
    expect(sanitized["7"]).toBeUndefined();
  });

  it("maps duplicate ingredient names to all matching ids", () => {
    const ingredients = [
      { id: "a", name: "Sugar" },
      { id: "b", name: "Sugar" },
    ];
    const sanitized = sanitizeRecipeAliases(
      ingredients,
      ["Dissolve the sugar and add sweetness."],
      [{ ingredient: "Sugar", aliases: ["sweetness"] }]
    );

    expect(sanitized).toEqual({
      a: ["sweetness"],
      b: ["sweetness"],
    });
  });
});

describe("matchStepWithIngredientAliases", () => {
  it("matches all 6 steps of 'Beenham met sinaas...' accurately with 1:1 pairing", () => {
    const rawAI = [
      { ingredient: "Winterpenen", aliases: ["peen"] },
      { ingredient: "Ui", aliases: ["uien"] },
      // Deliberate typo "kanel" to verify exact-name safety net still catches "kaneel"
      { ingredient: "Kaneel", aliases: ["kanel"] },
      { ingredient: "Zonnebloemolie", aliases: ["olie"] },
      {
        ingredient: "Sinaasappelen",
        aliases: ["sinaasappel", "sinaasappelen", "sinaasappelpartjes", "sinaasappelmengsel"],
      },
      { ingredient: "Abrikozenjam", aliases: ["jam"] },
      { ingredient: "Beenham", aliases: ["vlees", "beenham"] },
      { ingredient: "Parelcouscous", aliases: ["couscous"] },
      { ingredient: "Krulpeterselie", aliases: ["peterselie"] },
      { ingredient: "Veldsla", aliases: ["veldsla"] },
      { ingredient: "Granaatappelpitjes", aliases: ["granaatappelpitjes"] },
    ];

    const aliasMap = sanitizeRecipeAliases(
      BEENHAM_INGREDIENTS,
      BEENHAM_STEPS,
      rawAI
    );

    // Typo "kanel" was filtered out by sanitizer
    expect(aliasMap["3"]).toBeUndefined();

    const step1 = matchStepWithIngredientAliases(
      BEENHAM_STEPS[0],
      BEENHAM_INGREDIENTS,
      aliasMap
    );
    expect(step1.ingredientIds).toEqual(["1", "2", "3", "4"]);
    expect(new Set(step1.phrases.map((p) => p.toLowerCase()))).toEqual(
      new Set(["peen", "uien", "kaneel", "olie"])
    );

    const step2 = matchStepWithIngredientAliases(
      BEENHAM_STEPS[1],
      BEENHAM_INGREDIENTS,
      aliasMap
    );
    expect(step2.ingredientIds).toEqual(["5", "6", "7"]);
    expect(new Set(step2.phrases.map((p) => p.toLowerCase()))).toEqual(
      new Set(["sinaasappel", "jam", "beenham"])
    );

    const step3 = matchStepWithIngredientAliases(
      BEENHAM_STEPS[2],
      BEENHAM_INGREDIENTS,
      aliasMap
    );
    expect(step3.ingredientIds).toEqual(["5", "7"]);
    expect(new Set(step3.phrases.map((p) => p.toLowerCase()))).toEqual(
      new Set(["vlees", "sinaasappelmengsel"])
    );

    const step4 = matchStepWithIngredientAliases(
      BEENHAM_STEPS[3],
      BEENHAM_INGREDIENTS,
      aliasMap
    );
    expect(step4.ingredientIds).toEqual(["5", "8", "9"]);
    expect(new Set(step4.phrases.map((p) => p.toLowerCase()))).toEqual(
      new Set(["couscous", "peterselie", "sinaasappelen"])
    );

    const step5 = matchStepWithIngredientAliases(
      BEENHAM_STEPS[4],
      BEENHAM_INGREDIENTS,
      aliasMap
    );
    expect(step5.ingredientIds).toEqual(["8", "9"]);
    expect(new Set(step5.phrases.map((p) => p.toLowerCase()))).toEqual(
      new Set(["couscous", "peterselie"])
    );

    const step6 = matchStepWithIngredientAliases(
      BEENHAM_STEPS[5],
      BEENHAM_INGREDIENTS,
      aliasMap
    );
    expect(step6.ingredientIds).toEqual(["5", "7", "8", "9", "10", "11"]);
    expect(new Set(step6.phrases.map((p) => p.toLowerCase()))).toEqual(
      new Set([
        "vlees",
        "veldsla",
        "couscous",
        "sinaasappelpartjes",
        "beenham",
        "granaatappelpitjes",
        "peterselie",
      ])
    );
  });

  it("falls back to deterministic baseline when aliasMap is null", () => {
    const match = matchStepWithIngredientAliases(
      "Add the garlic and salt.",
      [
        { id: "1", name: "Garlic" },
        { id: "2", name: "Salt" },
      ],
      null
    );
    expect(match).toEqual({
      ingredientIds: ["1", "2"],
      phrases: ["garlic", "salt"],
    });
  });

  it("allows two ingredients sharing the exact same span while preferring longer spans on overlap", () => {
    const ingredients = [
      { id: "1", name: "Olive oil" },
      { id: "2", name: "Sesame oil" },
      { id: "3", name: "Red wine" },
      { id: "4", name: "Red wine vinegar" },
    ];
    const aliasMap = {
      "1": ["oil"],
      "2": ["oil"],
      "3": ["red wine"],
      "4": ["red wine vinegar"],
    };
    const match = matchStepWithIngredientAliases(
      "Whisk the oil with red wine vinegar.",
      ingredients,
      aliasMap
    );
    expect(match.ingredientIds).toEqual(["1", "2", "4"]);
    expect(new Set(match.phrases.map((p) => p.toLowerCase()))).toEqual(
      new Set(["oil", "red wine vinegar"])
    );
  });
});

describe("cookModeAI caching and deduplication", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clearRecipeAliasCache();
  });

  it("caches resolved alias maps and deduplicates concurrent in-flight requests", async () => {
    mockGetAvailability.mockReturnValue("available");
    let resolveAI!: (value: Array<{ ingredient: string; aliases: string[] }>) => void;
    mockMapAliases.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveAI = resolve;
        })
    );

    const recipe = makeRecipe();
    const p1 = getOrFetchRecipeAliases(recipe);
    const p2 = getOrFetchRecipeAliases(recipe);

    expect(mockMapAliases).toHaveBeenCalledTimes(1);

    resolveAI([
      { ingredient: "Winterpenen", aliases: ["peen"] },
      { ingredient: "Beenham", aliases: ["vlees", "beenham"] },
    ]);

    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1).toEqual({
      "1": ["peen"],
      "7": ["vlees", "beenham"],
    });
    expect(r2).toBe(r1);
    expect(getCachedRecipeAliases(recipe)).toBe(r1);

    // Subsequent calls return cached result without hitting native AI again
    const r3 = await getOrFetchRecipeAliases(recipe);
    expect(r3).toBe(r1);
    expect(mockMapAliases).toHaveBeenCalledTimes(1);
  });

  it("returns null when Apple AI is unavailable or throws, allowing retry after error", async () => {
    const recipe = makeRecipe();

    mockGetAvailability.mockReturnValue("nativeModuleMissing");
    expect(await getOrFetchRecipeAliases(recipe)).toBeNull();
    expect(mockMapAliases).not.toHaveBeenCalled();

    mockGetAvailability.mockReturnValue("available");
    mockMapAliases.mockRejectedValueOnce(new Error("model busy"));
    expect(await getOrFetchRecipeAliases(recipe)).toBeNull();
    expect(getCachedRecipeAliases(recipe)).toBeNull();

    mockMapAliases.mockResolvedValueOnce([
      { ingredient: "Ui", aliases: ["uien"] },
    ]);
    const retry = await getOrFetchRecipeAliases(recipe);
    expect(retry).toEqual({ "2": ["uien"] });
  });
});
