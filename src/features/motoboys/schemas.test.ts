import { describe, expect, it } from "vitest";

import { motoboyCreateSchema, motoboyUpdateSchema } from "./schemas";

const MENSAGEM = "A senha precisa ter pelo menos 6 caracteres.";

const criar = (password: string) =>
  motoboyCreateSchema.safeParse({
    nome: "Pedro",
    cidadeId: "c1",
    email: "pedro@courier.test",
    password,
    lojaIds: [],
  });

const editar = (password: string) =>
  motoboyUpdateSchema.safeParse({
    motoboyId: "m1",
    nome: "Pedro",
    cidadeId: "c1",
    email: "pedro@courier.test",
    password,
    lojaIds: [],
  });

describe("senha do motoboy", () => {
  it("cadastro rejeita senha com 5 caracteres e aceita com 6", () => {
    const curta = criar("a".repeat(5));
    expect(curta.success).toBe(false);
    expect(curta.error?.issues[0]?.message).toBe(MENSAGEM);
    expect(criar("a".repeat(6)).success).toBe(true);
  });

  it("edição mantém a senha atual quando vazia e exige 6 ao trocar", () => {
    expect(editar("").success).toBe(true);
    const curta = editar("a".repeat(5));
    expect(curta.success).toBe(false);
    expect(curta.error?.issues[0]?.message).toBe(MENSAGEM);
    expect(editar("a".repeat(6)).success).toBe(true);
  });
});
