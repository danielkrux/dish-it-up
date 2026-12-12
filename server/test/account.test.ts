import { expect, test } from "bun:test";
import { createClient } from "@supabase/supabase-js";
import { deleteAccount } from "../src/account";
import { createApp } from "../src/app";

const caller = "12345678-1234-4234-8234-123456789abc";

function fixture(responses: Response[]) {
  const calls: Request[] = [];
  const client = createClient("https://example.org", "test-key", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: Object.assign(
        async (input: RequestInfo | URL, init?: RequestInit) => {
          calls.push(new Request(input, init));
          return responses.shift() ?? Response.json({}, { status: 400 });
        },
        { preconnect: fetch.preconnect },
      ),
    },
  });
  const app = createApp(undefined, (token) => deleteAccount(token, client));
  const request = () => app.request("/account", {
    method: "DELETE",
    headers: { Authorization: "Bearer session-token" },
    body: JSON.stringify({ userId: "someone-else" }),
  });
  return { app, calls, request };
}

test("rejects missing and invalid sessions without admin operations", async () => {
  const { app, calls, request } = fixture([Response.json({}, { status: 401 })]);
  expect((await app.request("/account", { method: "DELETE" })).status).toBe(401);
  expect(calls).toHaveLength(0);
  expect((await request()).status).toBe(401);
  expect(calls).toHaveLength(1);
});

test("removes owned images and deletes only the verified user", async () => {
  const { calls, request } = fixture([
    Response.json({ id: caller }),
    Response.json([{ name: "1/photo.png" }]),
    Response.json([]),
    Response.json([]),
    Response.json({ id: caller }),
    Response.json({}),
  ]);
  expect((await request()).status).toBe(204);
  expect(calls[0].headers.get("authorization")).toBe("Bearer session-token");
  expect(await calls[1].json()).toEqual({ account_id: caller });
  expect(await calls[2].json()).toEqual({ prefixes: ["1/photo.png"] });
  expect(calls[5].method).toBe("DELETE");
  expect(new URL(calls[5].url).pathname).toBe(`/auth/v1/admin/users/${caller}`);
});

test("storage failure stops deletion", async () => {
  const { calls, request } = fixture([
    Response.json({ id: caller }),
    Response.json([{ name: "1/photo.png" }]),
    Response.json({}, { status: 403 }),
  ]);
  expect((await request()).status).toBe(502);
  expect(calls).toHaveLength(3);
});

test("admin failure does not report success", async () => {
  const { request } = fixture([
    Response.json({ id: caller }),
    Response.json([]),
    Response.json({ id: caller }),
    Response.json({}, { status: 400 }),
  ]);
  expect((await request()).status).toBe(502);
});
