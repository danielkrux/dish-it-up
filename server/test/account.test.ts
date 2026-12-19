import { expect, test } from "bun:test";
import { createClient } from "@supabase/supabase-js";
import { deleteAccount } from "../src/account";
import { createApp } from "../src/app";
import { DEFAULT_RECIPE_PARSER_URL, validateEnv } from "../src/env";
import { createRecipeParserProxy } from "../src/recipeParser";

const caller = "12345678-1234-4234-8234-123456789abc";

function fixture(responses: Response[]) {
  const calls: Request[] = [];
  const client = createClient("https://example.org", "test-key", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: Object.assign(
        async (input: RequestInfo | URL, init?: RequestInit) => {
          calls.push(new Request(input, init));
          return responses.shift() ?? Response.json({}, { status: 400 });
        },
        { preconnect: fetch.preconnect },
      ),
    },
  });
  const app = createApp((token) => deleteAccount(token, client));
  const request = () =>
    app.request("/account", {
      method: "DELETE",
      headers: { Authorization: "Bearer session-token" },
      body: JSON.stringify({ userId: "someone-else" }),
    });
  return { app, calls, request };
}

test("GET /health returns 200", async () => {
  const app = createApp(async () => false);
  const response = await app.request("/health");
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ ok: true });
});

test("GET /recipe-parser rejects missing url", async () => {
  const app = createApp(async () => false);
  const response = await app.request("/recipe-parser");
  expect(response.status).toBe(400);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toMatchObject({
    error: { code: "INVALID_URL" },
  });
});

test("GET /recipe-parser proxies success responses and headers", async () => {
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
  const proxy = createRecipeParserProxy(DEFAULT_RECIPE_PARSER_URL, fetcher);
  const app = createApp(async () => false, proxy);
  const source = "https://example.org/recipe?a=1&b=2";

  const response = await app.request(
    `/recipe-parser?url=${encodeURIComponent(source)}`,
  );
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(response.headers.get("server-timing")).toBe("import;dur=42");
  expect(await response.json()).toEqual({ name: "Soup" });
  expect(calls[0].url).toBe(
    `${DEFAULT_RECIPE_PARSER_URL}/recipe-parser?url=${encodeURIComponent(source)}`,
  );
});

test("GET /recipe-parser forwards upstream error status and body", async () => {
  for (const [status, code] of [
    [422, "RECIPE_NOT_FOUND"],
    [502, "SOURCE_DENIED"],
  ] as const) {
    const fetcher = Object.assign(
      async () =>
        Response.json(
          { error: { code, message: `Failure: ${code}` } },
          { status },
        ),
      { preconnect: fetch.preconnect },
    );
    const proxy = createRecipeParserProxy(DEFAULT_RECIPE_PARSER_URL, fetcher);
    const app = createApp(async () => false, proxy);

    const response = await app.request(
      "/recipe-parser?url=https://example.org/recipe",
    );
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({
      error: { code, message: `Failure: ${code}` },
    });
  }
});

test("GET /recipe-parser maps connection and timeout failures", async () => {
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
  expect(await failRes.json()).toMatchObject({
    error: { code: "FETCH_FAILED" },
  });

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
  expect(await timeoutRes.json()).toMatchObject({
    error: { code: "FETCH_TIMEOUT" },
  });
});

test("validateEnv requires Supabase credentials and defaults PORT and RECIPE_PARSER_URL", () => {
  expect(
    validateEnv({
      SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-key",
    }),
  ).toEqual({
    PORT: 3000,
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_SERVICE_ROLE_KEY: "service-role-key",
    RECIPE_PARSER_URL: DEFAULT_RECIPE_PARSER_URL,
  });
  expect(
    validateEnv({
      SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-key",
      RECIPE_PARSER_URL: "http://localhost:3001",
    }),
  ).toEqual({
    PORT: 3000,
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_SERVICE_ROLE_KEY: "service-role-key",
    RECIPE_PARSER_URL: "http://localhost:3001",
  });
  expect(() => validateEnv({})).toThrow();
  expect(() =>
    validateEnv({
      SUPABASE_URL: "not-a-url",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-key",
    }),
  ).toThrow();
  expect(() =>
    validateEnv({
      SUPABASE_URL: "https://example.supabase.co",
    }),
  ).toThrow();
  expect(() =>
    validateEnv({
      SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-key",
      RECIPE_PARSER_URL: "not-a-url",
    }),
  ).toThrow();
});

test("rejects missing and invalid sessions without admin operations", async () => {
  const { app, calls, request } = fixture([Response.json({}, { status: 401 })]);
  expect((await app.request("/account", { method: "DELETE" })).status).toBe(401);
  expect(calls).toHaveLength(0);
  expect((await request()).status).toBe(401);
  expect(calls).toHaveLength(1);
});

test("removes owned images and deletes only the verified user", async () => {
  const { calls, request } = fixture([
    Response.json({ id: caller }),
    Response.json([{ name: "1/photo.png" }]),
    Response.json([]),
    Response.json([]),
    Response.json({ id: caller }),
    Response.json({}),
  ]);
  expect((await request()).status).toBe(204);
  expect(calls[0].headers.get("authorization")).toBe("Bearer session-token");
  expect(await calls[1].json()).toEqual({ account_id: caller });
  expect(await calls[2].json()).toEqual({ prefixes: ["1/photo.png"] });
  expect(calls[5].method).toBe("DELETE");
  expect(new URL(calls[5].url).pathname).toBe(`/auth/v1/admin/users/${caller}`);
});

test("storage failure stops deletion", async () => {
  const { calls, request } = fixture([
    Response.json({ id: caller }),
    Response.json([{ name: "1/photo.png" }]),
    Response.json({}, { status: 403 }),
  ]);
  expect((await request()).status).toBe(502);
  expect(calls).toHaveLength(3);
});

test("admin failure does not report success", async () => {
  const { request } = fixture([
    Response.json({ id: caller }),
    Response.json([]),
    Response.json({ id: caller }),
    Response.json({}, { status: 400 }),
  ]);
  expect((await request()).status).toBe(502);
});
