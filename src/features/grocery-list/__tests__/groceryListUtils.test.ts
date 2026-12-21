import type { Ingredient } from "~/features/recipe/recipe.types";
import {
  formatGroceryLabel,
  formatScaledNumber,
  mergeIngredientsForGroceries,
  scaleIngredientAmount,
} from "../groceryList.utils";

function makeIngredient(
  id: string,
  name: string,
  amount: string | null,
  unit: string | null = null,
): Ingredient {
  return {
    id,
    recipeId: "r1",
    position: 0,
    name,
    amount,
    unit,
  };
}

describe("groceryList utils", () => {
  it("formats scaled numbers without trailing zeros", () => {
    expect(formatScaledNumber(2)).toBe("2");
    expect(formatScaledNumber(1.5)).toBe("1.5");
    expect(formatScaledNumber(0.25)).toBe("0.25");
    expect(formatScaledNumber(1.33333)).toBe("1.33");
  });

  it("scales numeric and fractional amounts and preserves non-numeric text", () => {
    expect(scaleIngredientAmount("200", 1.5)).toBe("300");
    expect(scaleIngredientAmount("1/2", 2)).toBe("1");
    expect(scaleIngredientAmount("snufje", 2)).toBe("snufje");
    expect(scaleIngredientAmount(null, 2)).toBeNull();
  });

  it("formats grocery labels cleanly", () => {
    expect(
      formatGroceryLabel({ amount: "250", unit: "g", name: "ricotta" }, 1.5),
    ).toBe("375 g ricotta");
    expect(
      formatGroceryLabel({ amount: null, unit: null, name: "peper en zout" }),
    ).toBe("peper en zout");
  });

  it("merges duplicate ingredients case-insensitively including fractions without NaN", () => {
    const merged = mergeIngredientsForGroceries([
      makeIngredient("1", "Knoflook", "2", "teen"),
      makeIngredient("2", "knoflook ", "1/2", "teen"),
      makeIngredient("3", "Ricotta", "250", "g"),
      makeIngredient("4", "ricotta", "125.5", "g"),
      makeIngredient("5", "Olijfolie", "scheutje", null),
      makeIngredient("6", "olijfolie", null, null),
    ]);

    expect(merged).toEqual([
      { name: "Knoflook", amount: "2.5", unit: "teen" },
      { name: "Ricotta", amount: "375.5", unit: "g" },
      { name: "Olijfolie", amount: "scheutje", unit: null },
    ]);
  });
});
