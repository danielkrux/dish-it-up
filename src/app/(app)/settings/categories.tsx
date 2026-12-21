import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, FlatList, View } from "react-native";

import Button from "~/components/Button";
import Icon from "~/components/Icon";
import IconButton from "~/components/IconButton";
import Text from "~/components/Text";
import { CATEGORIES_QUERY_KEY } from "~/features/app/app.constants";
import { CategoryFormSheet } from "~/features/recipe/components/CategoryFormSheet";
import useDeleteCategory from "~/features/recipe/hooks/useDeleteCategory";
import { getCategories } from "~/features/recipe/recipe.service";
import type { CategoryWithCount } from "~/features/recipe/recipe.types";
import useSafeAreaInsets from "~/hooks/useSafeAreaInsets";
import { useAppTheme } from "~/hooks/useThemeConfig";

export default function CategoriesSettings() {
  const appTheme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { data: categories = [], isLoading } = useQuery(
    [CATEGORIES_QUERY_KEY],
    getCategories,
  );
  const deleteCategoryMutation = useDeleteCategory();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<CategoryWithCount | null>(null);

  function handleAdd() {
    setEditingCategory(null);
    setSheetOpen(true);
  }

  function handleEdit(category: CategoryWithCount) {
    setEditingCategory(category);
    setSheetOpen(true);
  }

  function handleDelete(category: CategoryWithCount) {
    const count = category.numberOfRecipes;
    const message =
      count === 0
        ? `Remove "${category.name}" from your cookbook? No recipes use this category.`
        : `Remove "${category.name}" from ${count} recipe${count === 1 ? "" : "s"}? Your recipes will stay in your cookbook.`;

    Alert.alert("Delete category?", message, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete category",
        style: "destructive",
        onPress: () => deleteCategoryMutation.mutate(category.id),
      },
    ]);
  }

  return (
    <View className="flex-1 bg-background">
      <FlatList
        data={categories}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: 24,
          flexGrow: categories.length === 0 ? 1 : undefined,
        }}
        ListHeaderComponent={
          <Text variant="body" tone="secondary" className="mb-4">
            Organize your cookbook. A recipe can belong to more than one
            category.
          </Text>
        }
        renderItem={({ item: category }) => {
          const count = category.numberOfRecipes;
          return (
            <View className="flex-row items-center gap-3 py-3.5 border-b border-border">
              <Icon name="Tag" size={20} color={appTheme.colors.accent} />
              <View className="flex-1 gap-0.5">
                <Text variant="body" weight="bold">
                  {category.name}
                </Text>
                <Text variant="caption" tone="secondary">
                  {count} recipe{count === 1 ? "" : "s"}
                </Text>
              </View>
              <IconButton
                icon="Pencil"
                size="sm"
                accessibilityLabel={`Rename ${category.name}`}
                onPress={() => handleEdit(category)}
              />
              <IconButton
                icon="Trash2"
                size="sm"
                iconColor={appTheme.colors.danger}
                accessibilityLabel={`Delete ${category.name}`}
                onPress={() => handleDelete(category)}
              />
            </View>
          );
        }}
        ListEmptyComponent={
          !isLoading ? (
            <View className="flex-1 items-center justify-center px-6 py-12 gap-2.5">
              <Icon name="Tags" size={40} color={appTheme.colors.accent} />
              <Text variant="subheading" className="text-center mt-1">
                No categories yet
              </Text>
              <Text variant="body" tone="secondary" className="text-center">
                Add a category to group recipes by meal, occasion, or cuisine.
              </Text>
            </View>
          ) : undefined
        }
      />

      <View
        className="border-t border-border bg-background px-5 pt-3"
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
      >
        <Button
          label="Add category"
          icon="Plus"
          variant="primary"
          fullWidth
          onPress={handleAdd}
        />
      </View>

      <CategoryFormSheet
        open={sheetOpen}
        onDismiss={() => setSheetOpen(false)}
        initialCategory={editingCategory}
        existingNames={categories.map((c) => c.name)}
      />
    </View>
  );
}
