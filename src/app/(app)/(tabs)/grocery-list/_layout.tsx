import { Stack } from "expo-router";
import { Platform } from "react-native";

import GroceryListMenu from "~/features/grocery-list/components/GroceryListMenu";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { getHeaderOptions } from "~/theme";

function GroceryListLayout() {
  const appTheme = useAppTheme();

  return (
    <Stack screenOptions={getHeaderOptions(appTheme)}>
      <Stack.Screen
        name="index"
        options={getHeaderOptions(appTheme, {
          variant: "tab",
          title: "Groceries",
          headerRight:
            Platform.OS === "web" ? () => <GroceryListMenu /> : undefined,
        })}
      />
    </Stack>
  );
}

export default GroceryListLayout;
