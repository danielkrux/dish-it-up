import { readRecipeParserUrl } from "./env";

export type RecipeParserProxy = (
  sourceUrl: string,
  signal: AbortSignal,
) => Promise<Response>;

const PROXY_TIMEOUT_MS = 15000;

export function createRecipeParserProxy(
  baseUrl = readRecipeParserUrl(),
  fetcher: typeof fetch = fetch,
): RecipeParserProxy {
  const normalized = baseUrl.replace(/\/+$/, "");
  const endpoint = normalized.endsWith("/recipe-parser")
    ? normalized
    : `${normalized}/recipe-parser`;

  return async (sourceUrl, signal) => {
    const combinedSignal = AbortSignal.any([
      signal,
      AbortSignal.timeout(PROXY_TIMEOUT_MS),
    ]);

    try {
      const response = await fetcher(
        `${endpoint}?url=${encodeURIComponent(sourceUrl)}`,
        {
          headers: { Accept: "application/json" },
          signal: combinedSignal,
        },
      );
      const body = await response.text();
      const headers = new Headers({
        "Content-Type":
          response.headers.get("content-type") ??
          "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      });
      const serverTiming = response.headers.get("server-timing");
      if (serverTiming) {
        headers.set("Server-Timing", serverTiming);
      }
      return new Response(body, {
        status: response.status,
        headers,
      });
    } catch {
      if (combinedSignal.aborted) {
        return Response.json(
          {
            error: {
              code: "FETCH_TIMEOUT",
              message: "The recipe website took too long to respond.",
            },
          },
          { status: 504, headers: { "Cache-Control": "no-store" } },
        );
      }
      return Response.json(
        {
          error: {
            code: "FETCH_FAILED",
            message: "Could not reach the recipe parser service.",
          },
        },
        { status: 502, headers: { "Cache-Control": "no-store" } },
      );
    }
  };
}

export const proxyRecipeParser: RecipeParserProxy = (sourceUrl, signal) =>
  createRecipeParserProxy()(sourceUrl, signal);
