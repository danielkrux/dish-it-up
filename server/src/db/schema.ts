import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { user } from "./auth-schema";

export * from "./auth-schema";

export const recipes = pgTable(
  "recipes",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    instructions: text("instructions")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    images: text("images")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    servings: integer("servings"),
    yieldText: text("yield_text"),
    totalTimeMinutes: integer("total_time_minutes"),
    totalTimeText: text("total_time_text"),
    sourceUrl: text("source_url"),
    rating: integer("rating"),
    lastCookedAt: timestamp("last_cooked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("recipes_user_created_idx").on(t.userId, t.createdAt),
    index("recipes_user_last_cooked_idx").on(t.userId, t.lastCookedAt),
    check(
      "recipes_rating_check",
      sql`${t.rating} IS NULL OR (${t.rating} BETWEEN 1 AND 5)`,
    ),
    check(
      "recipes_servings_check",
      sql`${t.servings} IS NULL OR ${t.servings} > 0`,
    ),
    check(
      "recipes_total_time_check",
      sql`${t.totalTimeMinutes} IS NULL OR ${t.totalTimeMinutes} > 0`,
    ),
  ],
);

export const recipeIngredients = pgTable(
  "recipe_ingredients",
  {
    id: text("id").primaryKey(),
    recipeId: text("recipe_id")
      .notNull()
      .references(() => recipes.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    name: text("name").notNull(),
    amount: text("amount"),
    unit: text("unit"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("recipe_ingredients_recipe_pos_idx").on(t.recipeId, t.position),
  ],
);

export const categories = pgTable(
  "categories",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("categories_user_name_lower_uidx").on(
      t.userId,
      sql`lower(btrim(${t.name}))`,
    ),
  ],
);

export const recipeCategories = pgTable(
  "recipe_categories",
  {
    recipeId: text("recipe_id")
      .notNull()
      .references(() => recipes.id, { onDelete: "cascade" }),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.recipeId, t.categoryId] }),
    index("recipe_categories_category_idx").on(t.categoryId),
  ],
);

export const cookLogs = pgTable(
  "cook_logs",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    recipeId: text("recipe_id")
      .notNull()
      .references(() => recipes.id, { onDelete: "cascade" }),
    cookedAt: timestamp("cooked_at", { withTimezone: true }).notNull(),
    rating: integer("rating"),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("cook_logs_user_recipe_cooked_idx").on(
      t.userId,
      t.recipeId,
      t.cookedAt,
    ),
    check(
      "cook_logs_rating_check",
      sql`${t.rating} IS NULL OR (${t.rating} BETWEEN 1 AND 5)`,
    ),
  ],
);

export const mealPlans = pgTable(
  "meal_plans",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    recipeId: text("recipe_id").references(() => recipes.id, {
      onDelete: "cascade",
    }),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("meal_plans_user_date_idx").on(t.userId, t.date),
    check(
      "meal_plans_content_check",
      sql`${t.recipeId} IS NOT NULL OR (${t.note} IS NOT NULL AND btrim(${t.note}) <> '')`,
    ),
  ],
);

export const groceryItems = pgTable(
  "grocery_items",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    amount: text("amount"),
    unit: text("unit"),
    recipeId: text("recipe_id").references(() => recipes.id, {
      onDelete: "set null",
    }),
    completed: boolean("completed").default(false).notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    position: integer("position").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("grocery_items_user_completed_idx").on(
      t.userId,
      t.completed,
      t.completedAt,
      t.position,
    ),
  ],
);
