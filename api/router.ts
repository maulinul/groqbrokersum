import { createRouter, publicQuery } from "./middleware";
import { brokerRouter } from "./brokerRouter";
import { settingsRouter } from "./settingsRouter";
import { groqRouter } from "./groqRouter";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  broker: brokerRouter,
  settings: settingsRouter,
  groq: groqRouter,
});

export type AppRouter = typeof appRouter;
