import { z } from "zod";

import { apiFetch } from "~/clients/api";
import { authClient } from "~/clients/auth";
import { queryClient } from "~/clients/reactQuery";
import { getForgotPasswordRedirectUrl } from "./utils";

const content = {
  passwordShort: "Password is too short",
  passwordLong: "Password is too long",
  passwordMismatch: "Passwords do not match",
};

export const signInSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export async function signInWithEmail({
  email,
  password,
}: {
  email: string;
  password: string;
}) {
  const { error } = await authClient.signIn.email({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) {
    throw new Error(error.message ?? "Could not sign in.");
  }
}

export const signUpSchema = z
  .object({
    email: z.string().email(),
    password: z
      .string()
      .min(8, { message: content.passwordShort })
      .max(128, { message: content.passwordLong }),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: content.passwordMismatch,
    path: ["confirmPassword"],
  });

export async function signUpWithEmail({
  email,
  password,
}: {
  email: string;
  password: string;
}) {
  const normalizedEmail = email.trim().toLowerCase();
  const fallbackName = normalizedEmail.split("@")[0] || "Chef";

  const { error } = await authClient.signUp.email({
    email: normalizedEmail,
    password,
    name: fallbackName,
  });

  if (error) {
    throw new Error(error.message ?? "Could not create account.");
  }
}

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, { message: content.passwordShort })
      .max(128, { message: content.passwordLong }),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: content.passwordMismatch,
    path: ["confirmPassword"],
  });

export async function forgotPassword(email: string) {
  const { error } = await authClient.requestPasswordReset({
    email: email.trim().toLowerCase(),
    redirectTo: getForgotPasswordRedirectUrl(),
  });

  if (error) {
    throw new Error(error.message ?? "Could not send password reset email.");
  }
}

export async function resetPassword({
  password,
  token,
}: {
  password: string;
  confirmPassword: string;
  token: string;
}) {
  const { error } = await authClient.resetPassword({
    newPassword: password,
    token,
  });

  if (error) {
    throw new Error(error.message ?? "Could not reset password.");
  }
}

export async function deleteAccount() {
  await apiFetch<void>("/api/account", { method: "DELETE" });
  await authClient.signOut().catch(() => undefined);
  queryClient.clear();
}

export async function signOut() {
  const { error } = await authClient.signOut();
  queryClient.clear();

  if (error) {
    throw new Error(error.message ?? "Could not sign out.");
  }
}
