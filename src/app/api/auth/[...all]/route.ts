import { checkBotId } from "botid/server";
import { toNextJsHandler } from "better-auth/next-js";

import { auth } from "@/lib/auth";
import { BOT_DETECTADO } from "@/app/login/mensagem-erro-login";

const handler = toNextJsHandler(auth);

export const { GET } = handler;

export async function POST(request: Request) {
  // Só o login passa pelo BotID; precisa casar com o `protect` de src/instrumentation-client.ts.
  if (new URL(request.url).pathname === "/api/auth/sign-in/email") {
    const { isBot } = await checkBotId();
    if (isBot) {
      return Response.json(
        { code: BOT_DETECTADO, message: "Requisição bloqueada pela proteção contra bots." },
        { status: 403 },
      );
    }
  }
  return handler.POST(request);
}
