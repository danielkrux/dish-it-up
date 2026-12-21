import { createHash } from "node:crypto";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
import { Pool } from "pg";

import * as schema from "../src/db/schema";
import {
  filterRemoteImageUrls,
  parseRecipeYield,
  parseTotalTime,
  sanitizeRating,
} from "../src/lib/recipeMeta";

// Fixed namespace UUID for deterministic UUIDv5 generation across migration re-runs.
const DISH_IT_UP_NAMESPACE = "6f1b8e2e-4f2d-4c5a-9b8e-1f2a3b4c5d6e";

/** Generate a deterministic RFC 4122 v5 UUID from a table namespace and legacy ID/key. */
export function deterministicUuid(namespace: string, key: string | number): string {
  const nsHex = DISH_IT_UP_NAMESPACE.replaceAll("-", "");
  const nsBytes = Buffer.from(nsHex, "hex");
  const nameBytes = Buffer.from(`${namespace}:${String(key)}`, "utf8");
  const hash = createHash("sha1").update(nsBytes).update(nameBytes).digest();

  const bytes = Buffer.from(hash.subarray(0, 16));
  bytes[6] = (bytes[6] & 0x0f) | 0x50; // version 5
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant RFC 4122

  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export type LegacyCategoryRow = {
  id: number;
  user_id: string | null;
  name: string;
  created_at: Date | string;
};

export type PlannedCategory = {
  id: string;
  userId: string;
  name: string;
  createdAt: Date;
};

/** Deduplicate case-insensitive category names per user and map old integer IDs to canonical UUIDs. */
export function planCategoryDeduplication(rows: LegacyCategoryRow[]): {
  canonical: PlannedCategory[];
  idMap: Map<number, string>;
  ownerMap: Map<string, string>;
  duplicateCount: number;
  orphanCount: number;
} {
  const canonical: PlannedCategory[] = [];
  const idMap = new Map<number, string>();
  const ownerMap = new Map<string, string>();
  const seenByUserKey = new Map<string, string>();
  let duplicateCount = 0;
  let orphanCount = 0;

  const sorted = [...rows].sort((a, b) => a.id - b.id);
  for (const row of sorted) {
    if (!row.user_id) {
      orphanCount += 1;
      continue;
    }
    const trimmedName = (row.name ?? "").trim();
    if (!trimmedName) {
      orphanCount += 1;
      continue;
    }
    const key = `${row.user_id}::${trimmedName.toLowerCase()}`;
    const existing = seenByUserKey.get(key);
    if (existing) {
      idMap.set(row.id, existing);
      duplicateCount += 1;
      continue;
    }

    const newId = deterministicUuid("category", row.id);
    seenByUserKey.set(key, newId);
    idMap.set(row.id, newId);
    ownerMap.set(newId, row.user_id);
    canonical.push({
      id: newId,
      userId: row.user_id,
      name: trimmedName,
      createdAt: new Date(row.created_at),
    });
  }

  return { canonical, idMap, ownerMap, duplicateCount, orphanCount };
}

export type LegacyRecipeRow = {
  id: number;
  user_id: string | null;
  name: string | null;
  description: string | null;
  instructions: (string | null)[] | null;
  images: (string | null)[] | null;
  recipe_yield: string | null;
  total_time: string | null;
  source_url: string | null;
  rating: number | null;
  last_cooked: Date | string | null;
  created_at: Date | string;
};

export function transformRecipeRow(
  row: LegacyRecipeRow,
  options?: { stripSupabaseImages?: boolean },
) {
  if (!row.user_id) return null;

  const id = deterministicUuid("recipe", row.id);
  const createdAt = new Date(row.created_at);
  const lastCookedAt = row.last_cooked ? new Date(row.last_cooked) : null;
  const timeMeta = parseTotalTime(row.total_time);
  const yieldMeta = parseRecipeYield(row.recipe_yield);
  const rating = sanitizeRating(row.rating);

  const remoteImages = filterRemoteImageUrls(row.images);
  const supabaseImageUrls = remoteImages.filter((url) =>
    url.includes("supabase.co/storage"),
  );
  const images = options?.stripSupabaseImages
    ? remoteImages.filter((url) => !url.includes("supabase.co/storage"))
    : remoteImages;

  const recipe = {
    id,
    userId: row.user_id,
    name: row.name?.trim() || "Untitled Recipe",
    description: row.description?.trim() || null,
    instructions: (row.instructions ?? [])
      .map((s) => (typeof s === "string" ? s.trim() : ""))
      .filter(Boolean),
    images,
    servings: yieldMeta.servings,
    yieldText: yieldMeta.yieldText,
    totalTimeMinutes: timeMeta.totalTimeMinutes,
    totalTimeText: timeMeta.totalTimeText,
    sourceUrl: row.source_url?.trim() || null,
    rating,
    lastCookedAt,
    createdAt,
    updatedAt: createdAt,
  };

  const cookLog =
    lastCookedAt || rating !== null
      ? {
          id: deterministicUuid("cook_log", row.id),
          userId: row.user_id,
          recipeId: id,
          cookedAt: lastCookedAt ?? createdAt,
          rating,
          note: null,
          createdAt,
        }
      : null;

  return {
    recipe,
    cookLog,
    hadInvalidRating: row.rating !== null && rating === null,
    unparsedTotalTime:
      Boolean(row.total_time?.trim()) && timeMeta.totalTimeMinutes === null,
    supabaseImageUrls,
  };
}

export type LegacyMealPlanRow = {
  id: number;
  user_id: string | null;
  date: Date | string | null;
  recipe_id: number | null;
  note: string | null;
  created_at: Date | string;
};

function toIsoDate(value: Date | string): string {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }
  const date = new Date(value);
  return date.toISOString().slice(0, 10);
}

export function transformMealPlanRow(
  row: LegacyMealPlanRow,
  recipeIdMap: Map<number, string>,
) {
  if (!row.user_id) return null;
  const mappedRecipeId =
    row.recipe_id !== null ? (recipeIdMap.get(row.recipe_id) ?? null) : null;
  const note = row.note?.trim() || null;

  if (!mappedRecipeId && !note) return null;

  const createdAt = new Date(row.created_at);
  return {
    id: deterministicUuid("meal_plan", row.id),
    userId: row.user_id,
    date: row.date ? toIsoDate(row.date) : toIsoDate(createdAt),
    recipeId: mappedRecipeId,
    note,
    createdAt,
    updatedAt: createdAt,
  };
}

export type LegacyGroceryRow = {
  id: number;
  user_id: string | null;
  name: string | null;
  completed: boolean;
  completed_at: Date | string | null;
  created_at: Date | string;
};

export function transformGroceryRow(row: LegacyGroceryRow, position: number) {
  if (!row.user_id) return null;
  const name = row.name?.trim();
  if (!name) return null;

  const createdAt = new Date(row.created_at);
  return {
    id: deterministicUuid("grocery_item", row.id),
    userId: row.user_id,
    name,
    amount: null,
    unit: null,
    recipeId: null,
    completed: Boolean(row.completed),
    completedAt: row.completed_at ? new Date(row.completed_at) : null,
    position,
    createdAt,
    updatedAt: createdAt,
  };
}

async function tableExists(pool: Pool, tableSchema: string, tableName: string) {
  const res = await pool.query<{ exists: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM information_schema.tables
       WHERE table_schema = $1 AND table_name = $2
     ) AS exists`,
    [tableSchema, tableName],
  );
  return Boolean(res.rows[0]?.exists);
}

async function columnExists(
  pool: Pool,
  tableSchema: string,
  tableName: string,
  columnName: string,
) {
  const res = await pool.query<{ exists: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM information_schema.columns
       WHERE table_schema = $1 AND table_name = $2 AND column_name = $3
     ) AS exists`,
    [tableSchema, tableName, columnName],
  );
  return Boolean(res.rows[0]?.exists);
}

async function runCli() {
  const args = new Set(process.argv.slice(2));
  const dryRun = args.has("--dry-run");
  const stripSupabaseImages = args.has("--strip-supabase-images");

  const supabaseDbUrl = process.env.SUPABASE_DB_URL?.trim();
  const targetDbUrl = process.env.DATABASE_URL?.trim();

  if (!supabaseDbUrl) {
    throw new Error("SUPABASE_DB_URL is required.");
  }
  if (!dryRun && !targetDbUrl) {
    throw new Error("DATABASE_URL is required unless --dry-run is set.");
  }

  const source = new Pool({ connectionString: supabaseDbUrl });
  const target = dryRun ? null : new Pool({ connectionString: targetDbUrl! });

  try {
    const usersRes = await source.query<{
      id: string;
      email: string | null;
      encrypted_password: string | null;
      email_confirmed_at: Date | null;
      raw_user_meta_data: Record<string, unknown> | null;
      created_at: Date;
      updated_at: Date | null;
    }>(
      `SELECT id, email, encrypted_password, email_confirmed_at, raw_user_meta_data, created_at, updated_at
       FROM auth.users
       WHERE deleted_at IS NULL AND email IS NOT NULL
       ORDER BY created_at ASC`,
    );

    const identitiesRes = await source.query<{
      provider: string;
      count: string;
    }>(
      `SELECT provider, count(*)::text AS count
       FROM auth.identities
       GROUP BY provider
       ORDER BY provider`,
    );

    const hasMealPlanNote = await columnExists(
      source,
      "public",
      "meal_plans",
      "note",
    );
    const hasSharesTable = await tableExists(source, "public", "shares");

    const categoriesRes = await source.query<LegacyCategoryRow>(
      `SELECT id, user_id, name, created_at FROM public.categories ORDER BY id ASC`,
    );
    const recipesRes = await source.query<LegacyRecipeRow>(
      `SELECT id, user_id, name, description, instructions, images, recipe_yield, total_time, source_url, rating, last_cooked, created_at
       FROM public.recipes ORDER BY id ASC`,
    );
    const ingredientsRes = await source.query<{
      id: number;
      recipe_id: number | null;
      name: string;
      amount: string | null;
      unit: string | null;
      order: number | null;
      created_at: Date;
    }>(
      `SELECT id, recipe_id, name, amount, unit, "order", created_at
       FROM public.ingredients ORDER BY recipe_id ASC, "order" ASC NULLS LAST, id ASC`,
    );
    const recipeCategoriesRes = await source.query<{
      recipe_id: number;
      category_id: number;
    }>(`SELECT recipe_id, category_id FROM public.recipe_categories`);
    const mealPlansRes = await source.query<LegacyMealPlanRow>(
      hasMealPlanNote
        ? `SELECT id, user_id, date, recipe_id, note, created_at FROM public.meal_plans ORDER BY id ASC`
        : `SELECT id, user_id, date, recipe_id, NULL::text AS note, created_at FROM public.meal_plans ORDER BY id ASC`,
    );
    const groceryRes = await source.query<LegacyGroceryRow>(
      `SELECT id, user_id, name, completed, completed_at, created_at FROM public.grocery_list ORDER BY id ASC`,
    );

    const sharesCount = hasSharesTable
      ? Number(
          (
            await source.query<{ count: string }>(
              `SELECT count(*)::text AS count FROM public.shares`,
            )
          ).rows[0]?.count ?? 0,
        )
      : 0;

    const validUserIds = new Set(usersRes.rows.map((row) => row.id));
    const categoryPlan = planCategoryDeduplication(
      categoriesRes.rows.filter((row) => row.user_id && validUserIds.has(row.user_id)),
    );

    const recipeIdMap = new Map<number, string>();
    const recipeOwnerMap = new Map<string, string>();
    const transformedRecipes: ReturnType<typeof transformRecipeRow>[] = [];
    let orphanRecipes = 0;
    let invalidRatings = 0;
    let unparsedTimes = 0;
    let supabaseImageUrlCount = 0;
    const sampleSupabaseImages: string[] = [];

    for (const row of recipesRes.rows) {
      if (!row.user_id || !validUserIds.has(row.user_id)) {
        orphanRecipes += 1;
        continue;
      }
      const transformed = transformRecipeRow(row, { stripSupabaseImages });
      if (!transformed) {
        orphanRecipes += 1;
        continue;
      }
      transformedRecipes.push(transformed);
      recipeIdMap.set(row.id, transformed.recipe.id);
      recipeOwnerMap.set(transformed.recipe.id, transformed.recipe.userId);
      if (transformed.hadInvalidRating) invalidRatings += 1;
      if (transformed.unparsedTotalTime) unparsedTimes += 1;
      if (transformed.supabaseImageUrls.length) {
        supabaseImageUrlCount += transformed.supabaseImageUrls.length;
        for (const url of transformed.supabaseImageUrls) {
          if (sampleSupabaseImages.length < 5) sampleSupabaseImages.push(url);
        }
      }
    }

    const ingredientPositionByRecipe = new Map<string, number>();
    const plannedIngredients: (typeof schema.recipeIngredients.$inferInsert)[] = [];
    let orphanIngredients = 0;
    for (const row of ingredientsRes.rows) {
      const mappedRecipeId =
        row.recipe_id !== null ? recipeIdMap.get(row.recipe_id) : undefined;
      if (!mappedRecipeId || !row.name?.trim()) {
        orphanIngredients += 1;
        continue;
      }
      const pos = ingredientPositionByRecipe.get(mappedRecipeId) ?? 0;
      ingredientPositionByRecipe.set(mappedRecipeId, pos + 1);
      plannedIngredients.push({
        id: deterministicUuid("ingredient", row.id),
        recipeId: mappedRecipeId,
        position: pos,
        name: row.name.trim(),
        amount: row.amount?.trim() || null,
        unit: row.unit?.trim() || null,
        createdAt: new Date(row.created_at),
      });
    }

    const plannedRecipeCategories: { recipeId: string; categoryId: string }[] = [];
    const seenPairs = new Set<string>();
    let droppedRecipeCategories = 0;
    for (const row of recipeCategoriesRes.rows) {
      const mappedRecipeId = recipeIdMap.get(row.recipe_id);
      const mappedCategoryId = categoryPlan.idMap.get(row.category_id);
      if (
        !mappedRecipeId ||
        !mappedCategoryId ||
        recipeOwnerMap.get(mappedRecipeId) !==
          categoryPlan.ownerMap.get(mappedCategoryId)
      ) {
        droppedRecipeCategories += 1;
        continue;
      }
      const pairKey = `${mappedRecipeId}::${mappedCategoryId}`;
      if (seenPairs.has(pairKey)) continue;
      seenPairs.add(pairKey);
      plannedRecipeCategories.push({
        recipeId: mappedRecipeId,
        categoryId: mappedCategoryId,
      });
    }

    const plannedMealPlans: (typeof schema.mealPlans.$inferInsert)[] = [];
    let droppedMealPlans = 0;
    for (const row of mealPlansRes.rows) {
      if (!row.user_id || !validUserIds.has(row.user_id)) {
        droppedMealPlans += 1;
        continue;
      }
      const transformed = transformMealPlanRow(row, recipeIdMap);
      if (!transformed) {
        droppedMealPlans += 1;
        continue;
      }
      plannedMealPlans.push(transformed);
    }

    const groceryPositionByUser = new Map<string, number>();
    const plannedGroceries: (typeof schema.groceryItems.$inferInsert)[] = [];
    let droppedGroceries = 0;
    for (const row of groceryRes.rows) {
      if (!row.user_id || !validUserIds.has(row.user_id)) {
        droppedGroceries += 1;
        continue;
      }
      const pos = groceryPositionByUser.get(row.user_id) ?? 0;
      const transformed = transformGroceryRow(row, pos);
      if (!transformed) {
        droppedGroceries += 1;
        continue;
      }
      groceryPositionByUser.set(row.user_id, pos + 1);
      plannedGroceries.push(transformed);
    }

    const plannedCookLogs = transformedRecipes
      .map((entry) => entry?.cookLog)
      .filter((log): log is NonNullable<typeof log> => Boolean(log));

    const report = {
      mode: dryRun ? "DRY RUN" : "LIVE MIGRATION",
      sourceCounts: {
        users: usersRes.rows.length,
        identities: identitiesRes.rows,
        categories: categoriesRes.rows.length,
        recipes: recipesRes.rows.length,
        ingredients: ingredientsRes.rows.length,
        recipeCategories: recipeCategoriesRes.rows.length,
        mealPlans: mealPlansRes.rows.length,
        groceryList: groceryRes.rows.length,
        shares: sharesCount,
      },
      plannedTargetCounts: {
        users: usersRes.rows.length,
        accounts: usersRes.rows.filter((u) => Boolean(u.encrypted_password)).length,
        categories: categoryPlan.canonical.length,
        recipes: transformedRecipes.length,
        cookLogs: plannedCookLogs.length,
        recipeIngredients: plannedIngredients.length,
        recipeCategories: plannedRecipeCategories.length,
        mealPlans: plannedMealPlans.length,
        groceryItems: plannedGroceries.length,
      },
      anomalies: {
        nonEmailProviders: identitiesRes.rows.filter(
          (row) => row.provider !== "email",
        ),
        duplicateCategoriesMerged: categoryPlan.duplicateCount,
        orphanCategories: categoryPlan.orphanCount,
        orphanRecipes,
        invalidRatingsClampedToNull: invalidRatings,
        unparsedTotalTimesKeptAsText: unparsedTimes,
        orphanIngredientsDropped: orphanIngredients,
        droppedRecipeCategories,
        droppedMealPlans,
        droppedGroceries,
        supabaseStorageImageUrlsFound: supabaseImageUrlCount,
        sampleSupabaseImages,
        stripSupabaseImages,
      },
    };

    console.log(JSON.stringify(report, null, 2));

    if (dryRun || !target) {
      console.log("\nDry run complete. No data written.");
      return;
    }

    const targetDb = drizzle(target, { schema });
    await targetDb.transaction(async (tx) => {
      for (const u of usersRes.rows) {
        const email = u.email!.trim().toLowerCase();
        const metaName =
          typeof u.raw_user_meta_data?.name === "string"
            ? u.raw_user_meta_data.name.trim()
            : "";
        const name = metaName || email.split("@")[0] || "Chef";
        const createdAt = new Date(u.created_at);
        const updatedAt = u.updated_at ? new Date(u.updated_at) : createdAt;

        await tx
          .insert(schema.user)
          .values({
            id: u.id,
            email,
            name,
            emailVerified: Boolean(u.email_confirmed_at),
            createdAt,
            updatedAt,
          })
          .onConflictDoNothing();

        if (u.encrypted_password) {
          await tx
            .insert(schema.account)
            .values({
              id: deterministicUuid("account", u.id),
              accountId: u.id,
              providerId: "credential",
              userId: u.id,
              password: u.encrypted_password,
              createdAt,
              updatedAt,
            })
            .onConflictDoNothing();
        }
      }

      if (categoryPlan.canonical.length) {
        await tx
          .insert(schema.categories)
          .values(categoryPlan.canonical)
          .onConflictDoNothing();
      }

      if (transformedRecipes.length) {
        await tx
          .insert(schema.recipes)
          .values(transformedRecipes.map((entry) => entry!.recipe))
          .onConflictDoNothing();
      }

      if (plannedCookLogs.length) {
        await tx
          .insert(schema.cookLogs)
          .values(plannedCookLogs)
          .onConflictDoNothing();
      }

      if (plannedIngredients.length) {
        await tx
          .insert(schema.recipeIngredients)
          .values(plannedIngredients)
          .onConflictDoNothing();
      }

      if (plannedRecipeCategories.length) {
        await tx
          .insert(schema.recipeCategories)
          .values(plannedRecipeCategories)
          .onConflictDoNothing();
      }

      if (plannedMealPlans.length) {
        await tx
          .insert(schema.mealPlans)
          .values(plannedMealPlans)
          .onConflictDoNothing();
      }

      if (plannedGroceries.length) {
        await tx
          .insert(schema.groceryItems)
          .values(plannedGroceries)
          .onConflictDoNothing();
      }
    });

    const targetCounts = await targetDb.execute<{ table_name: string; count: string }>(
      sql`
        SELECT 'user' AS table_name, count(*)::text AS count FROM "user"
        UNION ALL SELECT 'account', count(*)::text FROM "account"
        UNION ALL SELECT 'categories', count(*)::text FROM categories
        UNION ALL SELECT 'recipes', count(*)::text FROM recipes
        UNION ALL SELECT 'cook_logs', count(*)::text FROM cook_logs
        UNION ALL SELECT 'recipe_ingredients', count(*)::text FROM recipe_ingredients
        UNION ALL SELECT 'recipe_categories', count(*)::text FROM recipe_categories
        UNION ALL SELECT 'meal_plans', count(*)::text FROM meal_plans
        UNION ALL SELECT 'grocery_items', count(*)::text FROM grocery_items
      `,
    );

    console.log("\nTarget row counts after migration:");
    for (const row of targetCounts.rows) {
      console.log(`  ${row.table_name}: ${row.count}`);
    }
  } finally {
    await source.end();
    if (target) await target.end();
  }
}

if (import.meta.main) {
  await runCli();
}
