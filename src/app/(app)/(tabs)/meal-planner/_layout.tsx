import { Stack } from "expo-router";
import { Platform } from "react-native";

import { useAppTheme } from "~/hooks/useThemeConfig";
import { getHeaderOptions } from "~/theme";

function MealPlannerLayout() {
  const appTheme = useAppTheme();

  return (
    <Stack screenOptions={getHeaderOptions(appTheme)}>
      <Stack.Screen
        name="index"
        options={getHeaderOptions(appTheme, {
          variant: "tab",
          title: "Meal plan",
        })}
      />
      <Stack.Screen
        name="select-recipe"
        options={{
          presentation: "modal",
          headerShown: false,
          title: "",
          contentStyle: { backgroundColor: appTheme.colors.background },
          animation: Platform.select({
            android: "fade_from_bottom",
            ios: "default",
          }),
        }}
      />
    </Stack>
  );
}

export default MealPlannerLayout;
