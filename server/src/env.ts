import { z } from "zod";

export const DEFAULT_RECIPE_PARSER_URL = "http://recipeparser-api-nriatg:3000";

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  SUPABASE_URL: z.url("SUPABASE_URL must be a valid URL"),
  SUPABASE_SERVICE_ROLE_KEY: z
    .string()
    .min(1, "SUPABASE_SERVICE_ROLE_KEY is required"),
  RECIPE_PARSER_URL: z
    .url("RECIPE_PARSER_URL must be a valid URL")
    .default(DEFAULT_RECIPE_PARSER_URL),
});

export type ServerEnv = z.infer<typeof envSchema>;

/** Validate required environment variables strictly for server startup. */
export function validateEnv(
  raw: Record<string, string | undefined> = process.env,
): ServerEnv {
  return envSchema.parse(raw);
}

/** Read the internal recipe parser base URL with the Dokploy network default. */
export function readRecipeParserUrl(
  raw: Record<string, string | undefined> = process.env,
): string {
  return raw.RECIPE_PARSER_URL?.trim() || DEFAULT_RECIPE_PARSER_URL;
}
