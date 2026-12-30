import { describe, expect, it } from "vitest";

import { parseEnv } from "./env-schema";

const VALIDO = {
  DATABASE_URL: "postgresql://u:segredo-do-banco@127.0.0.1:54329/courier",
  BETTER_AUTH_SECRET: "x".repeat(32),
  BETTER_AUTH_URL: "http://localhost:3000",
};

describe("parseEnv", () => {
  it("aceita env válida e aplica LOG_LEVEL padrão", () => {
    const env = parseEnv(VALIDO);
    expect(env.DATABASE_URL).toBe(VALIDO.DATABASE_URL);
    expect(env.LOG_LEVEL).toBe("info");
  });

  it("falha sem BETTER_AUTH_SECRET e nomeia só a variável", () => {
    expect(() => parseEnv({ ...VALIDO, BETTER_AUTH_SECRET: undefined })).toThrow(
      /BETTER_AUTH_SECRET/,
    );
  });

  it("rejeita BETTER_AUTH_SECRET com menos de 32 caracteres", () => {
    expect(() => parseEnv({ ...VALIDO, BETTER_AUTH_SECRET: "curto" })).toThrow(
      /BETTER_AUTH_SECRET/,
    );
  });

  it("nunca inclui o valor de DATABASE_URL na mensagem de erro", () => {
    let mensagem = "";
    try {
      parseEnv({ ...VALIDO, DATABASE_URL: "mysql://u:segredo-do-banco@host/db" });
    } catch (error) {
      mensagem = (error as Error).message;
    }
    expect(mensagem).toMatch(/DATABASE_URL/);
    expect(mensagem).not.toContain("segredo-do-banco");
  });
});
