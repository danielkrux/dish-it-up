import * as Linking from "expo-linking";

export function getForgotPasswordRedirectUrl() {
  return Linking.createURL("/auth/forgot-password/reset");
}
