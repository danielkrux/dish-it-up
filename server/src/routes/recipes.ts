import {
  and,
  asc,
  desc,
  eq,
  ilike,
  inArray,
  isNotNull,
  sql,
} from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";

import { db } from "../db";
import {
  categories,
  cookLogs,
  recipeCategories,
  recipeIngredients,
  recipes,
} from "../db/schema";
import {
  filterRemoteImageUrls,
  parseRecipeYield,
  parseTotalTime,
} from "../lib/recipeMeta";
import { parseJson, ratingSchema } from "../lib/validation";
import type { AuthEnv } from "../middleware";
import { proxyRecipeParser, type RecipeParserProxy } from "../recipeParser";

const ingredientInputSchema = z.object({
  id: z.string().optional(),
  name: z.string(),
  amount: z.string().nullable().optional(),
  unit: z.string().nullable().optional(),
  position: z.number().int().min(0).optional(),
});

const categoryRefSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).optional(),
});

const recipeCreateSchema = z.object({
  name: z.string().trim().min(1),
  description: z.string().nullable().optional(),
  instructions: z.array(z.string()).default([]),
  images: z.array(z.string()).default([]),
  servings: z.number().int().positive().nullable().optional(),
  yieldText: z.string().nullable().optional(),
  totalTimeMinutes: z.number().int().positive().nullable().optional(),
  totalTimeText: z.string().nullable().optional(),
  sourceUrl: z.string().nullable().optional(),
  rating: ratingSchema.nullable().optional(),
  lastCookedAt: z.string().nullable().optional(),
  ingredients: z.array(ingredientInputSchema).default([]),
  categories: z.array(categoryRefSchema).default([]),
});

const recipeUpdateSchema = z.object({
  name: z.string().trim().min(1).optional(),
  description: z.string().nullable().optional(),
  instructions: z.array(z.string()).optional(),
  images: z.array(z.string()).optional(),
  servings: z.number().int().positive().nullable().optional(),
  yieldText: z.string().nullable().optional(),
  totalTimeMinutes: z.number().int().positive().nullable().optional(),
  totalTimeText: z.string().nullable().optional(),
  sourceUrl: z.string().nullable().optional(),
  rating: ratingSchema.nullable().optional(),
  lastCookedAt: z.string().nullable().optional(),
  ingredients: z.array(ingredientInputSchema).optional(),
  categories: z.array(categoryRefSchema).optional(),
});

const cookLogInputSchema = z.object({
  cookedAt: z.string().optional(),
  rating: ratingSchema.nullable().optional(),
  note: z.string().nullable().optional(),
});

type RecipeRow = typeof recipes.$inferSelect;
type IngredientRow = typeof recipeIngredients.$inferSelect;
type CookLogRow = typeof cookLogs.$inferSelect;

type CategorySummary = {
  id: string;
  name: string;
};

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

function formatIngredient(row: IngredientRow) {
  return {
    id: row.id,
    recipeId: row.recipeId,
    position: row.position,
    name: row.name,
    amount: row.amount,
    unit: row.unit,
  };
}

function formatCookLog(row: CookLogRow) {
  return {
    id: row.id,
    recipeId: row.recipeId,
    cookedAt: row.cookedAt.toISOString(),
    rating: row.rating,
    note: row.note,
    createdAt: row.createdAt.toISOString(),
  };
}

function formatRecipe(
  row: RecipeRow,
  ingredients: IngredientRow[],
  categoryList: CategorySummary[],
) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    instructions: row.instructions,
    images: row.images,
    servings: row.servings,
    yieldText: row.yieldText,
    totalTimeMinutes: row.totalTimeMinutes,
    totalTimeText: row.totalTimeText,
    sourceUrl: row.sourceUrl,
    rating: row.rating,
    lastCookedAt: row.lastCookedAt ? row.lastCookedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    ingredients: ingredients.map(formatIngredient),
    categories: categoryList,
  };
}

function resolveOrderClause(sortParam: string | undefined) {
  switch (sortParam) {
    case "created_at:asc":
      return [asc(recipes.createdAt), asc(recipes.name)];
    case "rating:desc":
      return [
        sql`${recipes.rating} DESC NULLS LAST`,
        desc(recipes.createdAt),
      ];
    case "rating:asc":
      return [
        sql`${recipes.rating} ASC NULLS LAST`,
        desc(recipes.createdAt),
      ];
    case "total_time:asc":
      return [
        sql`${recipes.totalTimeMinutes} ASC NULLS LAST`,
        asc(recipes.name),
      ];
    case "total_time:desc":
      return [
        sql`${recipes.totalTimeMinutes} DESC NULLS LAST`,
        asc(recipes.name),
      ];
    case "created_at:desc":
    default:
      return [desc(recipes.createdAt), asc(recipes.name)];
  }
}

function resolveTotalTime(input: {
  totalTimeMinutes?: number | null;
  totalTimeText?: string | null;
}) {
  if (input.totalTimeMinutes !== undefined && input.totalTimeMinutes !== null) {
    const text =
      input.totalTimeText?.trim() ||
      parseTotalTime(String(input.totalTimeMinutes)).totalTimeText;
    return {
      totalTimeMinutes: input.totalTimeMinutes,
      totalTimeText: text,
    };
  }
  if (input.totalTimeText !== undefined) {
    return parseTotalTime(input.totalTimeText);
  }
  return undefined;
}

function resolveYield(input: {
  servings?: number | null;
  yieldText?: string | null;
}) {
  if (input.servings !== undefined && input.servings !== null) {
    return {
      servings: input.servings,
      yieldText: input.yieldText?.trim() || null,
    };
  }
  if (input.yieldText !== undefined) {
    return parseRecipeYield(input.yieldText);
  }
  return undefined;
}

function parseOptionalTimestamp(value: string | null | undefined): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function buildIngredientRows(
  recipeId: string,
  items: z.infer<typeof ingredientInputSchema>[],
) {
  return items.flatMap((item, index) => {
    const trimmed = item.name.trim();
    if (!trimmed) return [];
    return [
      {
        id: crypto.randomUUID(),
        recipeId,
        position: item.position ?? index,
        name: trimmed,
        amount: item.amount?.trim() || null,
        unit: item.unit?.trim() || null,
      },
    ];
  });
}

async function resolveCategoryIds(
  tx: Tx,
  userId: string,
  refs: z.infer<typeof categoryRefSchema>[],
): Promise<string[]> {
  const uniqueIds = new Set<string>();
  const ownedIdSet = new Set<string>();
  const requestedIds = refs
    .map((ref) => ref.id?.trim())
    .filter((id): id is string => Boolean(id));

  if (requestedIds.length) {
    const owned = await tx
      .select({ id: categories.id })
      .from(categories)
      .where(
        and(eq(categories.userId, userId), inArray(categories.id, requestedIds)),
      );
    for (const row of owned) {
      uniqueIds.add(row.id);
      ownedIdSet.add(row.id);
    }
  }

  for (const ref of refs) {
    const refId = ref.id?.trim();
    if (refId && ownedIdSet.has(refId)) continue;
    const trimmedName = ref.name?.trim();
    if (!trimmedName) continue;

    const lowerName = trimmedName.toLowerCase();
    const [existing] = await tx
      .select({ id: categories.id })
      .from(categories)
      .where(
        and(
          eq(categories.userId, userId),
          sql`lower(btrim(${categories.name})) = ${lowerName}`,
        ),
      )
      .limit(1);

    if (existing) {
      uniqueIds.add(existing.id);
      continue;
    }

    const newId = crypto.randomUUID();
    const [created] = await tx
      .insert(categories)
      .values({ id: newId, userId, name: trimmedName })
      .onConflictDoNothing()
      .returning({ id: categories.id });

    if (created) {
      uniqueIds.add(created.id);
    } else {
      const [raced] = await tx
        .select({ id: categories.id })
        .from(categories)
        .where(
          and(
            eq(categories.userId, userId),
            sql`lower(btrim(${categories.name})) = ${lowerName}`,
          ),
        )
        .limit(1);
      if (raced) uniqueIds.add(raced.id);
    }
  }

  return Array.from(uniqueIds);
}

async function hydrateRecipes(recipeRows: RecipeRow[]) {
  if (!recipeRows.length) return [];
  const recipeIds = recipeRows.map((row) => row.id);

  const [ingredientRows, categoryJoinRows] = await Promise.all([
    db
      .select()
      .from(recipeIngredients)
      .where(inArray(recipeIngredients.recipeId, recipeIds))
      .orderBy(asc(recipeIngredients.position)),
    db
      .select({
        recipeId: recipeCategories.recipeId,
        id: categories.id,
        name: categories.name,
      })
      .from(recipeCategories)
      .innerJoin(categories, eq(categories.id, recipeCategories.categoryId))
      .where(inArray(recipeCategories.recipeId, recipeIds))
      .orderBy(asc(sql`lower(${categories.name})`)),
  ]);

  const ingredientsByRecipe = new Map<string, IngredientRow[]>();
  for (const row of ingredientRows) {
    const list = ingredientsByRecipe.get(row.recipeId) ?? [];
    list.push(row);
    ingredientsByRecipe.set(row.recipeId, list);
  }

  const categoriesByRecipe = new Map<string, CategorySummary[]>();
  for (const row of categoryJoinRows) {
    const list = categoriesByRecipe.get(row.recipeId) ?? [];
    list.push({ id: row.id, name: row.name });
    categoriesByRecipe.set(row.recipeId, list);
  }

  return recipeRows.map((row) =>
    formatRecipe(
      row,
      ingredientsByRecipe.get(row.id) ?? [],
      categoriesByRecipe.get(row.id) ?? [],
    ),
  );
}

async function loadRecipeDetail(userId: string, id: string) {
  const [row] = await db
    .select()
    .from(recipes)
    .where(and(eq(recipes.id, id), eq(recipes.userId, userId)))
    .limit(1);

  if (!row) return null;

  const [hydrated] = await hydrateRecipes([row]);
  const logs = await db
    .select()
    .from(cookLogs)
    .where(and(eq(cookLogs.userId, userId), eq(cookLogs.recipeId, id)))
    .orderBy(desc(cookLogs.cookedAt));

  return {
    ...hydrated,
    cookLogs: logs.map(formatCookLog),
  };
}

export function createRecipeRoutes(
  parseRecipe: RecipeParserProxy = proxyRecipeParser,
) {
  const routes = new Hono<AuthEnv>();

  routes.get("/", async (c) => {
    const user = c.get("user");
    const search = c.req.query("q")?.trim();
    const sort = c.req.query("sort");
    const idsParam = c.req.query("ids")?.trim();

    const conditions = [eq(recipes.userId, user.id)];

    if (search) {
      conditions.push(ilike(recipes.name, `%${search}%`));
    }

    if (idsParam) {
      const ids = idsParam
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean);
      if (!ids.length) {
        return c.json([]);
      }
      conditions.push(inArray(recipes.id, ids));
    }

    const rows = await db
      .select()
      .from(recipes)
      .where(and(...conditions))
      .orderBy(...resolveOrderClause(sort));

    return c.json(await hydrateRecipes(rows));
  });

  routes.get("/count", async (c) => {
    const user = c.get("user");
    const [result] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(recipes)
      .where(eq(recipes.userId, user.id));

    return c.json({ count: result?.count ?? 0 });
  });

  routes.get("/last-made", async (c) => {
    const user = c.get("user");
    const rows = await db
      .select({
        id: recipes.id,
        name: recipes.name,
        images: recipes.images,
        lastCookedAt: recipes.lastCookedAt,
      })
      .from(recipes)
      .where(and(eq(recipes.userId, user.id), isNotNull(recipes.lastCookedAt)))
      .orderBy(desc(recipes.lastCookedAt))
      .limit(5);

    return c.json(
      rows.map((row) => ({
        id: row.id,
        name: row.name,
        images: row.images,
        lastCookedAt: row.lastCookedAt ? row.lastCookedAt.toISOString() : null,
      })),
    );
  });

  routes.get("/parse", async (c) => {
    const source = c.req.query("url")?.trim();
    if (!source) {
      c.header("Cache-Control", "no-store");
      return c.json(
        {
          error: {
            code: "INVALID_URL",
            message: "Please enter a public HTTP or HTTPS recipe URL.",
          },
        },
        400,
      );
    }
    return parseRecipe(source, c.req.raw.signal);
  });

  routes.get("/:id", async (c) => {
    const user = c.get("user");
    const id = c.req.param("id");
    const detail = await loadRecipeDetail(user.id, id);
    if (!detail) {
      return c.json({ error: "Recipe not found" }, 404);
    }
    return c.json(detail);
  });

  routes.post("/", async (c) => {
    const parsed = await parseJson(c, recipeCreateSchema);
    if (!parsed.ok) return parsed.response;

    const user = c.get("user");
    const input = parsed.data;
    const id = crypto.randomUUID();
    const now = new Date();
    const timeMeta = resolveTotalTime(input) ?? {
      totalTimeMinutes: null,
      totalTimeText: null,
    };
    const yieldMeta = resolveYield(input) ?? {
      servings: null,
      yieldText: null,
    };
    const ingredientRows = buildIngredientRows(id, input.ingredients);
    const cleanedInstructions = input.instructions
      .map((step) => step.trim())
      .filter(Boolean);
    const cleanedImages = filterRemoteImageUrls(input.images);

    await db.transaction(async (tx) => {
      await tx.insert(recipes).values({
        id,
        userId: user.id,
        name: input.name,
        description: input.description?.trim() || null,
        instructions: cleanedInstructions,
        images: cleanedImages,
        servings: yieldMeta.servings,
        yieldText: yieldMeta.yieldText,
        totalTimeMinutes: timeMeta.totalTimeMinutes,
        totalTimeText: timeMeta.totalTimeText,
        sourceUrl: input.sourceUrl?.trim() || null,
        rating: input.rating ?? null,
        lastCookedAt: parseOptionalTimestamp(input.lastCookedAt),
        createdAt: now,
        updatedAt: now,
      });

      if (ingredientRows.length) {
        await tx.insert(recipeIngredients).values(ingredientRows);
      }

      if (input.categories.length) {
        const categoryIds = await resolveCategoryIds(
          tx,
          user.id,
          input.categories,
        );
        if (categoryIds.length) {
          await tx
            .insert(recipeCategories)
            .values(categoryIds.map((categoryId) => ({ recipeId: id, categoryId })))
            .onConflictDoNothing();
        }
      }
    });

    const created = await loadRecipeDetail(user.id, id);
    return c.json(created, 201);
  });

  routes.put("/:id", async (c) => {
    const parsed = await parseJson(c, recipeUpdateSchema);
    if (!parsed.ok) return parsed.response;

    const user = c.get("user");
    const id = c.req.param("id");
    const input = parsed.data;

    const updated = await db.transaction(async (tx) => {
      const updates: Partial<typeof recipes.$inferInsert> = {
        updatedAt: new Date(),
      };

      if (input.name !== undefined) updates.name = input.name;
      if (input.description !== undefined) {
        updates.description = input.description?.trim() || null;
      }
      if (input.instructions !== undefined) {
        updates.instructions = input.instructions
          .map((step) => step.trim())
          .filter(Boolean);
      }
      if (input.images !== undefined) {
        updates.images = filterRemoteImageUrls(input.images);
      }
      const timeMeta = resolveTotalTime(input);
      if (timeMeta !== undefined) {
        updates.totalTimeMinutes = timeMeta.totalTimeMinutes;
        updates.totalTimeText = timeMeta.totalTimeText;
      }
      const yieldMeta = resolveYield(input);
      if (yieldMeta !== undefined) {
        updates.servings = yieldMeta.servings;
        updates.yieldText = yieldMeta.yieldText;
      }
      if (input.sourceUrl !== undefined) {
        updates.sourceUrl = input.sourceUrl?.trim() || null;
      }
      if (input.rating !== undefined) {
        updates.rating = input.rating;
      }
      if (input.lastCookedAt !== undefined) {
        updates.lastCookedAt = parseOptionalTimestamp(input.lastCookedAt);
      }

      const [existing] = await tx
        .update(recipes)
        .set(updates)
        .where(and(eq(recipes.id, id), eq(recipes.userId, user.id)))
        .returning({ id: recipes.id });

      if (!existing) return false;

      if (input.ingredients !== undefined) {
        await tx
          .delete(recipeIngredients)
          .where(eq(recipeIngredients.recipeId, id));
        const ingredientRows = buildIngredientRows(id, input.ingredients);
        if (ingredientRows.length) {
          await tx.insert(recipeIngredients).values(ingredientRows);
        }
      }

      if (input.categories !== undefined) {
        await tx
          .delete(recipeCategories)
          .where(eq(recipeCategories.recipeId, id));
        if (input.categories.length) {
          const categoryIds = await resolveCategoryIds(
            tx,
            user.id,
            input.categories,
          );
          if (categoryIds.length) {
            await tx
              .insert(recipeCategories)
              .values(
                categoryIds.map((categoryId) => ({ recipeId: id, categoryId })),
              )
              .onConflictDoNothing();
          }
        }
      }

      return true;
    });

    if (!updated) {
      return c.json({ error: "Recipe not found" }, 404);
    }

    const detail = await loadRecipeDetail(user.id, id);
    return c.json(detail);
  });

  routes.post("/:id/logs", async (c) => {
    const parsed = await parseJson(c, cookLogInputSchema);
    if (!parsed.ok) return parsed.response;

    const user = c.get("user");
    const recipeId = c.req.param("id");
    const input = parsed.data;
    const cookedAt = parseOptionalTimestamp(input.cookedAt) ?? new Date();
    const logId = crypto.randomUUID();

    const createdLog = await db.transaction(async (tx) => {
      const [owned] = await tx
        .select({ id: recipes.id })
        .from(recipes)
        .where(and(eq(recipes.id, recipeId), eq(recipes.userId, user.id)))
        .limit(1);

      if (!owned) return null;

      const [log] = await tx
        .insert(cookLogs)
        .values({
          id: logId,
          userId: user.id,
          recipeId,
          cookedAt,
          rating: input.rating ?? null,
          note: input.note?.trim() || null,
        })
        .returning();

      const [latest] = await tx
        .select({ cookedAt: cookLogs.cookedAt })
        .from(cookLogs)
        .where(and(eq(cookLogs.userId, user.id), eq(cookLogs.recipeId, recipeId)))
        .orderBy(desc(cookLogs.cookedAt))
        .limit(1);

      const latestCookedAt =
        latest?.cookedAt instanceof Date
          ? latest.cookedAt
          : latest?.cookedAt
            ? new Date(latest.cookedAt)
            : cookedAt;

      const recipeUpdate: Partial<typeof recipes.$inferInsert> = {
        lastCookedAt: latestCookedAt,
        updatedAt: new Date(),
      };
      if (input.rating !== undefined) {
        recipeUpdate.rating = input.rating;
      }

      await tx
        .update(recipes)
        .set(recipeUpdate)
        .where(and(eq(recipes.id, recipeId), eq(recipes.userId, user.id)));

      return log;
    });

    if (!createdLog) {
      return c.json({ error: "Recipe not found" }, 404);
    }

    const recipe = await loadRecipeDetail(user.id, recipeId);
    return c.json({ log: formatCookLog(createdLog), recipe }, 201);
  });

  routes.delete("/:id", async (c) => {
    const user = c.get("user");
    const id = c.req.param("id");

    await db
      .delete(recipes)
      .where(and(eq(recipes.id, id), eq(recipes.userId, user.id)));

    return c.body(null, 204);
  });

  return routes;
}

export const recipeRoutes = createRecipeRoutes();
