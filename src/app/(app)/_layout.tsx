import { Redirect, Stack } from "expo-router";
import { Platform, View } from "react-native";

import useAuth from "~/hooks/useAuth";
import { useAppTheme } from "~/hooks/useThemeConfig";
import theme, { isTablet, isWeb } from "~/theme";

function Layout() {
  const appTheme = useAppTheme();
  const { session, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }

  if (!session) {
    return <Redirect href="/auth/sign-in" />;
  }

  const settingsScreenOptions = {
    headerTransparent: false,
    headerShadowVisible: false,
    headerStyle: { backgroundColor: appTheme.colors.background },
    headerTintColor: appTheme.colors.foreground,
    headerTitleStyle: {
      fontFamily: "Fraunces-Bold",
      fontSize: theme.fontSize.xl,
      color: appTheme.colors.foreground,
    },
    contentStyle: { backgroundColor: appTheme.colors.background },
  };

  return (
    <View
      className="flex-1 px-0 max-h-screen w-screen bg-background"
      style={{ paddingHorizontal: isWeb && isTablet ? 32 : 0 }}
    >
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerTintColor: appTheme.colors.foreground,
          contentStyle: { backgroundColor: appTheme.colors.background },
        }}
      >
        <Stack.Screen
          name="(tabs)"
          options={{
            headerShown: false,
            headerTitle: "",
          }}
        />
        <Stack.Screen
          name="meal-planner/grocery-list"
          options={{
            presentation: "modal",
            headerShown: false,
            contentStyle: { backgroundColor: appTheme.colors.background },
            animation: Platform.select({
              android: "fade_from_bottom",
              ios: "default",
            }),
          }}
        />
        <Stack.Screen
          name="settings/index"
          options={{
            title: "Settings",
            ...settingsScreenOptions,
          }}
        />
        <Stack.Screen
          name="settings/categories"
          options={{
            title: "Categories",
            ...settingsScreenOptions,
          }}
        />
        <Stack.Screen
          name="settings/privacy-policy"
          options={{
            title: "Privacy Policy",
            ...settingsScreenOptions,
          }}
        />
        <Stack.Screen
          name="settings/terms-conditions"
          options={{
            title: "Terms & Conditions",
            ...settingsScreenOptions,
          }}
        />
      </Stack>
    </View>
  );
}

export default Layout;
