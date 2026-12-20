import { apiFetch } from "~/clients/api";
import type { Ingredient, IngredientCreate } from "../recipe/recipe.types";
import type {
  GroceryListItem,
  GroceryListItemUpdate,
} from "./groceryList.types";

export async function fetchGroceryList(): Promise<GroceryListItem[]> {
  return apiFetch<GroceryListItem[]>("/api/grocery-items");
}

export async function createGroceryList(
  items: (Ingredient | IngredientCreate)[],
): Promise<GroceryListItem[]> {
  const payload = items
    .map((item, position) => ({
      name: (item.name ?? "").trim(),
      amount: item.amount?.trim() || null,
      unit: item.unit?.trim() || null,
      recipeId: "recipeId" in item ? item.recipeId : null,
      position: item.position ?? position,
    }))
    .filter((item) => item.name.length > 0);

  return apiFetch<GroceryListItem[]>("/api/grocery-items", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateGroceryListItem(
  groceryItem: GroceryListItemUpdate,
): Promise<GroceryListItem> {
  const { id, ...body } = groceryItem;
  return apiFetch<GroceryListItem>(
    `/api/grocery-items/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(body),
    },
  );
}

export async function deleteGroceryListItem(ids: string[]): Promise<void> {
  if (!ids.length) return;
  await apiFetch<void>("/api/grocery-items", {
    method: "DELETE",
    body: JSON.stringify({ ids }),
  });
}
