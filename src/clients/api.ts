import { API_URL, authClient } from "./auth";

export { API_URL };

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  if (!API_URL) {
    throw new Error(
      "Missing EXPO_PUBLIC_API_URL. Set it in .env to connect to your API.",
    );
  }

  const cookie = await authClient.getCookie();
  const headers = new Headers(init.headers);

  if (cookie) {
    headers.set("Cookie", cookie);
  }
  if (init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
    credentials: "omit",
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = (await response.json()) as {
        error?: string | { message?: string };
        message?: string;
      };
      if (typeof data.error === "string") {
        message = data.error;
      } else if (data.error?.message) {
        message = data.error.message;
      } else if (data.message) {
        message = data.message;
      }
    } catch {
      // Keep status-based fallback when response is not JSON.
    }
    throw new ApiError(response.status, message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
