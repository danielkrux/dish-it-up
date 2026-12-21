import {
  getAppleAIAvailability,
  matchCookStepIngredientsWithAppleAI,
} from "../../../../modules/dish-ai";
import { matchStepIngredientsWithAI } from "../cookModeAI";
import {
  matchStepIngredientsDeterministic,
  splitInstructionByPhrases,
  validateAndFilterPhrases,
} from "../utils";

jest.mock("../../../../modules/dish-ai", () => ({
  getAppleAIAvailability: jest.fn(),
  matchCookStepIngredientsWithAppleAI: jest.fn(),
}));

const mockGetAvailability = getAppleAIAvailability as jest.MockedFunction<
  typeof getAppleAIAvailability
>;
const mockMatchWithAI = matchCookStepIngredientsWithAppleAI as jest.MockedFunction<
  typeof matchCookStepIngredientsWithAppleAI
>;

describe("cook mode ingredient matching", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("matches multi-word and prep-note ingredients without false partial-word hits", () => {
    const ingredients = [
      { id: "1", name: "Red onion, finely chopped" },
      { id: "2", name: "Extra virgin olive oil" },
    ];
    const match = matchStepIngredientsDeterministic(
      "Boil water, then add the onion and drizzle olive oil over top.",
      ingredients
    );

    expect(match.ingredientIds).toEqual(["1", "2"]);
    expect(match.phrases).toEqual(expect.arrayContaining(["onion", "olive oil"]));
    expect(match.phrases.some((p) => p.toLowerCase() === "boil")).toBe(false);
  });

  it("handles singular/plural English and Dutch variants", () => {
    const dutchIngredients = [
      { id: "1", name: "Tomaat" },
      { id: "2", name: "Ui" },
    ];
    const dutchMatch = matchStepIngredientsDeterministic(
      "Voeg de tomaten en de uien toe.",
      dutchIngredients
    );

    expect(dutchMatch.ingredientIds).toEqual(["1", "2"]);
    expect(dutchMatch.phrases).toEqual(expect.arrayContaining(["tomaten", "uien"]));

    const englishIngredients = [
      { id: "3", name: "Tomato" },
      { id: "4", name: "Berry" },
    ];
    const englishMatch = matchStepIngredientsDeterministic(
      "Fold in the tomatoes and fresh berries.",
      englishIngredients
    );

    expect(englishMatch.ingredientIds).toEqual(["3", "4"]);
    expect(englishMatch.phrases).toEqual(
      expect.arrayContaining(["tomatoes", "berries"])
    );
  });

  it("matches compound comma-separated ingredients and Dutch butter shorthands", () => {
    const kaassausIngredients = [
      { id: "1", name: "roomboter" },
      { id: "2", name: "peper, zout en nootmuskaat" },
    ];

    const step1 = matchStepIngredientsDeterministic(
      "Smelt zachtjes de boter in een steelpan met dikke bodem.",
      kaassausIngredients
    );
    expect(step1.ingredientIds).toEqual(["1"]);
    expect(step1.phrases).toEqual(expect.arrayContaining(["boter"]));

    const step4 = matchStepIngredientsDeterministic(
      "Breng op smaak met peper, zout en nootmuskaat.",
      kaassausIngredients
    );
    expect(step4.ingredientIds).toEqual(["2"]);
    expect(
      matchStepIngredientsDeterministic(
        "Voeg peper en zout en nog wat nootmuskaat toe.",
        kaassausIngredients
      ).phrases
    ).toEqual(expect.arrayContaining(["peper", "zout", "nootmuskaat"]));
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

  it("validates AI indices and phrases and handles empty steps", async () => {
    mockGetAvailability.mockReturnValue("available");
    const ingredients = [
      { id: "11", name: "Garlic cloves" },
      { id: "22", name: "Butter" },
    ];

    mockMatchWithAI.mockResolvedValueOnce({
      ingredientIndices: [0, 0, 99, -1],
      phrases: ["garlic", "nonexistent"],
    });

    const aiMatch = await matchStepIngredientsWithAI(
      "Sauté the garlic until fragrant.",
      ingredients
    );
    expect(aiMatch).toEqual({
      ingredientIds: ["11"],
      phrases: ["garlic"],
    });

    mockMatchWithAI.mockResolvedValueOnce({
      ingredientIndices: [],
      phrases: [],
    });
    const emptyStep = await matchStepIngredientsWithAI(
      "Preheat the oven to 180°C.",
      ingredients
    );
    expect(emptyStep).toEqual({
      ingredientIds: [],
      phrases: [],
    });
  });

  it("returns null on unavailable or native error", async () => {
    const ingredients = [{ id: "1", name: "Salt" }];

    mockGetAvailability.mockReturnValue("nativeModuleMissing");
    expect(await matchStepIngredientsWithAI("Add salt.", ingredients)).toBeNull();

    mockGetAvailability.mockReturnValue("available");
    mockMatchWithAI.mockRejectedValueOnce(new Error("boom"));
    expect(await matchStepIngredientsWithAI("Add salt.", ingredients)).toBeNull();
  });
});
