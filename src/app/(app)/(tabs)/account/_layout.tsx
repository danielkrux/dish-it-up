import { Stack, useRouter } from "expo-router";
import { Platform } from "react-native";

import IconButton from "~/components/IconButton";
import { useAppTheme } from "~/hooks/useThemeConfig";
import theme from "~/theme";

function AccountLayout() {
  const router = useRouter();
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
          headerTitle: "Account",
          title: "Account",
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
            Platform.OS === "web"
              ? () => (
                  <IconButton
                    icon="Settings"
                    size="sm"
                    accessibilityLabel="Settings"
                    onPress={() => router.push("/settings")}
                  />
                )
              : undefined,
        }}
      />
    </Stack>
  );
}

export default AccountLayout;
