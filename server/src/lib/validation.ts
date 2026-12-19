import type { Context } from "hono";
import { z } from "zod";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Format a Date in local calendar time as YYYY-MM-DD. */
function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Accept YYYY-MM-DD directly or parseable date strings normalized to YYYY-MM-DD. */
export const isoDateSchema = z
  .string()
  .trim()
  .min(1, "Date is required")
  .transform((value, ctx) => {
    if (ISO_DATE_RE.test(value)) {
      const parsed = new Date(`${value}T00:00:00Z`);
      if (Number.isNaN(parsed.getTime())) {
        ctx.addIssue({
          code: "custom",
          message: "Date must be a valid calendar date",
        });
        return z.NEVER;
      }
      return value;
    }

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      ctx.addIssue({
        code: "custom",
        message: "Date must use YYYY-MM-DD format",
      });
      return z.NEVER;
    }
    return formatLocalDate(parsed);
  });

export const ratingSchema = z.number().int().min(1).max(5);

export const httpUrlSchema = z
  .string()
  .trim()
  .refine(
    (value) => value.startsWith("http://") || value.startsWith("https://"),
    "URL must start with http:// or https://",
  );

/** Check whether a database error is a Postgres unique constraint violation (23505). */
export function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: string; cause?: { code?: string } };
  return err.code === "23505" || err.cause?.code === "23505";
}

/** Parse and validate a JSON request body against a Zod schema. */
export async function parseJson<TSchema extends z.ZodType>(
  c: Context,
  schema: TSchema,
): Promise<
  { ok: true; data: z.infer<TSchema> } | { ok: false; response: Response }
> {
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    return {
      ok: false,
      response: c.json({ error: "Invalid JSON body" }, 400),
    };
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      response: c.json(
        {
          error: "Validation failed",
          issues: parsed.error.issues,
        },
        400,
      ),
    };
  }

  return { ok: true, data: parsed.data };
}
