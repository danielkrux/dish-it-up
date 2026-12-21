import { sql } from "drizzle-orm";
import { Hono } from "hono";
import { cors } from "hono/cors";

import { auth } from "./auth";
import { db } from "./db";
import { createRequireAuth, type SessionResolver } from "./middleware";
import { proxyRecipeParser, type RecipeParserProxy } from "./recipeParser";
import { accountRoutes } from "./routes/account";
import { categoryRoutes } from "./routes/categories";
import { groceryItemRoutes } from "./routes/groceryItems";
import { mealPlanRoutes } from "./routes/mealPlans";
import { createRecipeRoutes } from "./routes/recipes";

export type AppDeps = {
  checkDb?: () => Promise<void>;
  authHandler?: (request: Request) => Promise<Response>;
  resolveSession?: SessionResolver;
  parseRecipe?: RecipeParserProxy;
};

export function createApp(deps?: AppDeps) {
  const app = new Hono();
  const checkDb =
    deps?.checkDb ??
    (async () => {
      await db.execute(sql`SELECT 1`);
    });
  const authHandler =
    deps?.authHandler ?? ((request: Request) => auth.handler(request));
  const requireAuth = createRequireAuth(deps?.resolveSession);
  const parseRecipe = deps?.parseRecipe ?? proxyRecipeParser;

  app.use(
    "*",
    cors({
      origin: "*",
      allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowHeaders: ["Content-Type", "Authorization", "Cookie"],
    }),
  );

  app.onError((error, c) => {
    console.error("Request failed", error);
    return c.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: "Something went wrong. Please try again.",
        },
      },
      500,
    );
  });

  app.get("/health", async (c) => {
    try {
      await checkDb();
      return c.json({ ok: true });
    } catch {
      return c.json({ ok: false }, 503);
    }
  });

  // Temporary unauthenticated proxy kept during transition for v1.4.0 clients.
  app.get("/recipe-parser", async (c) => {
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

  app.all("/api/auth/*", (c) => authHandler(c.req.raw));

  app.use("/api/recipes/*", requireAuth);
  app.use("/api/recipes", requireAuth);
  app.use("/api/categories/*", requireAuth);
  app.use("/api/categories", requireAuth);
  app.use("/api/meal-plans/*", requireAuth);
  app.use("/api/meal-plans", requireAuth);
  app.use("/api/grocery-items/*", requireAuth);
  app.use("/api/grocery-items", requireAuth);
  app.use("/api/account", requireAuth);

  app.route("/api/recipes", createRecipeRoutes(parseRecipe));
  app.route("/api/categories", categoryRoutes);
  app.route("/api/meal-plans", mealPlanRoutes);
  app.route("/api/grocery-items", groceryItemRoutes);
  app.route("/api/account", accountRoutes);

  return app;
}
