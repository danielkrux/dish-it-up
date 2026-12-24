import { Stack } from "expo-router";
import { Platform } from "react-native";

import { useAppTheme } from "~/hooks/useThemeConfig";
import theme from "~/theme";

function MealPlannerLayout() {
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
          headerTitle: "Meal plan",
          title: "Meal plan",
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
        }}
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
