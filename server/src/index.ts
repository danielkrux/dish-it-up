import { createApp } from "./app";

export default {
  port: Number(Bun.env.PORT ?? 3000),
  fetch: createApp().fetch,
  idleTimeout: 20,
};
