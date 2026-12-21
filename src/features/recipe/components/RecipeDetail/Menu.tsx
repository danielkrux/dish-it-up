import { format } from "date-fns";
import { Stack, useRouter } from "expo-router";
import { Alert, Linking } from "react-native";

import { useFavoriteRecipes } from "~/features/home/hooks/useFavoriteRecipes";
import { useCreateMealPlan } from "~/features/meal-planner/hooks/useCreateMealPlan";
import useDeleteRecipe from "~/features/recipe/hooks/useDeleteRecipe";
import useFetchRecipe from "~/features/recipe/hooks/useFetchRecipe";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { formatRelativeWithoutTime, getNextSevenDays } from "~/utils/date";

type RecipeDetailMenuProps = {
  recipeId: string;
  onDeleteSucces?: () => void;
  onAddToMealPlan?: () => void;
  onShowLogRecipe?: () => void;
};

function RecipeDetailMenu({
  recipeId,
  onDeleteSucces,
  onAddToMealPlan,
  onShowLogRecipe,
}: RecipeDetailMenuProps) {
  const router = useRouter();
  const appTheme = useAppTheme();
  const { data } = useFetchRecipe(recipeId);
  const favorites = useFavoriteRecipes();
  const isFav = favorites.isFavorite(recipeId);

  const deleteMutation = useDeleteRecipe(recipeId, {
    onSuccess: onDeleteSucces,
  });
  const createMealPlanMutation = useCreateMealPlan({
    onCompleted: onAddToMealPlan,
  });

  const nextSevenDays = getNextSevenDays();

  function handleNavigateToEdit() {
    router.push({
      pathname: "/recipes/[id]/edit",
      params: {
        id: recipeId,
      },
    });
  }

  function handleDelete() {
    Alert.alert(
      "Delete recipe?",
      `Remove "${data?.name ?? "this recipe"}" from your cookbook and meal plan? This cannot be undone.`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete recipe",
          style: "destructive",
          onPress: () => deleteMutation.mutate(),
        },
      ],
    );
  }

  return (
    <Stack.Toolbar placement="right">
      <Stack.Toolbar.Button
        icon={isFav ? "heart.fill" : "heart"}
        tintColor={isFav ? appTheme.colors.primary : undefined}
        accessibilityLabel={
          isFav ? "Remove from favourites" : "Add to favourites"
        }
        onPress={() => favorites.toggleFavorite(recipeId)}
      />
      <Stack.Toolbar.Menu icon="ellipsis" accessibilityLabel="Recipe options">
        <Stack.Toolbar.Menu inline>
          <Stack.Toolbar.MenuAction
            onPress={handleNavigateToEdit}
            icon="pencil"
          >
            Edit
          </Stack.Toolbar.MenuAction>
          {data?.sourceUrl ? (
            <Stack.Toolbar.MenuAction
              icon="globe"
              onPress={() => Linking.openURL(data.sourceUrl!)}
            >
              Visit website
            </Stack.Toolbar.MenuAction>
          ) : null}
          <Stack.Toolbar.MenuAction
            icon="cart"
            onPress={() => router.push(`/recipes/${recipeId}/select-groceries`)}
          >
            Add to groceries
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction
            icon="checkmark.circle"
            onPress={onShowLogRecipe}
          >
            Log recipe
          </Stack.Toolbar.MenuAction>
        </Stack.Toolbar.Menu>
        <Stack.Toolbar.Menu title="Add to meal plan" icon="calendar">
          {nextSevenDays.map((day) => (
            <Stack.Toolbar.MenuAction
              onPress={() =>
                createMealPlanMutation.mutate([
                  { recipeId, date: format(day, "yyyy-MM-dd") },
                ])
              }
              key={day.toISOString()}
            >
              {formatRelativeWithoutTime(day)}
            </Stack.Toolbar.MenuAction>
          ))}
        </Stack.Toolbar.Menu>
        <Stack.Toolbar.Menu inline>
          <Stack.Toolbar.MenuAction
            icon="trash"
            onPress={handleDelete}
            destructive
          >
            Delete
          </Stack.Toolbar.MenuAction>
        </Stack.Toolbar.Menu>
      </Stack.Toolbar.Menu>
    </Stack.Toolbar>
  );
}

export default RecipeDetailMenu;
