import { expoClient } from "@better-auth/expo/client";
import { createAuthClient } from "better-auth/react";
import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";

export const API_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, "") ?? "";

const rawScheme = Constants.expoConfig?.scheme;
const scheme = Array.isArray(rawScheme)
  ? (rawScheme[0] ?? "dishitup")
  : (rawScheme ?? "dishitup");

export const authClient = createAuthClient({
  baseURL: API_URL || "http://localhost:3000",
  plugins: [
    expoClient({
      scheme,
      storagePrefix: "dishitup",
      storage: SecureStore,
    }),
  ],
});

export const { useSession } = authClient;
