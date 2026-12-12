import { expect, test } from "bun:test";
import { createApp } from "../src/app";
import { fetchPage } from "../src/recipe-parser/page";
import { parseRecipe } from "../src/recipe-parser/parse";

const url = "https://example.org/recipe?id=1&servings=4&q=a%26b#steps";
const schema = { "@type": "Recipe", name: "Soup", recipeIngredient: ["Salt"] };
const script = (data: unknown) =>
  `<script type="application/ld+json">${JSON.stringify(data)}</script>`;

test("imports standalone JSON-LD with empty steps", () => {
  expect(
    parseRecipe(JSON.stringify({ ...schema, recipeInstructions: [] }), url),
  ).toEqual({
    name: "Soup",
    ingredients: [{ name: "Salt" }],
    instructions: [],
    images: [],
    description: null,
    recipe_yield: null,
    total_time: null,
    source_url: url,
  });
});

test("skips broken scripts and incomplete candidates, retaining all sections", () => {
  const recipe = {
    ...schema,
    "@type": ["HowTo", "Recipe"],
    name: "Soep &quot;speciaal&quot;",
    recipeIngredient: [" &frac12;  <b>ui</b>", "zout"],
    recipeInstructions: [
      { itemListElement: [{ text: "Snijd." }, { text: "Bak." }] },
      { itemListElement: [{ itemListElement: ["Kook."] }] },
      "Serveer.",
    ],
    recipeYield: ["4 personen", 4],
    prepTime: "PT15M",
    cookTime: "PT30M",
    image: [{ url: "a.jpg" }, { contentUrl: "/b.jpg" }, "a.jpg"],
  };
  const html =
    `<script type="application/ld+json">{</script>` +
    script([{ "@type": "Recipe" }, { "@graph": [{ mainEntity: recipe }] }]);
  expect(parseRecipe(html, url, "https://example.org/food/")).toMatchObject({
    name: 'Soep "speciaal"',
    ingredients: [{ name: "½ ui" }, { name: "zout" }],
    instructions: ["Snijd.", "Bak.", "Kook.", "Serveer."],
    images: ["https://example.org/food/a.jpg", "https://example.org/b.jpg"],
    recipe_yield: "4",
    total_time: "45 minutes",
    source_url: url,
  });
});

test("falls back to scoped Microdata, Open Graph and description", () => {
  const html = `<meta property="og:title" content="Soup">
    <meta property="og:image" content="/photo.jpg">
    <meta name="description" content="Quick &amp; easy">
    <div itemscope itemtype="https://schema.org/Recipe">
      <span itemprop="recipeIngredient">Water</span>
      <span itemprop="recipeIngredient">Salt</span>
      <div itemprop="recipeInstructions" itemscope itemtype="https://schema.org/HowToStep">
        <span itemprop="text">Boil.</span>
      </div>
      <time itemprop="totalTime" datetime="PT90M"></time>
    </div>`;
  expect(parseRecipe(html, url)).toMatchObject({
    name: "Soup",
    description: "Quick & easy",
    images: ["https://example.org/photo.jpg"],
    ingredients: [{ name: "Water" }, { name: "Salt" }],
    instructions: ["Boil."],
    total_time: "1 hour 30 minutes",
  });
});

test("handles day durations and numeric yield", () => {
  expect(
    parseRecipe(script({ ...schema, totalTime: "P1D", recipeYield: 2 }), url),
  ).toMatchObject({ total_time: "1 day", recipe_yield: "2" });
});

const path = `/recipe-parser?url=${encodeURIComponent(url)}`;
const app = createApp(async (source) => ({
  body: script(schema),
  base: source,
}));

test("anonymous imports preserve query parameters and return timing", async () => {
  const response = await app.request(path);
  expect(response.status).toBe(200);
  expect(response.headers.get("server-timing")).toContain("import;dur=");
  expect(await response.json()).toMatchObject({ source_url: url });
});

test("allows preflight and rejects missing recipe URLs", async () => {
  const preflight = await app.request(path, { method: "OPTIONS" });
  expect(preflight.status).toBe(204);
  expect((await app.request("/recipe-parser")).status).toBe(400);
});

for (const [body, code] of [
  ["<p>Nothing</p>", "RECIPE_NOT_FOUND"],
  [script({ ...schema, recipeIngredient: [] }), "INVALID_RECIPE"],
]) {
  test(code, async () => {
    const api = createApp(async () => ({ body, base: url }));
    const response = await api.request(path);
    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({ error: { code } });
  });
}

const signal = new AbortController().signal;
test("follows relative redirects and returns the final base", async () => {
  const page = await fetchPage(url, signal, async (target) =>
    target.pathname === "/recipe"
      ? new Response(null, { status: 301, headers: { Location: "/final" } })
      : new Response("ok"),
  );
  expect(page).toEqual({ body: "ok", base: "https://example.org/final" });
});

test("reports source denial instead of parsing a 403 response", async () => {
  const api = createApp((source, signal) =>
    fetchPage(source, signal, async () =>
      new Response(script(schema), { status: 403 }),
    ),
  );
  const response = await api.request(path);
  expect(response.status).toBe(502);
  expect(await response.json()).toMatchObject({
    error: { code: "SOURCE_DENIED", message: expect.stringContaining("denied access") },
  });
});

test("rejects upstream errors, non-page content and cancelled downloads", async () => {
  await expect(
    fetchPage(url, signal, async () => new Response("", { status: 404 })),
  ).rejects.toMatchObject({ code: "FETCH_FAILED" });
  await expect(
    fetchPage(
      url,
      signal,
      async () =>
        new Response("", { headers: { "Content-Type": "image/png" } }),
    ),
  ).rejects.toMatchObject({ code: "UNSUPPORTED_FORMAT" });
  await expect(fetchPage(url, AbortSignal.abort())).rejects.toMatchObject({
    code: "FETCH_TIMEOUT",
  });
});

test("limits actual bytes even without Content-Length", async () => {
  const limit = 5 * 1024 * 1024;
  const page = await fetchPage(
    url,
    signal,
    async () => new Response("x".repeat(limit)),
  );
  expect(page.body.length).toBe(limit);
  await expect(
    fetchPage(url, signal, async () => new Response("x".repeat(limit + 1))),
  ).rejects.toMatchObject({ code: "TOO_LARGE" });
});
