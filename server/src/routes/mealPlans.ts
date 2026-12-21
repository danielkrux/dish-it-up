import { and, asc, eq, gte, inArray, lte } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";

import { db } from "../db";
import { mealPlans, recipes } from "../db/schema";
import { isoDateSchema, parseJson } from "../lib/validation";
import type { AuthEnv } from "../middleware";

const mealPlanCreateItemSchema = z
  .object({
    date: isoDateSchema,
    recipeId: z.string().trim().min(1).nullable().optional(),
    note: z.string().nullable().optional(),
  })
  .refine(
    (item) => Boolean(item.recipeId || item.note?.trim()),
    "Either recipeId or a non-empty note is required",
  );

const mealPlanCreateBodySchema = z.union([
  mealPlanCreateItemSchema,
  z.array(mealPlanCreateItemSchema).min(1),
]);

const mealPlanUpdateSchema = z.object({
  date: isoDateSchema.optional(),
  recipeId: z.string().trim().min(1).nullable().optional(),
  note: z.string().nullable().optional(),
});

function formatMealPlan(
  row: typeof mealPlans.$inferSelect,
  recipe: {
    id: string;
    name: string;
    images: string[];
    servings: number | null;
    yieldText: string | null;
    totalTimeMinutes: number | null;
    totalTimeText: string | null;
    lastCookedAt: Date | null;
    rating: number | null;
  } | null,
) {
  return {
    id: row.id,
    date: row.date,
    recipeId: row.recipeId,
    note: row.note,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    recipe: recipe
      ? {
          id: recipe.id,
          name: recipe.name,
          images: recipe.images,
          servings: recipe.servings,
          yieldText: recipe.yieldText,
          totalTimeMinutes: recipe.totalTimeMinutes,
          totalTimeText: recipe.totalTimeText,
          lastCookedAt: recipe.lastCookedAt
            ? recipe.lastCookedAt.toISOString()
            : null,
          rating: recipe.rating,
        }
      : null,
  };
}

export const mealPlanRoutes = new Hono<AuthEnv>();

mealPlanRoutes.get("/", async (c) => {
  const user = c.get("user");
  const fromParam = c.req.query("from")?.trim();
  const toParam = c.req.query("to")?.trim();

  const conditions = [eq(mealPlans.userId, user.id)];

  if (fromParam) {
    const parsedFrom = isoDateSchema.safeParse(fromParam);
    if (!parsedFrom.success) {
      return c.json({ error: "Invalid 'from' date parameter" }, 400);
    }
    conditions.push(gte(mealPlans.date, parsedFrom.data));
  }

  if (toParam) {
    const parsedTo = isoDateSchema.safeParse(toParam);
    if (!parsedTo.success) {
      return c.json({ error: "Invalid 'to' date parameter" }, 400);
    }
    conditions.push(lte(mealPlans.date, parsedTo.data));
  }

  const rows = await db
    .select({
      mealPlan: mealPlans,
      recipe: {
        id: recipes.id,
        name: recipes.name,
        images: recipes.images,
        servings: recipes.servings,
        yieldText: recipes.yieldText,
        totalTimeMinutes: recipes.totalTimeMinutes,
        totalTimeText: recipes.totalTimeText,
        lastCookedAt: recipes.lastCookedAt,
        rating: recipes.rating,
      },
    })
    .from(mealPlans)
    .leftJoin(recipes, eq(recipes.id, mealPlans.recipeId))
    .where(and(...conditions))
    .orderBy(asc(mealPlans.date), asc(mealPlans.createdAt));

  return c.json(rows.map((row) => formatMealPlan(row.mealPlan, row.recipe)));
});

mealPlanRoutes.post("/", async (c) => {
  const parsed = await parseJson(c, mealPlanCreateBodySchema);
  if (!parsed.ok) return parsed.response;

  const user = c.get("user");
  const items = Array.isArray(parsed.data) ? parsed.data : [parsed.data];

  const recipeIds = Array.from(
    new Set(
      items
        .map((item) => item.recipeId)
        .filter((id): id is string => Boolean(id)),
    ),
  );

  if (recipeIds.length) {
    const owned = await db
      .select({ id: recipes.id })
      .from(recipes)
      .where(and(eq(recipes.userId, user.id), inArray(recipes.id, recipeIds)));
    if (owned.length !== recipeIds.length) {
      return c.json({ error: "One or more recipes were not found" }, 404);
    }
  }

  const now = new Date();
  const created = await db
    .insert(mealPlans)
    .values(
      items.map((item) => ({
        id: crypto.randomUUID(),
        userId: user.id,
        date: item.date,
        recipeId: item.recipeId ?? null,
        note: item.note?.trim() || null,
        createdAt: now,
        updatedAt: now,
      })),
    )
    .returning();

  return c.json(
    created.map((row) => formatMealPlan(row, null)),
    201,
  );
});

mealPlanRoutes.patch("/:id", async (c) => {
  const parsed = await parseJson(c, mealPlanUpdateSchema);
  if (!parsed.ok) return parsed.response;

  const user = c.get("user");
  const id = c.req.param("id");
  const input = parsed.data;

  const [existing] = await db
    .select()
    .from(mealPlans)
    .where(and(eq(mealPlans.id, id), eq(mealPlans.userId, user.id)))
    .limit(1);

  if (!existing) {
    return c.json({ error: "Meal plan not found" }, 404);
  }

  const nextRecipeId =
    input.recipeId !== undefined ? input.recipeId : existing.recipeId;
  const nextNote =
    input.note !== undefined ? input.note?.trim() || null : existing.note;

  if (!nextRecipeId && !nextNote) {
    return c.json(
      { error: "Either recipeId or a non-empty note is required" },
      400,
    );
  }

  if (input.recipeId) {
    const [ownedRecipe] = await db
      .select({ id: recipes.id })
      .from(recipes)
      .where(and(eq(recipes.id, input.recipeId), eq(recipes.userId, user.id)))
      .limit(1);
    if (!ownedRecipe) {
      return c.json({ error: "Recipe not found" }, 404);
    }
  }

  const [updated] = await db
    .update(mealPlans)
    .set({
      date: input.date ?? existing.date,
      recipeId: nextRecipeId,
      note: nextNote,
      updatedAt: new Date(),
    })
    .where(and(eq(mealPlans.id, id), eq(mealPlans.userId, user.id)))
    .returning();

  return c.json(formatMealPlan(updated, null));
});

mealPlanRoutes.delete("/:id", async (c) => {
  const user = c.get("user");
  const id = c.req.param("id");

  await db
    .delete(mealPlans)
    .where(and(eq(mealPlans.id, id), eq(mealPlans.userId, user.id)));

  return c.body(null, 204);
});
