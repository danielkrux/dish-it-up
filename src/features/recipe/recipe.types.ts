export type Ingredient = {
  id: string;
  recipeId: string;
  position: number;
  name: string;
  amount: string | null;
  unit: string | null;
};

export type IngredientCreate = {
  id?: string;
  name: string;
  amount?: string | null;
  unit?: string | null;
  position?: number;
};

export type IngredientUpdate = IngredientCreate;

export type Category = {
  id: string;
  name: string;
};

export type CategoryWithCount = Category & {
  numberOfRecipes: number;
};

export type CategoryRef = {
  id?: string;
  name?: string;
};

export type CookLog = {
  id: string;
  recipeId: string;
  cookedAt: string;
  rating: number | null;
  note: string | null;
  createdAt: string;
};

export type CookLogInput = {
  cookedAt?: string;
  rating?: number | null;
  note?: string | null;
};

export type Recipe = {
  id: string;
  name: string;
  description: string | null;
  instructions: string[];
  images: string[];
  servings: number | null;
  yieldText: string | null;
  totalTimeMinutes: number | null;
  totalTimeText: string | null;
  sourceUrl: string | null;
  rating: number | null;
  lastCookedAt: string | null;
  createdAt: string;
  updatedAt: string;
  categories: Category[];
  ingredients: Ingredient[];
  cookLogs?: CookLog[];
};

export type RecipeLastMade = {
  id: string;
  name: string;
  images: string[];
  lastCookedAt: string | null;
};

export type RecipeCreate = {
  name: string;
  description?: string | null;
  instructions?: string[];
  images?: string[];
  servings?: number | null;
  yieldText?: string | null;
  totalTimeMinutes?: number | null;
  totalTimeText?: string | null;
  sourceUrl?: string | null;
  rating?: number | null;
  lastCookedAt?: string | null;
  categories?: CategoryRef[];
  ingredients?: IngredientCreate[];
};

export type RecipeUpdate = Partial<RecipeCreate> & {
  id?: string;
};
