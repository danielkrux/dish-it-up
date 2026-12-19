import { describe, expect, test } from "bun:test";

import { createApp } from "../src/app";
import { DEFAULT_RECIPE_PARSER_URL, validateEnv } from "../src/env";
import { createRecipeParserProxy } from "../src/recipeParser";

const fakeSession = {
  user: {
    id: "user-1",
    name: "Tester",
    email: "tester@example.com",
    emailVerified: true,
    image: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  session: {
    id: "session-1",
    userId: "user-1",
    token: "token-1",
    expiresAt: new Date(Date.now() + 60_000),
    createdAt: new Date(),
    updatedAt: new Date(),
    ipAddress: null,
    userAgent: null,
  },
};

describe("Dish It Up server", () => {
  test("GET /health returns 200 when DB succeeds and 503 when DB fails", async () => {
    const okApp = createApp({ checkDb: async () => {} });
    const okRes = await okApp.request("/health");
    expect(okRes.status).toBe(200);
    expect(await okRes.json()).toEqual({ ok: true });

    const failApp = createApp({
      checkDb: async () => {
        throw new Error("DB down");
      },
    });
    const failRes = await failApp.request("/health");
    expect(failRes.status).toBe(503);
    expect(await failRes.json()).toEqual({ ok: false });
  });

  test("protected routes reject unauthenticated requests with 401", async () => {
    const app = createApp({
      resolveSession: async () => null,
    });
    const endpoints: [string, string][] = [
      ["GET", "/api/recipes"],
      ["GET", "/api/recipes/count"],
      ["GET", "/api/recipes/last-made"],
      ["GET", "/api/recipes/parse?url=https://example.org"],
      ["GET", "/api/recipes/abc"],
      ["POST", "/api/recipes"],
      ["PUT", "/api/recipes/abc"],
      ["POST", "/api/recipes/abc/logs"],
      ["DELETE", "/api/recipes/abc"],
      ["GET", "/api/categories"],
      ["POST", "/api/categories"],
      ["PATCH", "/api/categories/abc"],
      ["DELETE", "/api/categories/abc"],
      ["GET", "/api/meal-plans"],
      ["POST", "/api/meal-plans"],
      ["PATCH", "/api/meal-plans/abc"],
      ["DELETE", "/api/meal-plans/abc"],
      ["GET", "/api/grocery-items"],
      ["POST", "/api/grocery-items"],
      ["PATCH", "/api/grocery-items/abc"],
      ["DELETE", "/api/grocery-items"],
      ["DELETE", "/api/account"],
    ];

    for (const [method, endpoint] of endpoints) {
      const res = await app.request(endpoint, { method });
      expect(res.status).toBe(401);
    }
  });

  test("validation rejects invalid payloads with 400", async () => {
    const app = createApp({
      resolveSession: async () => fakeSession,
    });

    const badRecipe = await app.request("/api/recipes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "   " }),
    });
    expect(badRecipe.status).toBe(400);

    for (const rating of [-1, 0, 6]) {
      const badLog = await app.request("/api/recipes/abc/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating }),
      });
      expect(badLog.status).toBe(400);
    }

    const emptyMealPlan = await app.request("/api/meal-plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: "2026-12-19", note: "   " }),
    });
    expect(emptyMealPlan.status).toBe(400);

    const badCategory = await app.request("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "  " }),
    });
    expect(badCategory.status).toBe(400);

    const badJson = await app.request("/api/grocery-items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{not-json",
    });
    expect(badJson.status).toBe(400);
  });

  test("GET /recipe-parser and /api/recipes/parse reject missing url and proxy upstream", async () => {
    const calls: Request[] = [];
    const fetcher = Object.assign(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        calls.push(new Request(input, init));
        return Response.json(
          { name: "Soup" },
          { status: 200, headers: { "Server-Timing": "import;dur=42" } },
        );
      },
      { preconnect: fetch.preconnect },
    );
    const app = createApp({
      resolveSession: async () => fakeSession,
      parseRecipe: createRecipeParserProxy(DEFAULT_RECIPE_PARSER_URL, fetcher),
    });

    for (const route of ["/recipe-parser", "/api/recipes/parse"]) {
      const missing = await app.request(route);
      expect(missing.status).toBe(400);
      expect(missing.headers.get("cache-control")).toBe("no-store");
      expect(await missing.json()).toMatchObject({
        error: { code: "INVALID_URL" },
      });

      const source = "https://example.org/recipe?a=1&b=2";
      const ok = await app.request(
        `${route}?url=${encodeURIComponent(source)}`,
      );
      expect(ok.status).toBe(200);
      expect(ok.headers.get("cache-control")).toBe("no-store");
      expect(ok.headers.get("server-timing")).toBe("import;dur=42");
      expect(await ok.json()).toEqual({ name: "Soup" });
    }

    expect(calls).toHaveLength(2);
    expect(calls[0].url).toBe(
      `${DEFAULT_RECIPE_PARSER_URL}/recipe-parser?url=${encodeURIComponent("https://example.org/recipe?a=1&b=2")}`,
    );
  });

  test("recipe parser proxy forwards upstream error status and maps network/timeout failures", async () => {
    const errorFetcher = Object.assign(
      async () =>
        Response.json(
          { error: { code: "RECIPE_NOT_FOUND", message: "No recipe found." } },
          { status: 422 },
        ),
      { preconnect: fetch.preconnect },
    );
    const errorProxy = createRecipeParserProxy(
      DEFAULT_RECIPE_PARSER_URL,
      errorFetcher,
    );
    const errorRes = await errorProxy(
      "https://example.org/recipe",
      new AbortController().signal,
    );
    expect(errorRes.status).toBe(422);

    const failingFetcher = Object.assign(
      async () => {
        throw new Error("ECONNREFUSED");
      },
      { preconnect: fetch.preconnect },
    );
    const failProxy = createRecipeParserProxy(
      DEFAULT_RECIPE_PARSER_URL,
      failingFetcher,
    );
    const failRes = await failProxy(
      "https://example.org/recipe",
      new AbortController().signal,
    );
    expect(failRes.status).toBe(502);

    const abortingFetcher = Object.assign(
      async (_input: RequestInfo | URL, init?: RequestInit) => {
        throw init?.signal?.reason ?? new Error("aborted");
      },
      { preconnect: fetch.preconnect },
    );
    const timeoutProxy = createRecipeParserProxy(
      DEFAULT_RECIPE_PARSER_URL,
      abortingFetcher,
    );
    const timeoutRes = await timeoutProxy(
      "https://example.org/recipe",
      AbortSignal.abort(),
    );
    expect(timeoutRes.status).toBe(504);
  });

  test("validateEnv validates required Better Auth and Postgres env vars", () => {
    const secret = "x".repeat(32);
    expect(
      validateEnv({
        DATABASE_URL: "postgres://postgres:secret@db:5432/dishitup",
        BETTER_AUTH_SECRET: secret,
        BETTER_AUTH_URL: "https://api.dishitup.app",
      }),
    ).toEqual({
      PORT: 3000,
      DATABASE_URL: "postgres://postgres:secret@db:5432/dishitup",
      BETTER_AUTH_SECRET: secret,
      BETTER_AUTH_URL: "https://api.dishitup.app",
      RECIPE_PARSER_URL: DEFAULT_RECIPE_PARSER_URL,
      TRUSTED_ORIGINS: ["dishitup://", "exp://"],
      RESEND_API_KEY: undefined,
      EMAIL_FROM: "Dish It Up <noreply@dishitup.app>",
    });

    expect(() => validateEnv({})).toThrow();
    expect(() =>
      validateEnv({
        DATABASE_URL: "postgres://postgres:secret@db:5432/dishitup",
        BETTER_AUTH_SECRET: "too-short",
        BETTER_AUTH_URL: "https://api.dishitup.app",
      }),
    ).toThrow();
  });
});
