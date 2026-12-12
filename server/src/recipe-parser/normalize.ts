import { decode } from "html-entities";

export type Schema = Record<string, unknown>;
export function isObject(value: unknown): value is Schema {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [value];
}

function text(value: unknown): string {
  if (typeof value === "number") return String(value);
  if (typeof value !== "string") return "";
  return decode(value.replaceAll("&amp;nbsp;", " "))
    .replace(/<\/?[a-z][^>]*>/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function lines(value: unknown, depth = 0): string[] {
  if (depth > 32) return [];
  return list(value).flatMap((item) => {
    if (Array.isArray(item)) return lines(item, depth + 1);
    if (isObject(item)) {
      return lines(
        item.itemListElement ??
          item.text ??
          item.item ??
          item.name ??
          item["@value"],
        depth + 1,
      );
    }
    const line = text(item);
    return line ? [line] : [];
  });
}

function images(value: unknown, base: string) {
  const urls = new Set<string>();
  for (const image of list(value)) {
    const raw = isObject(image)
      ? (image.url ?? image.contentUrl ?? image["@id"])
      : image;
    if (typeof raw !== "string" || !raw.trim()) continue;
    const url = URL.parse(raw.replaceAll("&amp;", "&"), base);
    if (url && ["http:", "https:"].includes(url.protocol)) urls.add(url.href);
  }
  return [...urls];
}

function seconds(value: unknown) {
  if (typeof value !== "string") return 0;
  const parts =
    /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+(?:[.,]\d+)?)H)?(?:(\d+(?:[.,]\d+)?)M)?(?:(\d+(?:[.,]\d+)?)S)?)?$/i.exec(
      value.trim(),
    );
  if (!parts) return 0;
  const total = [604800, 86400, 3600, 60, 1].reduce(
    (sum, unit, i) => sum + unit * Number(parts[i + 1]?.replace(",", ".") ?? 0),
    0,
  );
  return Number.isSafeInteger(Math.round(total)) ? Math.round(total) : 0;
}

function duration(schema: Schema) {
  let remaining =
    seconds(schema.totalTime) ||
    seconds(schema.prepTime) + seconds(schema.cookTime);
  const parts = [];
  for (const [name, size] of Object.entries({
    day: 86400,
    hour: 3600,
    minute: 60,
    second: 1,
  })) {
    const count = Math.floor(remaining / size);
    remaining %= size;
    if (count) parts.push(`${count} ${name}${count === 1 ? "" : "s"}`);
  }
  return parts.join(" ") || null;
}

export function normalize(
  schema: Schema,
  meta: Schema,
  base: string,
  source: string,
) {
  const name = text(schema.name) || text(meta.name);
  const ingredients = lines(schema.recipeIngredient ?? schema.ingredients);
  if (!name || !ingredients.length) return null;
  const photos = images(schema.image, base);
  const servings = lines(schema.recipeYield)[0]?.replace(
    /^(\d+)\s+(servings?|portions?|personen|porties)$/i,
    "$1",
  );
  return {
    name,
    description: text(schema.description) || text(meta.description) || null,
    ingredients: ingredients.map((name) => ({ name })),
    instructions: lines(schema.recipeInstructions),
    images: photos.length ? photos : images(meta.image, base),
    recipe_yield: servings || null,
    total_time: duration(schema),
    source_url: source,
  };
}
