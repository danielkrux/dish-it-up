import "react-native-get-random-values";
import "react-native-url-polyfill/auto";

import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { PortalProvider } from "@gorhom/portal";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { useFonts } from "expo-font";
import { GlassContainer, GlassView } from "expo-glass-effect";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Slot, ThemeProvider } from "expo-router";
import Head from "expo-router/head";
import { StatusBar } from "expo-status-bar";
import { cssInterop } from "nativewind";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import Toast from "react-native-toast-message";

import AuthProvider from "~/AuthContext";
import Logo from "~/assets/logo.svg";
import Modal from "~/components/Modal";
import toastConfig from "~/configs/toastConfig";
import { loadSelectedTheme } from "~/hooks/useSelectedTheme";
import { useAppTheme, useThemeSync } from "~/hooks/useThemeConfig";
import { clientPersister } from "~/utils/storage";
import { queryClient, setQueryClientFocus } from "../clients/reactQuery";
import { useAppState } from "../hooks/useAppState";
import { useOnlineManager } from "../hooks/useOnlineManager";
import "../../styles.css";

loadSelectedTheme();

cssInterop(Image, { className: "style" });
cssInterop(Logo, {
  className: "style",
});
cssInterop(LinearGradient, { className: "style" });
cssInterop(GlassView, { className: "style" });
cssInterop(GlassContainer, { className: "style" });

export default function Root() {
  useThemeSync();
  const appTheme = useAppTheme();
  useOnlineManager();

  useAppState(async (state) => {
    setQueryClientFocus(state);
  });

  const [loaded, fontError] = useFonts({
    "Fraunces-Bold": require("../../assets/fonts/Fraunces-Bold.ttf"),
    "DMSans-Regular": require("../../assets/fonts/DMSans-Regular.ttf"),
    "DMSans-Bold": require("../../assets/fonts/DMSans-Bold.ttf"),
  });

  if (!loaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView
      style={{ flex: 1, backgroundColor: appTheme.colors.background }}
    >
      <ThemeProvider value={appTheme.navigationTheme}>
        <PersistQueryClientProvider
          client={queryClient}
          persistOptions={{ persister: clientPersister }}
        >
          <PortalProvider>
            <KeyboardProvider>
              <BottomSheetModalProvider>
                <AuthProvider>
                  <StatusBar style={appTheme.isDark ? "light" : "dark"} />
                  <Head>
                    <meta property="expo:handoff" content="true" />
                    <meta
                      name="apple-itunes-app"
                      content="app-id=6474765614"
                    />
                    <link rel="manifest" href="/manifest.json" />
                  </Head>
                  <Slot />
                  <Toast config={toastConfig} topOffset={0} />
                  <Modal />
                </AuthProvider>
              </BottomSheetModalProvider>
            </KeyboardProvider>
          </PortalProvider>
        </PersistQueryClientProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
