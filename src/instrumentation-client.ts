import { initBotId } from "botid/client/core";

// BotID (Basic) só no login: anexa os headers de classificação a este POST,
// que a rota src/app/api/auth/[...all]/route.ts confere com checkBotId().
initBotId({
  protect: [{ path: "/api/auth/sign-in/email", method: "POST" }],
});
