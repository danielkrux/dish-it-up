import { and, asc, desc, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";

import { db } from "../db";
import { categories, recipeCategories } from "../db/schema";
import { isUniqueViolation, parseJson } from "../lib/validation";
import type { AuthEnv } from "../middleware";

const categoryBodySchema = z.object({
  name: z.string().trim().min(1, "Category name is required"),
});

export const categoryRoutes = new Hono<AuthEnv>();

categoryRoutes.get("/", async (c) => {
  const user = c.get("user");
  const rows = await db
    .select({
      id: categories.id,
      name: categories.name,
      numberOfRecipes: sql<number>`count(${recipeCategories.recipeId})::int`,
    })
    .from(categories)
    .leftJoin(
      recipeCategories,
      eq(recipeCategories.categoryId, categories.id),
    )
    .where(eq(categories.userId, user.id))
    .groupBy(categories.id)
    .orderBy(
      desc(sql`count(${recipeCategories.recipeId})`),
      asc(sql`lower(${categories.name})`),
    );

  return c.json(rows);
});

categoryRoutes.post("/", async (c) => {
  const parsed = await parseJson(c, categoryBodySchema);
  if (!parsed.ok) return parsed.response;

  const user = c.get("user");
  const id = crypto.randomUUID();

  try {
    const [created] = await db
      .insert(categories)
      .values({
        id,
        userId: user.id,
        name: parsed.data.name,
      })
      .returning({
        id: categories.id,
        name: categories.name,
      });

    return c.json({ ...created, numberOfRecipes: 0 }, 201);
  } catch (error) {
    if (isUniqueViolation(error)) {
      return c.json({ error: "Category already exists" }, 409);
    }
    throw error;
  }
});

categoryRoutes.patch("/:id", async (c) => {
  const parsed = await parseJson(c, categoryBodySchema);
  if (!parsed.ok) return parsed.response;

  const user = c.get("user");
  const id = c.req.param("id");

  try {
    const [updated] = await db
      .update(categories)
      .set({ name: parsed.data.name })
      .where(and(eq(categories.id, id), eq(categories.userId, user.id)))
      .returning({
        id: categories.id,
        name: categories.name,
      });

    if (!updated) {
      return c.json({ error: "Category not found" }, 404);
    }
    return c.json(updated);
  } catch (error) {
    if (isUniqueViolation(error)) {
      return c.json({ error: "Category already exists" }, 409);
    }
    throw error;
  }
});

categoryRoutes.delete("/:id", async (c) => {
  const user = c.get("user");
  const id = c.req.param("id");

  await db
    .delete(categories)
    .where(and(eq(categories.id, id), eq(categories.userId, user.id)));

  return c.body(null, 204);
});
