import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";

import { db } from "../db";
import { groceryItems, recipes } from "../db/schema";
import { parseJson } from "../lib/validation";
import type { AuthEnv } from "../middleware";

const groceryCreateItemSchema = z.object({
  name: z.string().trim().min(1),
  amount: z.string().nullable().optional(),
  unit: z.string().nullable().optional(),
  recipeId: z.string().trim().min(1).nullable().optional(),
  position: z.number().int().min(0).optional(),
});

const groceryCreateBodySchema = z.union([
  groceryCreateItemSchema,
  z.array(groceryCreateItemSchema).min(1),
]);

const groceryUpdateSchema = z.object({
  name: z.string().trim().min(1).optional(),
  amount: z.string().nullable().optional(),
  unit: z.string().nullable().optional(),
  completed: z.boolean().optional(),
  completedAt: z.string().nullable().optional(),
  position: z.number().int().min(0).optional(),
});

const groceryDeleteBodySchema = z.object({
  ids: z.array(z.string().trim().min(1)).min(1),
});

function formatGroceryItem(row: typeof groceryItems.$inferSelect) {
  return {
    id: row.id,
    name: row.name,
    amount: row.amount,
    unit: row.unit,
    recipeId: row.recipeId,
    completed: row.completed,
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    position: row.position,
    createdAt: row.createdAt.toISOString(),
  };
}

export const groceryItemRoutes = new Hono<AuthEnv>();

groceryItemRoutes.get("/", async (c) => {
  const user = c.get("user");
  const rows = await db
    .select()
    .from(groceryItems)
    .where(eq(groceryItems.userId, user.id))
    .orderBy(
      asc(groceryItems.completed),
      sql`${groceryItems.completedAt} ASC NULLS FIRST`,
      asc(groceryItems.position),
      asc(groceryItems.createdAt),
    );

  return c.json(rows.map(formatGroceryItem));
});

groceryItemRoutes.post("/", async (c) => {
  const parsed = await parseJson(c, groceryCreateBodySchema);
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
  const ownedRecipeIds = new Set<string>();
  if (recipeIds.length) {
    const owned = await db
      .select({ id: recipes.id })
      .from(recipes)
      .where(and(eq(recipes.userId, user.id), inArray(recipes.id, recipeIds)));
    for (const row of owned) ownedRecipeIds.add(row.id);
  }

  const now = new Date();
  const created = await db
    .insert(groceryItems)
    .values(
      items.map((item, index) => ({
        id: crypto.randomUUID(),
        userId: user.id,
        name: item.name,
        amount: item.amount?.trim() || null,
        unit: item.unit?.trim() || null,
        recipeId:
          item.recipeId && ownedRecipeIds.has(item.recipeId)
            ? item.recipeId
            : null,
        position: item.position ?? index,
        completed: false,
        completedAt: null,
        createdAt: now,
        updatedAt: now,
      })),
    )
    .returning();

  return c.json(created.map(formatGroceryItem), 201);
});

groceryItemRoutes.patch("/:id", async (c) => {
  const parsed = await parseJson(c, groceryUpdateSchema);
  if (!parsed.ok) return parsed.response;

  const user = c.get("user");
  const id = c.req.param("id");
  const input = parsed.data;

  const [existing] = await db
    .select()
    .from(groceryItems)
    .where(and(eq(groceryItems.id, id), eq(groceryItems.userId, user.id)))
    .limit(1);

  if (!existing) {
    return c.json({ error: "Grocery item not found" }, 404);
  }

  const nextCompleted = input.completed ?? existing.completed;
  let nextCompletedAt = existing.completedAt;

  if (input.completedAt !== undefined) {
    nextCompletedAt = input.completedAt ? new Date(input.completedAt) : null;
  } else if (input.completed !== undefined) {
    nextCompletedAt = nextCompleted ? (existing.completedAt ?? new Date()) : null;
  }

  const [updated] = await db
    .update(groceryItems)
    .set({
      name: input.name ?? existing.name,
      amount:
        input.amount !== undefined ? input.amount?.trim() || null : existing.amount,
      unit:
        input.unit !== undefined ? input.unit?.trim() || null : existing.unit,
      completed: nextCompleted,
      completedAt: nextCompletedAt,
      position: input.position ?? existing.position,
      updatedAt: new Date(),
    })
    .where(and(eq(groceryItems.id, id), eq(groceryItems.userId, user.id)))
    .returning();

  return c.json(formatGroceryItem(updated));
});

groceryItemRoutes.delete("/", async (c) => {
  const user = c.get("user");
  const deleteAll = c.req.query("all") === "true";
  const deleteCompleted = c.req.query("completed") === "true";

  if (deleteAll) {
    await db.delete(groceryItems).where(eq(groceryItems.userId, user.id));
    return c.body(null, 204);
  }

  if (deleteCompleted) {
    await db
      .delete(groceryItems)
      .where(
        and(eq(groceryItems.userId, user.id), eq(groceryItems.completed, true)),
      );
    return c.body(null, 204);
  }

  const parsed = await parseJson(c, groceryDeleteBodySchema);
  if (!parsed.ok) return parsed.response;

  await db
    .delete(groceryItems)
    .where(
      and(
        eq(groceryItems.userId, user.id),
        inArray(groceryItems.id, parsed.data.ids),
      ),
    );

  return c.body(null, 204);
});
