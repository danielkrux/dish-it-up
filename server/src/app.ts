import { Hono } from "hono";
import { cors } from "hono/cors";
import { deleteAccount } from "./account";
import { proxyRecipeParser, type RecipeParserProxy } from "./recipeParser";

export function createApp(
  removeAccount = deleteAccount,
  parseRecipe: RecipeParserProxy = proxyRecipeParser,
) {
  const app = new Hono();

  app.use("*", cors({ allowMethods: ["GET", "DELETE", "OPTIONS"] }));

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

  app.get("/health", (c) => c.json({ ok: true }));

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

  app.delete("/account", async (c) => {
    const token = /^Bearer (\S+)$/i.exec(c.req.header("Authorization") ?? "")?.[1];
    try {
      if (!token || !(await removeAccount(token))) {
        return c.json(
          { error: { code: "UNAUTHORIZED", message: "Please sign in again." } },
          401,
        );
      }
      return c.body(null, 204);
    } catch {
      return c.json(
        { error: { code: "DELETE_FAILED", message: "Could not delete account." } },
        502,
      );
    }
  });

  return app;
}
