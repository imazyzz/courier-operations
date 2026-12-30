import { describe, expect, it } from "vitest";

import { localDeEntregaSchema } from "./schemas";

const base = { nome: "Centro", cidadeId: "c1" };
const aceita = (valor: string) => localDeEntregaSchema.safeParse({ ...base, valor }).success;

describe("localDeEntregaSchema.valor", () => {
  it("aceita reais com até 2 casas, com vírgula ou ponto", () => {
    expect(aceita("5")).toBe(true);
    expect(aceita("7,50")).toBe(true);
    expect(aceita("12.5")).toBe(true);
  });

  it("rejeita mais de 2 casas decimais (seria arredondado em silêncio no banco)", () => {
    expect(aceita("0,001")).toBe(false);
    expect(aceita("5.999")).toBe(false);
  });

  it("rejeita notação científica e separador de milhar", () => {
    expect(aceita("1e3")).toBe(false);
    expect(aceita("1.000,00")).toBe(false);
  });

  it("rejeita zero e negativos", () => {
    expect(aceita("0")).toBe(false);
    expect(aceita("0,00")).toBe(false);
    expect(aceita("-5")).toBe(false);
  });
});
