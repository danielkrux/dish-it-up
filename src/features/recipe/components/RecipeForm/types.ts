import type { RecipeUpdate } from "../../recipe.types";

export type RecipeUpdateForm = Omit<
  RecipeUpdate,
  "ingredients" | "instructions"
> & {
  ingredients: { name: string; id?: string; position: number }[];
  instructions: { value: string }[];
};
