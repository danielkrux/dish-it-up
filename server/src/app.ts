import { Hono } from "hono";
import { cors } from "hono/cors";
import { deleteAccount } from "./account";
import { ImportError } from "./recipe-parser/errors";
import { fetchPage } from "./recipe-parser/page";
import { parseRecipe } from "./recipe-parser/parse";

export function createApp(load = fetchPage, removeAccount = deleteAccount) {
  const app = new Hono();

  app.use("*", cors({ allowMethods: ["GET", "DELETE", "OPTIONS"] }));

  app.onError((error, c) => {
    if (!(error instanceof ImportError))
      console.error("Import failed", error.name);
    const failure =
      error instanceof ImportError ? error : new ImportError("INTERNAL_ERROR");
    return c.json(
      { error: { code: failure.code, message: failure.message } },
      failure.status,
    );
  });

  app.get("/health", (c) => c.json({ ok: true }));

  app.delete("/account", async (c) => {
    const token = /^Bearer (\S+)$/i.exec(c.req.header("Authorization") ?? "")?.[1];
    try {
      if (!token || !(await removeAccount(token))) {
        return c.json({ error: { code: "UNAUTHORIZED", message: "Please sign in again." } }, 401);
      }
      return c.body(null, 204);
    } catch {
      return c.json({ error: { code: "DELETE_FAILED", message: "Could not delete account." } }, 502);
    }
  });

  app.get("/recipe-parser", async (c) => {
    const start = performance.now();
    c.header("Cache-Control", "no-store");
    const source = c.req.query("url");

    if (!source) throw new ImportError("INVALID_URL");

    const signal = AbortSignal.any([
      c.req.raw.signal,
      AbortSignal.timeout(10000),
    ]);

    const { body, base } = await load(source, signal);
    const recipe = parseRecipe(body, source, base);
    c.header(
      "Server-Timing",
      `import;dur=${Math.round(performance.now() - start)}`,
    );

    return c.json(recipe);
  });

  return app;
}
