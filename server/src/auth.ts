import { expo } from "@better-auth/expo";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

import { db } from "./db";
import * as schema from "./db/schema";
import { readEnv } from "./env";
import { sendPasswordResetEmail } from "./lib/email";
import { hashPassword, verifyPassword } from "./lib/password";

const env = readEnv();

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    password: {
      hash: hashPassword,
      verify: verifyPassword,
    },
    sendResetPassword: async ({ user, url, token }) => {
      await sendPasswordResetEmail({ to: user.email, url, token });
    },
  },
  user: {
    deleteUser: {
      enabled: true,
    },
  },
  plugins: [expo()],
  trustedOrigins: env.TRUSTED_ORIGINS,
});
