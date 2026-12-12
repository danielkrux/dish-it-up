import { parse, type HTMLElement } from "node-html-parser";
import { ImportError } from "./errors";
import { isObject, list, normalize, type Schema } from "./normalize";

function* candidates(value: unknown, depth = 0): Generator<Schema> {
  if (depth > 32) return;
  for (const node of list(value)) {
    if (!isObject(node)) continue;
    const recipe = list(node["@type"]).some(
      (type) => typeof type === "string" && /(?:^|[/:#])Recipe$/i.test(type),
    );
    if (recipe || node.recipeIngredient) yield node;
    for (const key of [
      "mainEntity",
      "@graph",
      "@list",
      "itemListElement",
      "item",
    ]) {
      if (node[key]) yield* candidates(node[key], depth + 1);
    }
  }
}

function microdata(scope: HTMLElement, depth = 0): Schema {
  const result: Record<string, unknown[]> = Object.create(null);
  if (depth > 16) return {};
  for (const el of scope.querySelectorAll("[itemprop]")) {
    if (el.parentNode.closest("[itemscope]") !== scope) continue;
    const value = el.hasAttribute("itemscope")
      ? microdata(el, depth + 1)
      : (el.getAttribute("content") ??
        el.getAttribute("datetime") ??
        el.getAttribute("src") ??
        el.getAttribute("href") ??
        el.structuredText);
    for (const key of el.getAttribute("itemprop")!.split(/\s+/)) {
      (result[key] ??= []).push(value);
    }
  }
  return Object.fromEntries(
    Object.entries(result).map(([key, values]) => [
      key,
      values.length === 1 ? values[0] : values,
    ]),
  );
}

export function parseRecipe(body: string, source: string, base = source) {
  const root = /^\s*[[{]/.test(body) ? null : parse(body);
  const content = (selector: string) =>
    root?.querySelector(selector)?.getAttribute("content");
  const meta = {
    name:
      content('meta[property="og:title"]') ||
      root?.querySelector("title")?.text,
    description:
      content('meta[property="og:description"]') ||
      content('meta[name="description"]'),
    image: content('meta[property="og:image"]'),
  };
  const scripts = root
    ? root
        .querySelectorAll("script[type]")
        .filter((el) =>
          /^application\/ld\+json\s*(;|$)/i.test(
            el.getAttribute("type")!.trim(),
          ),
        )
        .map((el) => el.innerHTML)
    : [body];
  let invalid = false;
  for (const script of scripts) {
    let data: unknown;
    try {
      data = JSON.parse(script.trim());
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      invalid = true;
      continue;
    }
    for (const schema of candidates(data)) {
      const recipe = normalize(schema, meta, base, source);
      if (recipe) return recipe;
      invalid = true;
    }
  }
  for (const scope of root?.querySelectorAll("[itemscope][itemtype]") ?? []) {
    if (!/schema\.org\/Recipe\/?(\s|$)/i.test(scope.getAttribute("itemtype")!))
      continue;
    const recipe = normalize(microdata(scope), meta, base, source);
    if (recipe) return recipe;
    invalid = true;
  }
  throw new ImportError(invalid ? "INVALID_RECIPE" : "RECIPE_NOT_FOUND");
}
