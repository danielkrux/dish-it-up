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

  it("uses hybrid merge: trusts deterministic numbers while accepting AI names and filling word-based quantities", async () => {
    mockGetAvailability.mockReturnValue("available");
    mockParseWithAI.mockResolvedValue([
      { name: "red onion, finely chopped", amount: 99, unit: "kg" },
      { name: "olive oil", amount: 2, unit: "tbsp" },
    ]);

    const result = await parseIngredientsSmart([
      "1 cup red onion, finely chopped",
      "Two tablespoons olive oil",
    ]);

    expect(result.source).toBe("apple-ai");
    expect(result.ingredients).toEqual([
      { name: "Red onion, finely chopped", amount: "240", unit: "ml" },
      { name: "Olive oil", amount: "30", unit: "ml" },
    ]);
  });

  it("batches lines in chunks of 15 and falls back per batch on error or length mismatch", async () => {
    mockGetAvailability.mockReturnValue("available");
    const lines = Array.from({ length: 18 }, (_, i) => `${i + 1} g salt`);

    mockParseWithAI
      .mockResolvedValueOnce(
        lines.slice(0, 15).map(() => ({ name: "sea salt", amount: 1, unit: "g" }))
      )
      .mockResolvedValueOnce([{ name: "wrong length", amount: 1, unit: "g" }]);

    const result = await parseIngredientsSmart(lines);

    expect(mockParseWithAI).toHaveBeenCalledTimes(2);
    expect(mockParseWithAI.mock.calls[0][0]).toHaveLength(15);
    expect(mockParseWithAI.mock.calls[1][0]).toHaveLength(3);
    expect(result.source).toBe("apple-ai");
    expect(result.ingredients).toHaveLength(18);
    expect(result.ingredients[0]).toEqual({ name: "Sea salt", amount: "1", unit: "g" });
    expect(result.ingredients[15]).toEqual({ name: "Salt", amount: "16", unit: "g" });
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
