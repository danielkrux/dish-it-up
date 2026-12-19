import { decode } from "base64-arraybuffer";
import { fetch as fetchRecipe } from "expo/fetch";
import { z } from "zod";
import type { Tables } from "../../../supabase/database.types";
import { supabase } from "~/app/_layout";
import type { TableUpdate } from "~/clients/supabase";
import { isTruthy } from "~/utils/typescript";
import { getSession } from "../auth/auth.service";
import { enrichRecipeMetaSmart, parseIngredientsSmart } from "./aiParser";
import type { RecipeCreate, RecipeUpdate } from "./recipe.types";
import { parseIngredients, splitImagesByLocalAndRemote } from "./recipe.utils";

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

export async function parseRecipe(url: string, signal?: AbortSignal): Promise<RecipeCreate> {
  const server = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (!server) throw new Error("The recipe importer is not configured.");
  const response = await fetchRecipe(
    `${server.replace(/\/+$/, "")}/recipe-parser?url=${encodeURIComponent(url)}`,
    { signal }
  );
  const body: unknown = await response.json();
  if (!response.ok) {
    const failure = z.object({ error: z.object({ message: z.string() }) }).safeParse(body);
    throw new Error(failure.success ? failure.data.error.message : "Could not import the recipe.");
  }
  const result = importedRecipe.safeParse(body);
  if (!result.success) throw new Error("The imported recipe is incomplete.");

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

  return {
    ...result.data,
    recipe_yield: enrichedMeta.recipeYield,
    total_time: enrichedMeta.totalTime,
    categories: enrichedMeta.categories,
    ingredients: parsedIngredients.map(({ name, amount, unit }, order) => ({
      name,
      amount,
      unit,
      order,
    })),
  };
}

async function uploadRecipeImages(
  recipeId: number | undefined,
  images: RecipeCreate["images"] | RecipeUpdate["images"]
) {
  const BUCKET_NAME = "recipe-images";
  if (!images) return [];

  const uploadPromises = [];

  for (let i = 0; i < images.length; i++) {
    const element = images[i];
    const promise = supabase.storage
      .from(BUCKET_NAME)
      .upload(`${recipeId}/${i}`, decode(element), {
        contentType: "image/png",
      });
    uploadPromises.push(promise);
  }

  const promiseResult = await Promise.all(uploadPromises);
  const publicUrls = promiseResult
    .map(({ data }) => {
      if (!data) return null;
      return supabase.storage.from(BUCKET_NAME).getPublicUrl(data.path).data
        .publicUrl;
    })
    .filter(isTruthy);

  return publicUrls;
}

export async function createRecipe(recipe?: RecipeCreate) {
  const { user } = await getSession();

  if (!recipe || recipe === undefined) {
    throw new Error("No recipe to save");
  }

  const { ingredients, categories, ...recipeToSave } = recipe;

  const result = await supabase
    .from("recipes")
    .insert({ ...recipeToSave, user_id: user?.id })
    .select("id")
    .single();

  if (result.error) {
    throw new Error(result.error.message);
  }

  if (result.data) {
    try {
      const { remoteImages, localImages } = splitImagesByLocalAndRemote(
        recipe.images
      );
      const newImages = await uploadRecipeImages(result.data.id, localImages);
      await supabase
        .from("recipes")
        .update({
          images: [...remoteImages, ...newImages],
        })
        .eq("id", result.data.id);
      await updateRecipeCategories(result.data.id, recipe.categories, false);
    } catch (error) {
      console.error(error);
    }
  }

  const ingredientsToSave = parseIngredients(
    ingredients.map((ingredient, i) => ({
      ...ingredient,
      recipe_id: result.data?.id,
      order: i,
    }))
  );

  const ingredientSaveResult = await supabase
    .from("ingredients")
    .insert(ingredientsToSave);

  if (ingredientSaveResult.error) {
    await supabase.from("recipes").delete().eq("id", result.data?.id);
    throw new Error(ingredientSaveResult.error.message);
  }

  return result;
}

export async function updateRecipe(recipeInput: RecipeUpdate) {
  const { categories, ingredients, ...recipe } = recipeInput;

  if (!recipe.id) {
    throw new Error("No recipe id on recipe");
  }

  await updateRecipeCategories(recipe.id, categories);

  if (recipe.images) {
    const { localImages, remoteImages } = splitImagesByLocalAndRemote(
      recipe.images
    );
    const newImages = await uploadRecipeImages(recipeInput.id, localImages);
    recipe.images = [...remoteImages, ...newImages];
  }

  if (ingredients) {
    const { error } = await supabase.from("ingredients").upsert(
      ingredients.map((i, index) => ({
        ...i,
        order: index + 1,
        id: i.id ?? undefined,
        name: i.name ?? "",
        recipe_id: recipe.id,
      })),
      {
        defaultToNull: false,
      }
    );

    if (error) throw new Error(error.message);
  }

  const result = await supabase
    .from("recipes")
    .update(recipe)
    .eq("id", recipe?.id)
    .select("*, categories(*), ingredients(*)")
    .single();

  if (result.error) {
    throw new Error(result.error.message);
  }

  return result;
}

export type SortOptionValue = `${keyof Tables<"recipes">}:${"asc" | "desc"}`;

export async function getRecipes(
  searchQuery?: string,
  orderBy: SortOptionValue = "created_at:desc"
) {
  const { user } = await getSession();
  let result = null;

  const [column, order] = orderBy.split(":");

  const baseQuery = supabase
    .from("recipes")
    .select("*, categories(*), ingredients(*)")
    .eq("user_id", user?.id)
    .order(column, { ascending: order === "asc", nullsFirst: true });

  if (searchQuery) {
    result = await baseQuery.ilike("name", `%${searchQuery}%`);
  } else {
    result = await baseQuery;
  }

  if (result.error) {
    throw new Error(result.error.message);
  }

  return result.data;
}

export async function getRecipesCount() {
  const { user } = await getSession();
  const result = await supabase
    .from("recipes")
    .select("id")
    .eq("user_id", user?.id);

  if (result.error) {
    throw new Error(result.error.message);
  }

  return result.data.length;
}

export async function getRecipe(id?: number) {
  const { user } = await getSession();
  if (!id) throw new Error("No recipe id provided");

  const result = await supabase
    .from("recipes")
    .select("*, categories(*), ingredients(*)")
    .order("order", {
      referencedTable: "ingredients",
      ascending: true,
    })
    .eq("user_id", user?.id)
    .eq("id", id)
    .single();

  if (result.error) {
    throw new Error(result.error.message);
  }

  return result.data;
}

export async function getRecipeByIds(ids?: number[]) {
  const { user } = await getSession();
  if (!ids) throw new Error("No recipe ids provided");

  const result = await supabase
    .from("recipes")
    .select("*, categories(*), ingredients(*)")
    .eq("user_id", user?.id)
    .in("id", ids);

  if (result.error) {
    throw new Error(result.error.message);
  }

  return result.data;
}

export async function getLastMadeRecipes() {
  const { user } = await getSession();
  const result = await supabase
    .from("recipes")
    .select("id, name, images, last_cooked")
    .eq("user_id", user?.id)
    .not("last_cooked", "is", "NULL")
    .order("last_cooked", { ascending: false })
    .limit(5);

  if (result.error) {
    throw new Error(result.error.message);
  }

  return result.data;
}

export async function deleteRecipe(id?: number) {
  if (!id) throw new Error("No recipe id provided");
  const result = await supabase.from("recipes").delete().eq("id", id);

  if (result.error) {
    throw new Error(result.error.message);
  }

  return result;
}

export async function getCategories() {
  const result = await supabase.from("categories").select("id, name");
  const categoriesWithRecipeId = await supabase
    .from("recipe_categories")
    .select("category_id");
  const numberOfRecipesPerCategory: Record<string, number> | undefined =
    categoriesWithRecipeId.data?.reduce((acc, curr) => {
      return {
        // biome-ignore lint/performance/noAccumulatingSpread: <explanation>
        ...acc,
        //@ts-ignore
        [curr.category_id]: acc[curr.category_id]
          ? //@ts-ignore
            acc[curr.category_id] + 1
          : 1,
      };
    }, {});

  const resultWithCount = result.data?.map((category) => ({
    ...category,
    numberOfRecipes: numberOfRecipesPerCategory?.[category.id] ?? 0,
  }));

  if (result.error) {
    throw new Error(result.error.message);
  }

  return (
    resultWithCount?.sort((a, b) => {
      if (a.numberOfRecipes > b.numberOfRecipes) {
        return -1;
      }
      if (a.numberOfRecipes < b.numberOfRecipes) {
        return 1;
      }
      return 0;
    }) ?? []
  );
}

export async function getRecipeCategories(recipeId?: number) {
  if (!recipeId) throw new Error("No recipe id provided");

  const result = await supabase
    .from("recipes")
    .select("categories(id, name)")
    .eq("id", recipeId)
    .single();

  if (result.error) {
    throw new Error(result.error.message);
  }

  return result.data;
}

export async function updateRecipeCategories(
  recipeId?: number,
  categories: TableUpdate<"categories">[] = [],
  shouldDelete = true
) {
  if (!categories || !recipeId) return;

  if (shouldDelete) {
    const currentRecipeCategories = await getRecipeCategories(recipeId);
    const currentRecipeCategoriesIds = currentRecipeCategories?.categories?.map(
      (category) => category.id
    );
    const categoriesToDelete = currentRecipeCategoriesIds?.filter(
      (categoryId) =>
        !categories?.find((category) => category.id === categoryId)
    );
    await supabase
      .from("recipe_categories")
      .delete()
      .eq("recipe_id", recipeId)
      .in("category_id", categoriesToDelete);
  }

  for (const category of categories || []) {
    const exists = category.id;

    if (!recipeId || !category.name) return;

    if (!exists) {
      const { data } = await supabase
        .from("categories")
        .insert({ name: category.name })
        .select()
        .single();
      if (!data) throw new Error("Could not create category");
      await supabase
        .from("recipe_categories")
        .insert({ recipe_id: recipeId, category_id: data.id });
    } else {
      if (!category.id) throw new Error("No category id provided");
      await supabase
        .from("recipe_categories")
        .insert({ recipe_id: recipeId, category_id: category.id });
    }
  }
}

export async function createCategory(name?: string) {
  if (!name) throw new Error("No category name provided");

  const { user } = await getSession();

  const result = await supabase
    .from("categories")
    .insert({ name, user_id: user?.id });

  if (result.error) {
    throw new Error(result.error.message);
  }

  return result;
}

export async function deleteCategory(id: number) {
  const result = await supabase.from("categories").delete().eq("id", id);

  if (result.error) {
    throw new Error(result.error.message);
  }

  return result;
}

export async function editCategory(id: number, name?: string | null) {
  if (!name) throw new Error("No category name provided");

  const result = await supabase
    .from("categories")
    .update({ name })
    .eq("id", id)
    .select("id, name");

  if (result.error) {
    throw new Error(result.error.message);
  }

  return result;
}
