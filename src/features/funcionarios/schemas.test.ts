import { describe, expect, it } from "vitest";

import { funcionarioCreateSchema, funcionarioUpdateSchema } from "./schemas";

const MENSAGEM = "A senha precisa ter pelo menos 6 caracteres.";

const criar = (password: string, lojaId = "l1") =>
  funcionarioCreateSchema.safeParse({
    nome: "Ana",
    lojaId,
    email: "ana@courier.test",
    password,
    podeEditarEscala: false,
  });

const editar = (password: string) =>
  funcionarioUpdateSchema.safeParse({
    funcionarioId: "f1",
    nome: "Ana",
    lojaId: "l1",
    email: "ana@courier.test",
    password,
    podeEditarEscala: false,
  });

describe("schemas de funcionário", () => {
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

  it("exige o campo de responsável pela escala como booleano", () => {
    const base = { nome: "Ana", lojaId: "l1", email: "ana@courier.test", password: "a".repeat(6) };
    expect(funcionarioCreateSchema.safeParse(base).success).toBe(false);
    expect(funcionarioCreateSchema.safeParse({ ...base, podeEditarEscala: "sim" }).success).toBe(
      false,
    );
    expect(funcionarioCreateSchema.safeParse({ ...base, podeEditarEscala: true }).success).toBe(
      true,
    );
  });

  it("exige a loja", () => {
    const semLoja = criar("a".repeat(6), "");
    expect(semLoja.success).toBe(false);
    expect(semLoja.error?.issues[0]?.message).toBe("Selecione a loja.");
  });
});
