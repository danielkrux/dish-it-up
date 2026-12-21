import { createMiddleware } from "hono/factory";

import { auth } from "./auth";

type SessionPayload = NonNullable<
  Awaited<ReturnType<typeof auth.api.getSession>>
>;

export type AuthEnv = {
  Variables: {
    user: SessionPayload["user"];
    session: SessionPayload["session"];
  };
};

export type SessionResolver = (
  headers: Headers,
) => Promise<SessionPayload | null>;

export function createRequireAuth(
  resolveSession: SessionResolver = (headers) =>
    auth.api.getSession({ headers }),
) {
  return createMiddleware<AuthEnv>(async (c, next) => {
    const result = await resolveSession(c.req.raw.headers);
    if (!result) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    c.set("user", result.user);
    c.set("session", result.session);
    await next();
  });
}

export const requireAuth = createRequireAuth();
