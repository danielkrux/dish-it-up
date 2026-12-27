import { Stack } from "expo-router";
import { Platform } from "react-native";

import GroceryListMenu from "~/features/grocery-list/components/GroceryListMenu";
import { useAppTheme } from "~/hooks/useThemeConfig";
import theme from "~/theme";

function GroceryListLayout() {
  const appTheme = useAppTheme();

  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerTintColor: appTheme.colors.foreground,
        contentStyle: { backgroundColor: appTheme.colors.background },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          headerShadowVisible: false,
          headerTransparent: Platform.OS === "ios",
          headerTitle: "Groceries",
          title: "Groceries",
          headerTitleStyle: {
            fontFamily: "Fraunces-Bold",
            fontSize: theme.fontSize.xxl,
            color: appTheme.colors.foreground,
          },
          headerStyle:
            Platform.OS === "ios"
              ? undefined
              : { backgroundColor: appTheme.colors.background },
          contentStyle: { backgroundColor: appTheme.colors.background },
          headerRight:
            Platform.OS === "web" ? () => <GroceryListMenu /> : undefined,
        }}
      />
    </Stack>
  );
}

export default GroceryListLayout;
