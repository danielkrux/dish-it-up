import { readEnv } from "../env";

export type ResetPasswordEmailInput = {
  to: string;
  url: string;
  token: string;
};

export type ResetPasswordEmailConfig = {
  apiKey?: string;
  from: string;
  fetcher?: typeof fetch;
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** Send a password reset email through Resend. */
export async function sendPasswordResetEmail(
  input: ResetPasswordEmailInput,
  config?: ResetPasswordEmailConfig,
): Promise<void> {
  const env = readEnv();
  const apiKey = config?.apiKey ?? env.RESEND_API_KEY;
  const from = config?.from ?? env.EMAIL_FROM;
  const fetcher = config?.fetcher ?? fetch;

  if (!apiKey) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("RESEND_API_KEY is not configured.");
    }
    console.warn(
      `[email] RESEND_API_KEY is not set; password reset link for ${input.to}: ${input.url}`,
    );
    return;
  }

  const safeUrl = escapeHtml(input.url);
  const response = await fetcher("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [input.to],
      subject: "Reset your Dish It Up password",
      text: [
        "We received a request to reset your Dish It Up password.",
        "",
        `Reset your password: ${input.url}`,
        "",
        "If you did not request this, you can safely ignore this email.",
      ].join("\n"),
      html: `<p>We received a request to reset your Dish It Up password.</p><p><a href="${safeUrl}">Reset your password</a></p><p>If you did not request this, you can safely ignore this email.</p>`,
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(
      `Resend request failed (${response.status}): ${body || response.statusText}`,
    );
  }
}
