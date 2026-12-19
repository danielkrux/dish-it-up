import { apiFetch } from "~/clients/api";
import type {
  MealPlan,
  MealPlanCreate,
  MealPlanUpdate,
} from "./mealPlanner.types";

export async function fetchMealPlan(params?: {
  from?: string;
  to?: string;
}): Promise<MealPlan[]> {
  const query = new URLSearchParams();
  if (params?.from) query.set("from", params.from);
  if (params?.to) query.set("to", params.to);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<MealPlan[]>(`/api/meal-plans${suffix}`);
}

export async function createMealPlan(
  items: MealPlanCreate[],
): Promise<MealPlan[]> {
  return apiFetch<MealPlan[]>("/api/meal-plans", {
    method: "POST",
    body: JSON.stringify(items),
  });
}

export async function updateMealPlanItem(
  item: MealPlanUpdate,
): Promise<MealPlan> {
  if (!item.id) throw new Error("Item id is required");
  const { id, ...body } = item;
  return apiFetch<MealPlan>(`/api/meal-plans/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function deleteMealPlan(id: string): Promise<void> {
  await apiFetch<void>(`/api/meal-plans/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
