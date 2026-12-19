import { createApp } from "./app";
import { validateEnv } from "./env";

export { createApp };

if (import.meta.main) {
  const env = validateEnv();
  const app = createApp();
  const server = Bun.serve({
    port: env.PORT,
    fetch: app.fetch,
    idleTimeout: 20,
  });
  console.log(`Dish It Up API listening on http://localhost:${server.port}`);
}
