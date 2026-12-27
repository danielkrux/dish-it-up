import { Stack, useRouter } from "expo-router";
import { Platform } from "react-native";

import IconButton from "~/components/IconButton";
import { useAppTheme } from "~/hooks/useThemeConfig";
import { getHeaderOptions } from "~/theme";

function AccountLayout() {
  const router = useRouter();
  const appTheme = useAppTheme();

  return (
    <Stack screenOptions={getHeaderOptions(appTheme)}>
      <Stack.Screen
        name="index"
        options={getHeaderOptions(appTheme, {
          variant: "tab",
          title: "Account",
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
        })}
      />
    </Stack>
  );
}

export default AccountLayout;
