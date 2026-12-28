import { ExpoConfig } from "expo/config";

const DOMAIN = "dishitup";

const URL = `${DOMAIN}.app`;

export default (): ExpoConfig => ({
  name: "Dish It Up",
  slug: "dish-it-up",
  version: "2.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "automatic",
  scheme: "dishitup",
  android: {
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-icon.png",
      monochromeImage: "./assets/adaptive-icon-monochrome.png",
      backgroundColor: "#38704B",
    },
    package: "com.danielkrux.dishitup",
    softwareKeyboardLayoutMode: "resize",
    intentFilters: [
      {
        action: "VIEW",
        autoVerify: true,
        data: [
          {
            scheme: "https",
            host: `*.${DOMAIN}`,
            pathPrefix: "/records",
          },
        ],
        category: ["BROWSABLE", "DEFAULT"],
      },
    ],
  },
  web: {
    bundler: "metro",
    output: "single",
    favicon: "./assets/favicon.png",
  },
  ios: {
    appleTeamId: "J4U764FR4Z",
    buildNumber: "12",
    supportsTablet: true,
    bundleIdentifier: "com.danielkrux.dishitup",
    icon: {
      light: "./assets/icon.png",
      dark: "./assets/icon-dark.png",
      tinted: "./assets/icon-tinted.png",
    },
    associatedDomains: [
      `applinks:${URL}`,
      `activitycontinuation:${URL}`,
      `webcredentials:${URL}`,
    ],
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      NSAlarmKitUsageDescription:
        "Dish It Up uses alarms so cooking timers ring reliably, even in Silent Mode or Focus.",
    },
  },
  plugins: [
    [
      "expo-font",
      {
        fonts: [
          "./assets/fonts/Fraunces-Bold.ttf",
          "./assets/fonts/DMSans-Regular.ttf",
          "./assets/fonts/DMSans-Bold.ttf",
        ],
      },
    ],
    "expo-asset",
    "expo-secure-store",
    "expo-image",
    "expo-build-properties",
    "@react-native-community/datetimepicker",
    [
      "expo-splash-screen",
      {
        image: "./assets/splash.png",
        resizeMode: "contain",
        backgroundColor: "#F6EBD5",
        imageWidth: 220,
        dark: {
          image: "./assets/splash-dark.png",
          backgroundColor: "#211F1D",
        },
      },
    ],
    "expo-status-bar",
    [
      "expo-router",
      {
        headOrigin: `https://${URL}`,
      },
    ],
    [
      "expo-sharing",
      {
        ios: {
          enabled: true,
          activationRule: {
            supportsWebUrlWithMaxCount: 1,
            supportsWebPageWithMaxCount: 1,
            supportsText: true,
          },
        },
      },
    ],
  ],
  extra: {
    router: {
      origin: false,
    },
    eas: {
      projectId: "b56a0bb4-b7e6-4823-b7cc-048af43d7698",
    },
  },
  buildCacheProvider: "eas",
  experiments: {
    typedRoutes: true,
    tsconfigPaths: true,
    reactCompiler: true,
  },
  runtimeVersion: {
    policy: "appVersion",
  },
  updates: {
    url: "https://u.expo.dev/b56a0bb4-b7e6-4823-b7cc-048af43d7698",
  },
});
