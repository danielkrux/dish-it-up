import {
  formatIngredientLabel,
  normalizeAmountAndUnit,
  parseIngredientLine,
  parseNumericAmount,
} from "../ingredientParser";
import { parseIngredients } from "../recipe.utils";

describe("ingredientParser", () => {
  it("converts imperial and metric volume/weight units to metric", () => {
    expect(normalizeAmountAndUnit(1, "cup")).toEqual({
      amount: "240",
      unit: "ml",
    });
    expect(normalizeAmountAndUnit(2, "tbsp")).toEqual({
      amount: "30",
      unit: "ml",
    });
    expect(normalizeAmountAndUnit(1.5, "el")).toEqual({
      amount: "23",
      unit: "ml",
    });
    expect(normalizeAmountAndUnit(1, "tsp")).toEqual({
      amount: "5",
      unit: "ml",
    });
    expect(normalizeAmountAndUnit(2, "tl")).toEqual({
      amount: "10",
      unit: "ml",
    });
    expect(normalizeAmountAndUnit(2, "cl")).toEqual({
      amount: "20",
      unit: "ml",
    });
    expect(normalizeAmountAndUnit(1, "dl")).toEqual({
      amount: "100",
      unit: "ml",
    });
    expect(normalizeAmountAndUnit(1.5, "l")).toEqual({
      amount: "1500",
      unit: "ml",
    });
    expect(normalizeAmountAndUnit(2, "fl oz")).toEqual({
      amount: "60",
      unit: "ml",
    });
    expect(normalizeAmountAndUnit(4, "oz")).toEqual({
      amount: "113",
      unit: "g",
    });
    expect(normalizeAmountAndUnit(1, "lb")).toEqual({
      amount: "454",
      unit: "g",
    });
    expect(normalizeAmountAndUnit(1.5, "kg")).toEqual({
      amount: "1500",
      unit: "g",
    });
  });

  it("treats null-like sentinel units as null", () => {
    expect(normalizeAmountAndUnit(1, "nil")).toEqual({
      amount: "1",
      unit: null,
    });
    expect(normalizeAmountAndUnit(2, "null")).toEqual({
      amount: "2",
      unit: null,
    });
    expect(normalizeAmountAndUnit(3, "None")).toEqual({
      amount: "3",
      unit: null,
    });
    expect(normalizeAmountAndUnit(1, "n/a")).toEqual({
      amount: "1",
      unit: null,
    });
  });

  it("parses English and Dutch word-based quantities without matching vague articles", () => {
    expect(parseIngredientLine("een snuf zout")).toEqual({
      amount: "1",
      unit: "snuf",
      name: "Zout",
    });
    expect(parseIngredientLine("een snufje zout")).toEqual({
      amount: "1",
      unit: "snufje",
      name: "Zout",
    });
    expect(parseIngredientLine("a pinch of salt")).toEqual({
      amount: "1",
      unit: "pinch",
      name: "Salt",
    });
    expect(parseIngredientLine("twee tenen knoflook")).toEqual({
      amount: "2",
      unit: "tenen",
      name: "Knoflook",
    });
    expect(parseIngredientLine("Two tablespoons olive oil")).toEqual({
      amount: "30",
      unit: "ml",
      name: "Olive oil",
    });
    expect(parseIngredientLine("een halve citroen")).toEqual({
      amount: "0.5",
      unit: null,
      name: "Citroen",
    });
    expect(parseIngredientLine("snuf zout")).toEqual({
      amount: null,
      unit: null,
      name: "Snuf zout",
    });
    expect(parseIngredientLine("a little salt")).toEqual({
      amount: null,
      unit: null,
      name: "A little salt",
    });
  });

  it("preserves cooking prep notes in ingredient names", () => {
    expect(parseIngredientLine("200g red onion, finely chopped")).toEqual({
      amount: "200",
      unit: "g",
      name: "Red onion, finely chopped",
    });
    expect(parseIngredientLine("2 cloves garlic (minced)")).toEqual({
      amount: "2",
      unit: "cloves",
      name: "Garlic (minced)",
    });
    expect(parseIngredientLine("1 cup butter, melted and cooled")).toEqual({
      amount: "240",
      unit: "ml",
      name: "Butter, melted and cooled",
    });
  });

  it("preserves Dutch and English countable units without mixing languages", () => {
    expect(parseIngredientLine("2 tenen knoflook")).toEqual({
      amount: "2",
      unit: "tenen",
      name: "Knoflook",
    });
    expect(parseIngredientLine("1 blik tomatenblokjes")).toEqual({
      amount: "1",
      unit: "blik",
      name: "Tomatenblokjes",
    });
    expect(parseIngredientLine("2 cloves garlic")).toEqual({
      amount: "2",
      unit: "cloves",
      name: "Garlic",
    });
    expect(parseIngredientLine("1 pinch salt")).toEqual({
      amount: "1",
      unit: "pinch",
      name: "Salt",
    });
  });

  it("keeps size adjectives in the ingredient name instead of unit", () => {
    expect(parseIngredientLine("2 large eggs")).toEqual({
      amount: "2",
      unit: null,
      name: "Large eggs",
    });
    expect(parseIngredientLine("3 grote uien")).toEqual({
      amount: "3",
      unit: null,
      name: "Grote uien",
    });
  });

  it("handles unicode fractions, ASCII fractions, mixed fractions, decimal commas, ranges, attached units, and no-amount lines", () => {
    expect(parseIngredientLine("½ cup milk")).toEqual({
      amount: "120",
      unit: "ml",
      name: "Milk",
    });
    expect(parseIngredientLine("1½ tbsp olive oil")).toEqual({
      amount: "23",
      unit: "ml",
      name: "Olive oil",
    });
    expect(parseIngredientLine("1/2 tsp paprika")).toEqual({
      amount: "2.5",
      unit: "ml",
      name: "Paprika",
    });
    expect(parseIngredientLine("1 1/2 cups flour")).toEqual({
      amount: "360",
      unit: "ml",
      name: "Flour",
    });
    expect(parseIngredientLine("1,5 el sojasaus")).toEqual({
      amount: "23",
      unit: "ml",
      name: "Sojasaus",
    });
    expect(parseIngredientLine("2-3 cloves garlic")).toEqual({
      amount: "2",
      unit: "cloves",
      name: "Garlic",
    });
    expect(parseIngredientLine("250g flour")).toEqual({
      amount: "250",
      unit: "g",
      name: "Flour",
    });
    expect(parseIngredientLine("Salt and pepper to taste")).toEqual({
      amount: null,
      unit: null,
      name: "Salt and pepper to taste",
    });
  });

  it("parses numeric amounts for grocery scaling", () => {
    expect(parseNumericAmount("200")).toBe(200);
    expect(parseNumericAmount("1.5")).toBe(1.5);
    expect(parseNumericAmount("1,5")).toBe(1.5);
    expect(parseNumericAmount("1/2")).toBe(0.5);
    expect(parseNumericAmount("1 1/2")).toBe(1.5);
    expect(parseNumericAmount("½")).toBe(0.5);
    expect(parseNumericAmount(null)).toBeNull();
  });

  it("formats ingredient labels without double spaces", () => {
    expect(
      formatIngredientLabel({ amount: "2", unit: null, name: "Large eggs" })
    ).toBe("2 Large eggs");
    expect(
      formatIngredientLabel({ amount: "200", unit: "g", name: "Flour" })
    ).toBe("200 g Flour");
    expect(
      formatIngredientLabel({ amount: null, unit: null, name: "Salt to taste" })
    ).toBe("Salt to taste");
  });

  it("does not double-parse already-structured ingredients in parseIngredients", () => {
    const structured = [
      { name: "Salt to taste", amount: null, unit: null, position: 0 },
      { name: "Flour", amount: "200", unit: "g", position: 1 },
    ];
    expect(parseIngredients(structured)).toEqual(structured);

    const raw = [{ name: "1 cup milk" }];
    expect(parseIngredients(raw)).toEqual([
      { name: "Milk", amount: "240", unit: "ml", position: 0 },
    ]);
  });
});
