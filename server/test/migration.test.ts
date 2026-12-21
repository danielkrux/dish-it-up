import { describe, expect, test } from "bun:test";

import {
  deterministicUuid,
  planCategoryDeduplication,
  transformGroceryRow,
  transformMealPlanRow,
  transformRecipeRow,
} from "../scripts/migrate-from-supabase";
import {
  parseRecipeYield,
  parseTotalTime,
  sanitizeRating,
} from "../src/lib/recipeMeta";

describe("recipeMeta helpers", () => {
  test("parses ISO 8601, English, and Dutch durations", () => {
    expect(parseTotalTime("PT45M")).toEqual({
      totalTimeMinutes: 45,
      totalTimeText: "45 min",
    });
    expect(parseTotalTime("PT1H30M")).toEqual({
      totalTimeMinutes: 90,
      totalTimeText: "1 hr 30 min",
    });
    expect(parseTotalTime("1 uur 15 min")).toEqual({
      totalTimeMinutes: 75,
      totalTimeText: "1 hr 15 min",
    });
    expect(parseTotalTime("20")).toEqual({
      totalTimeMinutes: 20,
      totalTimeText: "20 min",
    });
    expect(parseTotalTime("overnight")).toEqual({
      totalTimeMinutes: null,
      totalTimeText: "overnight",
    });
    expect(parseTotalTime(null)).toEqual({
      totalTimeMinutes: null,
      totalTimeText: null,
    });
  });

  test("parses recipe yield into servings and optional yieldText", () => {
    expect(parseRecipeYield("4")).toEqual({ servings: 4, yieldText: null });
    expect(parseRecipeYield("4 servings")).toEqual({
      servings: 4,
      yieldText: null,
    });
    expect(parseRecipeYield("12 muffins")).toEqual({
      servings: 12,
      yieldText: "12 muffins",
    });
    expect(parseRecipeYield("1 loaf")).toEqual({
      servings: 1,
      yieldText: "1 loaf",
    });
  });

  test("sanitizes legacy ratings", () => {
    expect(sanitizeRating(-1)).toBeNull();
    expect(sanitizeRating(0)).toBeNull();
    expect(sanitizeRating(6)).toBeNull();
    expect(sanitizeRating(3.5)).toBeNull();
    expect(sanitizeRating(1)).toBe(1);
    expect(sanitizeRating(5)).toBe(5);
  });
});

describe("migration helpers", () => {
  test("deterministicUuid produces stable RFC 4122 v5 UUIDs", () => {
    const a = deterministicUuid("recipe", 42);
    const b = deterministicUuid("recipe", 42);
    const c = deterministicUuid("category", 42);
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  test("deduplicates case-insensitive categories per user", () => {
    const plan = planCategoryDeduplication([
      { id: 1, user_id: "u1", name: "Dinner", created_at: "2025-01-01T00:00:00Z" },
      { id: 2, user_id: "u1", name: " dinner ", created_at: "2025-01-02T00:00:00Z" },
      { id: 3, user_id: "u2", name: "Dinner", created_at: "2025-01-02T00:00:00Z" },
      { id: 4, user_id: null, name: "Orphan", created_at: "2025-01-02T00:00:00Z" },
    ]);

    expect(plan.canonical).toHaveLength(2);
    expect(plan.duplicateCount).toBe(1);
    expect(plan.orphanCount).toBe(1);
    expect(plan.idMap.get(1)).toBe(plan.idMap.get(2));
    expect(plan.idMap.get(1)).not.toBe(plan.idMap.get(3));
  });

  test("transforms recipe rows, sanitizes rating, flags Supabase URLs, and seeds cookLog", () => {
    const result = transformRecipeRow({
      id: 10,
      user_id: "u1",
      name: "Pasta",
      description: "Simple pasta",
      instructions: ["Boil", null, "  ", "Serve"],
      images: [
        "https://example.com/pasta.jpg",
        "https://abc.supabase.co/storage/v1/object/public/recipe-images/10/0",
      ],
      recipe_yield: "4 servings",
      total_time: "PT30M",
      source_url: "https://example.com/recipe",
      rating: -1,
      last_cooked: "2026-01-10T18:00:00Z",
      created_at: "2025-12-01T12:00:00Z",
    });

    expect(result).not.toBeNull();
    expect(result!.recipe.rating).toBeNull();
    expect(result!.hadInvalidRating).toBe(true);
    expect(result!.recipe.servings).toBe(4);
    expect(result!.recipe.yieldText).toBeNull();
    expect(result!.recipe.totalTimeMinutes).toBe(30);
    expect(result!.recipe.totalTimeText).toBe("30 min");
    expect(result!.recipe.instructions).toEqual(["Boil", "Serve"]);
    expect(result!.supabaseImageUrls).toHaveLength(1);
    expect(result!.cookLog).not.toBeNull();
    expect(result!.cookLog?.recipeId).toBe(result!.recipe.id);
  });

  test("transforms meal plans and grocery items cleanly", () => {
    const recipeMap = new Map([[10, deterministicUuid("recipe", 10)]]);
    expect(
      transformMealPlanRow(
        {
          id: 1,
          user_id: "u1",
          date: "2026-12-19",
          recipe_id: null,
          note: "   ",
          created_at: "2026-12-19T10:00:00Z",
        },
        recipeMap,
      ),
    ).toBeNull();

    const mealPlan = transformMealPlanRow(
      {
        id: 2,
        user_id: "u1",
        date: "2026-12-19",
        recipe_id: 10,
        note: null,
        created_at: "2026-12-19T10:00:00Z",
      },
      recipeMap,
    );
    expect(mealPlan?.date).toBe("2026-12-19");
    expect(mealPlan?.recipeId).toBe(recipeMap.get(10));

    expect(
      transformGroceryRow(
        {
          id: 1,
          user_id: "u1",
          name: "   ",
          completed: false,
          completed_at: null,
          created_at: "2026-12-19T10:00:00Z",
        },
        0,
      ),
    ).toBeNull();

    const grocery = transformGroceryRow(
      {
        id: 2,
        user_id: "u1",
        name: "200 g Pasta",
        completed: true,
        completed_at: "2026-12-19T11:00:00Z",
        created_at: "2026-12-19T10:00:00Z",
      },
      3,
    );
    expect(grocery?.name).toBe("200 g Pasta");
    expect(grocery?.position).toBe(3);
  });
});
