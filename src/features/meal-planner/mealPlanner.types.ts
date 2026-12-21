export type MealPlanRecipeSummary = {
  id: string;
  name: string;
  images: string[];
  servings: number | null;
  yieldText: string | null;
  totalTimeMinutes: number | null;
  totalTimeText: string | null;
  lastCookedAt: string | null;
  rating: number | null;
};

export type MealPlan = {
  id: string;
  date: string;
  recipeId: string | null;
  note: string | null;
  createdAt: string;
  updatedAt: string;
  recipe: MealPlanRecipeSummary | null;
};

export type MealPlanCreate = {
  date: string;
  recipeId?: string | null;
  note?: string | null;
};

export type MealPlanUpdate = {
  id: string;
  date?: string;
  recipeId?: string | null;
  note?: string | null;
};
