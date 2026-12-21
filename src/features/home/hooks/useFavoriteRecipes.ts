import { impactAsync, ImpactFeedbackStyle } from "expo-haptics";
import { useCallback, useMemo } from "react";
import { Platform } from "react-native";
import { useMMKVString } from "react-native-mmkv";

import { FAVORITE_RECIPE_IDS_KEY } from "~/features/home/home.constants";
import { storage } from "~/utils/storage";

function parseFavoriteIds(raw?: string): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((value): value is string => typeof value === "string")
      : [];
  } catch {
    return [];
  }
}

/**
 * Local MMKV-backed recipe favourites until the server schema exposes a favourite column.
 */
export function useFavoriteRecipes() {
  const [raw, setRaw] = useMMKVString(FAVORITE_RECIPE_IDS_KEY, storage);

  const favoriteIds = useMemo(() => new Set(parseFavoriteIds(raw)), [raw]);

  const isFavorite = useCallback(
    (recipeId?: string) => (recipeId ? favoriteIds.has(recipeId) : false),
    [favoriteIds],
  );

  const toggleFavorite = useCallback(
    (recipeId: string) => {
      if (Platform.OS !== "web") {
        impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
      }
      const next = new Set(parseFavoriteIds(raw));
      if (next.has(recipeId)) {
        next.delete(recipeId);
      } else {
        next.add(recipeId);
      }
      setRaw(JSON.stringify(Array.from(next)));
    },
    [raw, setRaw],
  );

  return {
    favoriteIds,
    isFavorite,
    toggleFavorite,
    count: favoriteIds.size,
  };
}

export default useFavoriteRecipes;
