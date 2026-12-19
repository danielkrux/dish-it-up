import { z } from "zod";

import { apiFetch } from "~/clients/api";
import { enrichRecipeMetaSmart, parseIngredientsSmart } from "./aiParser";
import type {
  Category,
  CategoryWithCount,
  CookLog,
  CookLogInput,
  Recipe,
  RecipeCreate,
  RecipeLastMade,
  RecipeUpdate,
} from "./recipe.types";
import { parseIngredients } from "./recipe.utils";

export type SortOptionValue =
  | "created_at:desc"
  | "created_at:asc"
  | "rating:desc"
  | "rating:asc"
  | "total_time:asc"
  | "total_time:desc";

const importedRecipe = z.object({
  name: z.string().min(1),
  description: z.string().nullable(),
  ingredients: z.array(z.object({ name: z.string() })).min(1),
  instructions: z.array(z.string()),
  images: z.array(z.string()),
  recipe_yield: z.string().nullable(),
  total_time: z.string().nullable(),
  source_url: z.string(),
});

export async function parseRecipe(
  url: string,
  signal?: AbortSignal,
): Promise<RecipeCreate> {
  const body = await apiFetch<unknown>(
    `/api/recipes/parse?url=${encodeURIComponent(url)}`,
    { signal },
  );
  const result = importedRecipe.safeParse(body);
  if (!result.success) {
    throw new Error("The imported recipe is incomplete.");
  }

  const rawIngredientLines = result.data.ingredients.map((item) => item.name);
  const existingCategories = await getCategories().catch(() => []);

  // Run FoundationModels calls sequentially because Apple Intelligence serializes generation.
  const { ingredients: parsedIngredients } =
    await parseIngredientsSmart(rawIngredientLines);
  const enrichedMeta = await enrichRecipeMetaSmart({
    name: result.data.name,
    description: result.data.description,
    ingredientLines: rawIngredientLines,
    instructions: result.data.instructions,
    rawYield: result.data.recipe_yield,
    rawTime: result.data.total_time,
    existingCategories,
  });

  const remoteImages = result.data.images.filter(
    (img) => img.startsWith("http://") || img.startsWith("https://"),
  );

  return {
    name: result.data.name,
    description: result.data.description,
    instructions: result.data.instructions,
    images: remoteImages,
    sourceUrl: result.data.source_url,
    yieldText: enrichedMeta.recipeYield,
    totalTimeText: enrichedMeta.totalTime,
    categories: enrichedMeta.categories,
    ingredients: parsedIngredients.map(({ name, amount, unit }, position) => ({
      name,
      amount,
      unit,
      position,
    })),
  };
}

export async function createRecipe(recipe?: RecipeCreate): Promise<Recipe> {
  if (!recipe) {
    throw new Error("No recipe to save");
  }

  const ingredients = parseIngredients(recipe.ingredients);

  return apiFetch<Recipe>("/api/recipes", {
    method: "POST",
    body: JSON.stringify({
      ...recipe,
      ingredients,
      categories: recipe.categories ?? [],
    }),
  });
}

export async function updateRecipe(recipeInput: RecipeUpdate): Promise<Recipe> {
  if (!recipeInput.id) {
    throw new Error("No recipe id on recipe");
  }

  const { id, ingredients, ...rest } = recipeInput;

  return apiFetch<Recipe>(`/api/recipes/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify({
      ...rest,
      ...(ingredients !== undefined
        ? {
            ingredients: ingredients.map((item, position) => ({
              id: item.id,
              name: item.name ?? "",
              amount: item.amount ?? null,
              unit: item.unit ?? null,
              position,
            })),
          }
        : {}),
    }),
  });
}

export async function logRecipe(
  recipeId: string,
  input: CookLogInput,
): Promise<{ log: CookLog; recipe: Recipe }> {
  return apiFetch<{ log: CookLog; recipe: Recipe }>(
    `/api/recipes/${encodeURIComponent(recipeId)}/logs`,
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
}

export async function getRecipes(
  searchQuery?: string,
  orderBy: SortOptionValue = "created_at:desc",
): Promise<Recipe[]> {
  const params = new URLSearchParams();
  if (searchQuery?.trim()) params.set("q", searchQuery.trim());
  params.set("sort", orderBy);
  return apiFetch<Recipe[]>(`/api/recipes?${params.toString()}`);
}

export async function getRecipesCount(): Promise<number> {
  const result = await apiFetch<{ count: number }>("/api/recipes/count");
  return result.count;
}

export async function getRecipe(id?: string): Promise<Recipe> {
  if (!id) throw new Error("No recipe id provided");
  return apiFetch<Recipe>(`/api/recipes/${encodeURIComponent(id)}`);
}

export async function getRecipeByIds(ids?: string[]): Promise<Recipe[]> {
  if (!ids?.length) return [];
  const params = new URLSearchParams({ ids: ids.join(",") });
  return apiFetch<Recipe[]>(`/api/recipes?${params.toString()}`);
}

export async function getLastMadeRecipes(): Promise<RecipeLastMade[]> {
  return apiFetch<RecipeLastMade[]>("/api/recipes/last-made");
}

export async function deleteRecipe(id?: string): Promise<void> {
  if (!id) throw new Error("No recipe id provided");
  await apiFetch<void>(`/api/recipes/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function getCategories(): Promise<CategoryWithCount[]> {
  return apiFetch<CategoryWithCount[]>("/api/categories");
}

export async function createCategory(name?: string): Promise<CategoryWithCount> {
  if (!name?.trim()) throw new Error("No category name provided");
  return apiFetch<CategoryWithCount>("/api/categories", {
    method: "POST",
    body: JSON.stringify({ name: name.trim() }),
  });
}

export async function deleteCategory(id: string): Promise<void> {
  await apiFetch<void>(`/api/categories/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function editCategory(
  id: string,
  name?: string | null,
): Promise<Category> {
  if (!name?.trim()) throw new Error("No category name provided");
  return apiFetch<Category>(`/api/categories/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ name: name.trim() }),
  });
}
