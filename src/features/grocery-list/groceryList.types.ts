export type GroceryListItem = {
  id: string;
  name: string;
  amount: string | null;
  unit: string | null;
  recipeId: string | null;
  completed: boolean;
  completedAt: string | null;
  position: number;
  createdAt: string;
};

export type GroceryListItemCreate = {
  name: string;
  amount?: string | null;
  unit?: string | null;
  recipeId?: string | null;
  position?: number;
};

export type GroceryListItemUpdate = {
  id: string;
  name?: string;
  amount?: string | null;
  unit?: string | null;
  completed?: boolean;
  completedAt?: string | null;
  position?: number;
};
