import {
  enrichRecipeMetaWithAppleAI,
  getAppleAIAvailability,
  parseIngredientsWithAppleAI,
} from "../../../../modules/dish-ai";
import { enrichRecipeMetaSmart, parseIngredientsSmart } from "../aiParser";

jest.mock("../../../../modules/dish-ai", () => ({
  getAppleAIAvailability: jest.fn(),
  parseIngredientsWithAppleAI: jest.fn(),
  enrichRecipeMetaWithAppleAI: jest.fn(),
}));

const mockGetAvailability = getAppleAIAvailability as jest.MockedFunction<
  typeof getAppleAIAvailability
>;
const mockParseWithAI = parseIngredientsWithAppleAI as jest.MockedFunction<
  typeof parseIngredientsWithAppleAI
>;
const mockEnrichMetaWithAI = enrichRecipeMetaWithAppleAI as jest.MockedFunction<
  typeof enrichRecipeMetaWithAppleAI
>;

describe("aiParser", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("falls back to rules when Apple AI is unavailable", async () => {
    mockGetAvailability.mockReturnValue("nativeModuleMissing");

    const result = await parseIngredientsSmart(["1 cup flour", "2 large eggs"]);

    expect(result.source).toBe("rules");
    expect(result.ingredients).toEqual([
      { name: "Flour", amount: "240", unit: "ml" },
      { name: "Large eggs", amount: "2", unit: null },
    ]);
    expect(mockParseWithAI).not.toHaveBeenCalled();
  });

  it("skips AI for deterministically-parsed lines and preserves Dutch verbatim", async () => {
    mockGetAvailability.mockReturnValue("available");

    const result = await parseIngredientsSmart([
      "4 eieren",
      "175 g pure chocolade (in kleine stukjes)",
      "1 zakje Klop-Fix",
      "1 cup flour",
    ]);

    expect(mockParseWithAI).not.toHaveBeenCalled();
    expect(result.source).toBe("rules");
    expect(result.ingredients).toEqual([
      { name: "Eieren", amount: "4", unit: null },
      { name: "Pure chocolade (in kleine stukjes)", amount: "175", unit: "g" },
      { name: "Klop-Fix", amount: "1", unit: "zakje" },
      { name: "Flour", amount: "240", unit: "ml" },
    ]);
  });

  it("sends only unresolved lines to AI, accepts grounded names and valid cues, and strips sentinel units", async () => {
    mockGetAvailability.mockReturnValue("available");
    mockParseWithAI.mockResolvedValue([
      { name: "olive oil", amount: 2, unit: "tbsp" },
      { name: "bloem", amount: 200, unit: "nil" },
    ]);

    const result = await parseIngredientsSmart([
      "4 eieren",
      "About 2 tablespoons olive oil",
      "Ca. 200 g bloem",
    ]);

    expect(mockParseWithAI).toHaveBeenCalledTimes(1);
    expect(mockParseWithAI).toHaveBeenCalledWith([
      "About 2 tablespoons olive oil",
      "Ca. 200 g bloem",
    ]);
    expect(result.source).toBe("apple-ai");
    expect(result.ingredients).toEqual([
      { name: "Eieren", amount: "4", unit: null },
      { name: "Olive oil", amount: "30", unit: "ml" },
      { name: "Bloem", amount: "200", unit: null },
    ]);
  });

  it("rejects translated AI names, sentinel units, and hallucinated amounts on lines without quantity cues", async () => {
    mockGetAvailability.mockReturnValue("available");
    mockParseWithAI.mockResolvedValue([
      { name: "Salt", amount: 1, unit: "nil" },
      { name: "Milk chocolate", amount: 1, unit: "null" },
    ]);

    const result = await parseIngredientsSmart([
      "snuf zout",
      "melkchocolade",
    ]);

    expect(result.source).toBe("apple-ai");
    expect(result.ingredients).toEqual([
      { name: "Snuf zout", amount: null, unit: null },
      { name: "Melkchocolade", amount: null, unit: null },
    ]);
  });

  it("batches unresolved lines in chunks of 15 and falls back per batch on error or length mismatch", async () => {
    mockGetAvailability.mockReturnValue("available");
    const lines = Array.from({ length: 18 }, (_, i) => `ca. ${i + 1} g salt`);

    mockParseWithAI
      .mockResolvedValueOnce(
        lines.slice(0, 15).map(() => ({ name: "salt", amount: 1, unit: "g" }))
      )
      .mockResolvedValueOnce([{ name: "wrong length", amount: 1, unit: "g" }]);

    const result = await parseIngredientsSmart(lines);

    expect(mockParseWithAI).toHaveBeenCalledTimes(2);
    expect(mockParseWithAI.mock.calls[0][0]).toHaveLength(15);
    expect(mockParseWithAI.mock.calls[1][0]).toHaveLength(3);
    expect(result.source).toBe("apple-ai");
    expect(result.ingredients).toHaveLength(18);
    expect(result.ingredients[0]).toEqual({ name: "Salt", amount: "1", unit: "g" });
    expect(result.ingredients[15]).toEqual({ name: "Ca. 16 g salt", amount: null, unit: null });
  });

  it("enriches recipe metadata and only returns matching existing categories", async () => {
    mockGetAvailability.mockReturnValue("available");
    mockEnrichMetaWithAI.mockResolvedValue({
      categories: ["pasta", "Invented", "Quick"],
      recipeYield: "4",
      totalTime: "35 min",
    });

    const result = await enrichRecipeMetaSmart({
      name: "Creamy Garlic Pasta",
      description: "Fast weeknight dinner",
      ingredientLines: ["250g pasta"],
      rawYield: "four servings",
      rawTime: "about 35 mins",
      existingCategories: [
        { id: "10", name: "Pasta" },
        { id: "20", name: "Quick" },
      ],
    });

    expect(result).toEqual({
      categories: [
        { id: "10", name: "Pasta" },
        { id: "20", name: "Quick" },
      ],
      recipeYield: "4",
      totalTime: "35 min",
      source: "apple-ai",
    });
  });

  it("falls back gracefully when metadata enrichment throws", async () => {
    mockGetAvailability.mockReturnValue("available");
    mockEnrichMetaWithAI.mockRejectedValue(new Error("generation failed"));

    const result = await enrichRecipeMetaSmart({
      name: "Soup",
      description: null,
      ingredientLines: ["1 l water"],
      rawYield: "Serves 4",
      rawTime: "PT45M",
      existingCategories: [{ id: "1", name: "Soup" }],
    });

    expect(result).toEqual({
      categories: [{ id: "1", name: "Soup" }],
      recipeYield: "4",
      totalTime: "45 min",
      source: "rules",
    });
  });
});
