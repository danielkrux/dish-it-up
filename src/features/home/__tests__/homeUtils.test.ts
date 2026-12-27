import {
  filterAndSortRecipes,
  formatRecipeTime,
  selectTonightsPick,
} from "../home.utils";
import type { Recipe } from "~/features/recipe/recipe.types";

function makeRecipe(overrides: Partial<Recipe> & { id: string; name: string }): Recipe {
  return {
    description: null,
    instructions: [],
    images: [],
    servings: 4,
    yieldText: null,
    totalTimeMinutes: null,
    totalTimeText: null,
    sourceUrl: null,
    rating: null,
    lastCookedAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    categories: [],
    ingredients: [],
    ...overrides,
  };
}

const pasta = makeRecipe({
  id: "1",
  name: "Citroen-ricotta linguine",
  description: "Frisse pasta voor doordeweeks",
  images: ["https://example.com/pasta.jpg"],
  totalTimeMinutes: 20,
  totalTimeText: "20 min",
  categories: [{ id: "dinner", name: "Dinner" }],
  ingredients: [
    { id: "i1", recipeId: "1", position: 0, name: "ricotta", amount: "250", unit: "g" },
    { id: "i2", recipeId: "1", position: 1, name: "dille", amount: "15", unit: "g" },
  ],
});

const bowl = makeRecipe({
  id: "2",
  name: "Eenpans Shoarma Bowl",
  images: ["https://example.com/bowl.jpg"],
  totalTimeMinutes: 35,
  categories: [{ id: "dinner", name: "Dinner" }],
  ingredients: [
    { id: "i3", recipeId: "2", position: 0, name: "kippendijfilet", amount: "500", unit: "g" },
  ],
});

const sauce = makeRecipe({
  id: "3",
  name: "Kaassaus maken",
  images: [],
  totalTimeMinutes: 15,
  categories: [{ id: "sides", name: "Sides" }],
  ingredients: [
    { id: "i4", recipeId: "3", position: 0, name: "cheddar", amount: "100", unit: "g" },
  ],
});

const untimed = makeRecipe({
  id: "4",
  name: "Appeltaart",
  images: [],
  totalTimeMinutes: null,
  categories: [{ id: "baking", name: "Baking" }],
  ingredients: [
    { id: "i5", recipeId: "4", position: 0, name: "appels", amount: "4", unit: null },
  ],
});

const all = [pasta, bowl, sauce, untimed];

describe("home utils", () => {
  it("matches recipe names, ingredients, descriptions, and categories case-insensitively", () => {
    expect(filterAndSortRecipes(all, { query: "RICOTTA" }).map((r) => r.id)).toEqual(["1"]);
    expect(filterAndSortRecipes(all, { query: "kippendij" }).map((r) => r.id)).toEqual(["2"]);
    expect(filterAndSortRecipes(all, { query: "doordeweeks" }).map((r) => r.id)).toEqual(["1"]);
    expect(filterAndSortRecipes(all, { query: "baking" }).map((r) => r.id)).toEqual(["4"]);
  });

  it("filters by category, quick meals (<= 30 min), favourites, and combinations", () => {
    expect(filterAndSortRecipes(all, { categoryId: "dinner" }).map((r) => r.id)).toEqual([
      "1",
      "2",
    ]);
    expect(filterAndSortRecipes(all, { quickOnly: true }).map((r) => r.id)).toEqual([
      "1",
      "3",
    ]);
    expect(
      filterAndSortRecipes(all, { favoritesOnly: true, favoriteIds: new Set(["2", "4"]) }).map(
        (r) => r.id,
      ),
    ).toEqual(["2", "4"]);
    expect(
      filterAndSortRecipes(all, {
        categoryId: "dinner",
        quickOnly: true,
        favoritesOnly: true,
        favoriteIds: new Set(["1", "2"]),
      }).map((r) => r.id),
    ).toEqual(["1"]);
  });

  it("sorts alphabetically for name:asc without mutating input", () => {
    const sorted = filterAndSortRecipes(all, { sort: "name:asc" });
    expect(sorted.map((r) => r.name)).toEqual([
      "Appeltaart",
      "Citroen-ricotta linguine",
      "Eenpans Shoarma Bowl",
      "Kaassaus maken",
    ]);
    expect(all.map((r) => r.id)).toEqual(["1", "2", "3", "4"]);
  });

  it("selects Tonight's Pick only in default view and excludes it from remaining", () => {
    const result = selectTonightsPick([sauce, pasta, bowl], true);
    expect(result.featured?.id).toBe("1");
    expect(result.remaining.map((r) => r.id)).toEqual(["3", "2"]);

    const filtered = selectTonightsPick([pasta, bowl], false);
    expect(filtered.featured).toBeNull();
    expect(filtered.remaining.map((r) => r.id)).toEqual(["1", "2"]);

    const noPhotos = selectTonightsPick([sauce, untimed], true);
    expect(noPhotos.featured).toBeNull();
    expect(noPhotos.remaining.map((r) => r.id)).toEqual(["3", "4"]);
  });

  it("formats recipe time from text or minutes fallback", () => {
    expect(formatRecipeTime(pasta)).toBe("20 min");
    expect(formatRecipeTime(bowl)).toBe("35 min");
    expect(formatRecipeTime(untimed)).toBeNull();
  });
});
