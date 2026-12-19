import { eq } from "drizzle-orm";
import { Hono } from "hono";

import { db } from "../db";
import { user } from "../db/schema";
import type { AuthEnv } from "../middleware";

export const accountRoutes = new Hono<AuthEnv>();

accountRoutes.delete("/", async (c) => {
  const currentUser = c.get("user");
  await db.delete(user).where(eq(user.id, currentUser.id));
  return c.body(null, 204);
});
