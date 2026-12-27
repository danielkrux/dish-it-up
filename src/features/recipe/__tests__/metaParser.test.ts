import {
  inferRecipeYieldFromText,
  matchExistingCategories,
  normalizeRecipeYield,
  normalizeTotalTime,
  suggestCategoriesDeterministic,
} from "../metaParser";

describe("metaParser", () => {
  it("normalizes recipe yield strings", () => {
    expect(normalizeRecipeYield("Serves 4-6")).toBe("4");
    expect(normalizeRecipeYield("4 personen")).toBe("4");
    expect(normalizeRecipeYield("6")).toBe("6");
    expect(normalizeRecipeYield("A big batch")).toBe("A big batch");
    expect(normalizeRecipeYield("nil")).toBeNull();
    expect(normalizeRecipeYield("null")).toBeNull();
    expect(normalizeRecipeYield("none")).toBeNull();
    expect(normalizeRecipeYield(null)).toBeNull();
    expect(normalizeRecipeYield("   ")).toBeNull();
  });

  it("normalizes ISO 8601 and verbose total time strings", () => {
    expect(normalizeTotalTime("PT45M")).toBe("45 min");
    expect(normalizeTotalTime("PT1H30M")).toBe("1 hr 30 min");
    expect(normalizeTotalTime("P0DT2H")).toBe("2 hr");
    expect(normalizeTotalTime("PT0M")).toBeNull();
    expect(normalizeTotalTime("45 minutes")).toBe("45 min");
    expect(normalizeTotalTime("1 uur 15 minuten")).toBe("1 hr 15 min");
    expect(normalizeTotalTime("30 min")).toBe("30 min");
    expect(normalizeTotalTime("nil")).toBeNull();
    expect(normalizeTotalTime("null")).toBeNull();
    expect(normalizeTotalTime("none")).toBeNull();
    expect(normalizeTotalTime(null)).toBeNull();
  });

  it("matches only existing categories case-insensitively with deduplication and max 3", () => {
    const existing = [
      { id: "1", name: "Pasta" },
      { id: "2", name: "Quick & Easy" },
      { id: "3", name: "Vegetarian" },
      { id: "4", name: "Dinner" },
    ];

    expect(
      matchExistingCategories(
        [" pasta ", "Invented Category", "PASTA", "quick & easy", "vegetarian", "dinner"],
        existing
      )
    ).toEqual([
      { id: "1", name: "Pasta" },
      { id: "2", name: "Quick & Easy" },
      { id: "3", name: "Vegetarian" },
    ]);
  });

  it("infers recipe yield from Dutch and English description/instruction text", () => {
    expect(
      inferRecipeYieldFromText([
        "Maak het deeg volgens dit recept voor pizza deeg. Verdeel het deeg in 4 bollen en laat deze rijzen.",
      ])
    ).toBe("4");
    expect(inferRecipeYieldFromText(["Heerlijke soep voor 6 personen."])).toBe("6");
    expect(inferRecipeYieldFromText(["Serves 4-6 hungry people"])).toBe("4");
    expect(inferRecipeYieldFromText(["Geen aantal hier."])).toBeNull();
  });

  it("suggests matching existing categories deterministically", () => {
    const existing = [
      { id: "1", name: "Dessert" },
      { id: "2", name: "Ontbijt" },
      { id: "3", name: "Bakken" },
      { id: "4", name: "Hoofdgerecht" },
    ];

    expect(
      suggestCategoriesDeterministic({
        name: "Pizza met pulled chicken – recept",
        description: "Zelf pizza maken met pulled chicken en cheddar.",
        instructions: ["Verdeel het deeg in 4 bollen."],
        existingCategories: existing,
      }).map((c) => c.name)
    ).toEqual(expect.arrayContaining(["Hoofdgerecht", "Bakken"]));

    expect(
      suggestCategoriesDeterministic({
        name: "Hemelse modder",
        description: "Een heerlijk chocoladedessert.",
        existingCategories: existing,
      }).map((c) => c.name)
    ).toEqual(["Dessert"]);
  });
});
