import { describe, expect, test } from "bun:test";

import { sendPasswordResetEmail } from "../src/lib/email";
import { hashPassword, verifyPassword } from "../src/lib/password";

describe("password compatibility", () => {
  test("verifies migrated Supabase bcrypt hashes", async () => {
    const bcryptHash = await Bun.password.hash("correct-horse-battery", {
      algorithm: "bcrypt",
      cost: 4,
    });
    expect(bcryptHash.startsWith("$2")).toBe(true);
    expect(
      await verifyPassword({ hash: bcryptHash, password: "correct-horse-battery" }),
    ).toBe(true);
    expect(
      await verifyPassword({ hash: bcryptHash, password: "wrong-password" }),
    ).toBe(false);
  });

  test("hashes new passwords with argon2id and verifies them", async () => {
    const hash = await hashPassword("new-secure-password");
    expect(hash.startsWith("$argon2id$")).toBe(true);
    expect(
      await verifyPassword({ hash, password: "new-secure-password" }),
    ).toBe(true);
    expect(await verifyPassword({ hash, password: "incorrect" })).toBe(false);
  });
});

describe("sendPasswordResetEmail", () => {
  test("sends expected JSON payload to Resend", async () => {
    const calls: Request[] = [];
    const fetcher = Object.assign(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        calls.push(new Request(input, init));
        return Response.json({ id: "email-123" }, { status: 200 });
      },
      { preconnect: fetch.preconnect },
    );

    await sendPasswordResetEmail(
      {
        to: "user@example.com",
        url: "https://api.dishitup.app/api/auth/reset-password/tok?callbackURL=dishitup%3A%2F%2Fauth%2Fforgot-password%2Freset",
        token: "tok",
      },
      {
        apiKey: "re_test_key",
        from: "Dish It Up <noreply@dishitup.app>",
        fetcher,
      },
    );

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://api.resend.com/emails");
    expect(calls[0].headers.get("authorization")).toBe("Bearer re_test_key");
    const body = (await calls[0].json()) as {
      from: string;
      to: string[];
      subject: string;
      html: string;
      text: string;
    };
    expect(body.from).toBe("Dish It Up <noreply@dishitup.app>");
    expect(body.to).toEqual(["user@example.com"]);
    expect(body.subject).toContain("Reset your Dish It Up password");
    expect(body.html).toContain("reset-password/tok");
    expect(body.text).toContain("reset-password/tok");
  });

  test("throws when Resend returns a non-OK response", async () => {
    const fetcher = Object.assign(
      async () => new Response("Invalid API key", { status: 401 }),
      { preconnect: fetch.preconnect },
    );

    await expect(
      sendPasswordResetEmail(
        { to: "user@example.com", url: "https://example.com", token: "t" },
        { apiKey: "bad", from: "noreply@dishitup.app", fetcher },
      ),
    ).rejects.toThrow("Resend request failed (401)");
  });
});
