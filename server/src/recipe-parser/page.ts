import ipaddr from "ipaddr.js";
import { ImportError } from "./errors";

const maxBytes = 5 * 1024 * 1024;

async function requestPage(url: URL, signal: AbortSignal) {
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = await Bun.dns.lookup(host);
  const address = addresses.find(
    ({ address }) => ipaddr.process(address).range() === "unicast",
  );
  if (!address) throw new ImportError("INVALID_URL");

  // Connect to the vetted address, retaining the website's virtual host and TLS name.
  const target = new URL(url);
  target.hostname =
    address.family === 6 ? `[${address.address}]` : address.address;
  return fetch(target, {
    tls: url.protocol === "https:" ? { serverName: host } : undefined,
    headers: { Host: url.host, "User-Agent": "DishItUp/1.0 (recipe importer)" },
    redirect: "manual",
    keepalive: false,
    signal,
  });
}

async function readPage(response: Response) {
  const type = response.headers
    .get("content-type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();
  if (
    type &&
    ![
      "text/html",
      "application/xhtml+xml",
      "application/json",
      "application/ld+json",
      "text/plain",
    ].includes(type)
  ) {
    await response.body?.cancel();
    throw new ImportError("UNSUPPORTED_FORMAT");
  }
  if (Number(response.headers.get("content-length")) > maxBytes) {
    await response.body?.cancel();
    throw new ImportError("TOO_LARGE");
  }
  if (!response.body) throw new ImportError("FETCH_FAILED");
  const decoder = new TextDecoder();
  let size = 0;
  let body = "";
  for await (const chunk of response.body) {
    size += chunk.byteLength;
    if (size > maxBytes) throw new ImportError("TOO_LARGE");
    body += decoder.decode(chunk, { stream: true });
  }
  return body + decoder.decode();
}

export async function fetchPage(
  source: string,
  signal: AbortSignal,
  request = requestPage,
) {
  let url = URL.parse(source);
  try {
    for (let i = 0; i <= 5; i++) {
      if (
        !url ||
        !["https:", "http:"].includes(url.protocol) ||
        url.username ||
        url.password ||
        url.port
      ) {
        throw new ImportError("INVALID_URL");
      }
      signal.throwIfAborted();
      const response = await request(url, signal);
      if (response.ok)
        return { body: await readPage(response), base: url.href };
      await response.body?.cancel();
      if (response.status === 403) throw new ImportError("SOURCE_DENIED");
      const location = response.headers.get("location");
      if (!location || ![301, 302, 303, 307, 308].includes(response.status))
        break;
      url = URL.parse(location, url);
    }
  } catch (error) {
    if (error instanceof ImportError) throw error;
    if (signal.aborted) throw new ImportError("FETCH_TIMEOUT");
    throw new ImportError("FETCH_FAILED");
  }
  throw new ImportError("FETCH_FAILED");
}
