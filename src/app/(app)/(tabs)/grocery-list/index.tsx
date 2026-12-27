import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, TextInput, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import Button from "~/components/Button";
import Icon from "~/components/Icon";
import { Pressable } from "~/components/Pressable";
import Text from "~/components/Text";
import type { GroceryListItem } from "~/features/grocery-list/groceryList.types";
import { formatGroceryLabel } from "~/features/grocery-list/groceryList.utils";
import useCreateGroceryListItem from "~/features/grocery-list/hooks/useCreateGroceryListItem";
import useFetchGroceryList from "~/features/grocery-list/hooks/useFetchGroceryList";
import useGroceryListMenu from "~/features/grocery-list/hooks/useGroceryListMenu";
import useUpdateGroceryListItem from "~/features/grocery-list/hooks/useUpdateGroceryListItem";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { fontFamilies } from "~/theme/typography";
import { cn } from "~/utils/tailwind";

function GroceryList() {
  const router = useRouter();
  const appTheme = useAppTheme();
  const [newItem, setNewItem] = useState("");
  const [inputFocused, setInputFocused] = useState(false);

  const groceries = useFetchGroceryList();
  const completeMutation = useUpdateGroceryListItem();
  const addMutation = useCreateGroceryListItem();
  const { handleDelete } = useGroceryListMenu();

  const items = groceries.data ?? [];
  const completedCount = items.filter((item) => item.completed).length;
  const progressRatio =
    items.length > 0 ? Math.min(1, completedCount / items.length) : 0;

  function handleGroceryItemPress(grocery: GroceryListItem) {
    completeMutation.mutate({
      id: grocery.id,
      completed: !grocery.completed,
      completedAt: grocery.completed ? null : new Date().toISOString(),
    });
  }

  function handleAddGroceryItem() {
    const trimmed = newItem.trim();
    if (!trimmed) return;
    setNewItem("");
    addMutation.mutate([
      {
        name: trimmed,
        amount: null,
        unit: null,
        position: items.length,
      },
    ]);
  }

  function confirmClearAll() {
    if (!items.length) return;
    Alert.alert(
      "Clear grocery list?",
      `Remove all ${items.length} item${items.length === 1 ? "" : "s"} from your list? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear all",
          style: "destructive",
          onPress: () => handleDelete(false),
        },
      ],
    );
  }

  return (
    <View className="flex-1 bg-background">
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Menu
          icon="ellipsis"
          accessibilityLabel="Grocery options"
        >
          <Stack.Toolbar.MenuAction
            icon="checkmark.circle"
            disabled={completedCount === 0}
            onPress={() => handleDelete(true)}
          >
            Clear collected
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction
            icon="trash"
            destructive
            disabled={items.length === 0}
            onPress={confirmClearAll}
          >
            Clear all
          </Stack.Toolbar.MenuAction>
        </Stack.Toolbar.Menu>
      </Stack.Toolbar>

      <KeyboardAwareScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        className="flex-1 bg-background"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: 112,
        }}
        showsVerticalScrollIndicator={false}
      >
        {items.length > 0 ? (
          <View className="gap-2 mb-4">
            <Text variant="caption" tone="secondary">
              {completedCount} of {items.length} collected
            </Text>
            <View className="h-[5px] rounded-full bg-surface overflow-hidden">
              <View
                className="h-full rounded-full bg-primary"
                style={{ width: `${Math.round(progressRatio * 100)}%` }}
              />
            </View>
          </View>
        ) : null}

        <View
          style={{
            borderCurve: "continuous",
            borderWidth: 1.5,
            borderColor: inputFocused
              ? appTheme.colors.primary
              : "transparent",
          }}
          className="flex-row items-center rounded-2xl bg-surface min-h-[48px] pl-4 pr-1.5 gap-2 mb-4"
        >
          <TextInput
            accessibilityLabel="Add an item"
            placeholder="Add an item"
            placeholderTextColor={appTheme.colors.muted}
            selectionColor={appTheme.colors.primary}
            cursorColor={appTheme.colors.primary}
            maxLength={90}
            value={newItem}
            onChangeText={setNewItem}
            onFocus={() => setInputFocused(true)}
            onBlur={() => setInputFocused(false)}
            returnKeyType="done"
            onSubmitEditing={handleAddGroceryItem}
            style={{
              flex: 1,
              minHeight: 44,
              paddingVertical: 0,
              fontSize: 16,
              fontFamily: fontFamilies.body,
              color: appTheme.colors.foreground,
            }}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add item"
            disabled={!newItem.trim()}
            onPress={handleAddGroceryItem}
            className="w-10 h-10 rounded-xl items-center justify-center"
          >
            <Icon
              name="Plus"
              size={20}
              color={
                newItem.trim()
                  ? appTheme.colors.primary
                  : appTheme.colors.muted
              }
            />
          </Pressable>
        </View>

        {items.length > 0 ? (
          <View>
            {items.map((grocery) => {
              const label = formatGroceryLabel(grocery);
              return (
                <Pressable
                  key={grocery.id}
                  haptic="selection"
                  accessibilityRole="checkbox"
                  accessibilityLabel={label}
                  accessibilityState={{ checked: grocery.completed }}
                  onPress={() => handleGroceryItemPress(grocery)}
                  className="flex-row items-center gap-3 min-h-[52px] py-3 border-b border-border"
                >
                  <View
                    className={cn(
                      "w-[22px] h-[22px] rounded-full items-center justify-center border-[1.5px]",
                      grocery.completed
                        ? "bg-accent border-accent"
                        : "bg-transparent border-muted",
                    )}
                  >
                    {grocery.completed ? (
                      <Icon
                        name="Check"
                        size={14}
                        strokeWidth={2.5}
                        color={appTheme.colors.background}
                      />
                    ) : null}
                  </View>
                  <Text
                    variant="body"
                    tone={grocery.completed ? "secondary" : "primary"}
                    className={cn("flex-1", grocery.completed && "line-through")}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}

            {completedCount > 0 ? (
              <Button
                label="Clear collected"
                variant="secondary"
                fullWidth
                className="mt-5"
                onPress={() => handleDelete(true)}
              />
            ) : null}
          </View>
        ) : !groceries.isLoading ? (
          <View
            style={{ borderCurve: "continuous" }}
            className="rounded-3xl bg-highlight-surface px-7 py-9 items-center gap-3 mt-2"
          >
            <Text variant="subheading" tone="highlight" className="text-center">
              Your list is empty
            </Text>
            <Text variant="body" tone="secondary" className="text-center">
              Add items above, pull ingredients from a recipe, or build a list
              from your weekly meal plan.
            </Text>
            <Button
              label="Build a list from your planner"
              icon="CalendarDays"
              variant="secondary"
              fullWidth
              className="mt-2"
              onPress={() => router.navigate("/meal-planner")}
            />
          </View>
        ) : null}
      </KeyboardAwareScrollView>
    </View>
  );
}

export default GroceryList;
