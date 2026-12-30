import { describe, expect, it } from "vitest";

import { mensagemErroLogin } from "./mensagem-erro-login";

describe("mensagemErroLogin", () => {
  it("diz para aguardar quando o rate limit bloqueia (429), não que a senha está errada", () => {
    expect(mensagemErroLogin({ status: 429 })).toBe(
      "Muitas tentativas. Aguarde um minuto e tente de novo.",
    );
  });

  it("mantém a mensagem genérica para credenciais inválidas e motoboy inativo", () => {
    expect(mensagemErroLogin({ status: 401 })).toBe("E-mail ou senha incorretos.");
    expect(mensagemErroLogin({ status: 403 })).toBe("E-mail ou senha incorretos.");
  });

  it("pede para recarregar quando o BotID barra o navegador (403 BOT_DETECTED)", () => {
    expect(mensagemErroLogin({ status: 403, code: "BOT_DETECTED" })).toBe(
      "Não foi possível verificar seu navegador. Recarregue a página e tente de novo.",
    );
  });

  it("fala de conexão quando não houve resposta do servidor", () => {
    expect(mensagemErroLogin(null)).toBe("Não foi possível entrar. Verifique sua conexão.");
    expect(mensagemErroLogin({ status: 0 })).toBe(
      "Não foi possível entrar. Verifique sua conexão.",
    );
  });
});
