import { z } from "zod";

const DEFAULT_TRUSTED_ORIGINS = ["dishitup://", "exp://"];
const DEFAULT_EMAIL_FROM = "Dish It Up <noreply@dishitup.app>";

export const DEFAULT_RECIPE_PARSER_URL = "http://recipeparser-api-nriatg:3000";

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  BETTER_AUTH_SECRET: z
    .string()
    .min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
  BETTER_AUTH_URL: z.url("BETTER_AUTH_URL must be a valid URL"),
  RECIPE_PARSER_URL: z
    .url("RECIPE_PARSER_URL must be a valid URL")
    .default(DEFAULT_RECIPE_PARSER_URL),
  TRUSTED_ORIGINS: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().min(1).default(DEFAULT_EMAIL_FROM),
});

export type ServerEnv = Omit<
  z.infer<typeof envSchema>,
  "TRUSTED_ORIGINS" | "RESEND_API_KEY"
> & {
  TRUSTED_ORIGINS: string[];
  RESEND_API_KEY?: string;
};

function parseTrustedOrigins(raw: string | undefined): string[] {
  if (!raw?.trim()) return DEFAULT_TRUSTED_ORIGINS;
  return raw
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

/** Validate required environment variables strictly for server startup and migrations. */
export function validateEnv(
  raw: Record<string, string | undefined> = process.env,
): ServerEnv {
  const parsed = envSchema.parse(raw);
  const resendKey = parsed.RESEND_API_KEY?.trim() || undefined;
  return {
    ...parsed,
    RESEND_API_KEY: resendKey,
    TRUSTED_ORIGINS: parseTrustedOrigins(parsed.TRUSTED_ORIGINS),
  };
}

/** Read environment with safe placeholders so CLI tools and tests can import auth/schema without a live .env. */
export function readEnv(
  raw: Record<string, string | undefined> = process.env,
): ServerEnv {
  const port = Number(raw.PORT ?? 3000);
  return {
    PORT: Number.isFinite(port) && port > 0 ? port : 3000,
    DATABASE_URL:
      raw.DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/dishitup",
    BETTER_AUTH_SECRET:
      raw.BETTER_AUTH_SECRET ??
      "development-only-placeholder-secret-change-me",
    BETTER_AUTH_URL: raw.BETTER_AUTH_URL ?? "http://localhost:3000",
    RECIPE_PARSER_URL:
      raw.RECIPE_PARSER_URL?.trim() || DEFAULT_RECIPE_PARSER_URL,
    TRUSTED_ORIGINS: parseTrustedOrigins(raw.TRUSTED_ORIGINS),
    RESEND_API_KEY: raw.RESEND_API_KEY?.trim() || undefined,
    EMAIL_FROM: raw.EMAIL_FROM?.trim() || DEFAULT_EMAIL_FROM,
  };
}

/** Read the internal recipe parser base URL with the Dokploy network default. */
export function readRecipeParserUrl(
  raw: Record<string, string | undefined> = process.env,
): string {
  return raw.RECIPE_PARSER_URL?.trim() || DEFAULT_RECIPE_PARSER_URL;
}
