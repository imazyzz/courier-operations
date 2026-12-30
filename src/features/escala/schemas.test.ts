import { describe, expect, it } from "vitest";

import {
  copiarSemanaAnteriorSchema,
  erroDeEscolha,
  linhasParaCopiar,
  salvarEscalaDoDiaSchema,
  type MotoboyParaValidar,
} from "./schemas";

const pedro: MotoboyParaValidar = {
  id: "m1",
  nome: "Pedro",
  status: "ATIVO",
  cidadeId: "c1",
  lojas: [
    { id: "l1", ativa: true, cidadeId: "c1" },
    { id: "l2", ativa: false, cidadeId: "c1" },
    { id: "l3", ativa: true, cidadeId: "c2" },
  ],
};

// l1/l2/l3 são do Pedro; l4 é ativa na cidade c2 sem ser dele; l5 é da cidade dele sem ser dele.
const lojasAtivas = new Map([
  ["l1", "c1"],
  ["l3", "c2"],
  ["l4", "c2"],
  ["l5", "c1"],
]);

describe("salvarEscalaDoDiaSchema", () => {
  const item = (id: string, escolha: string | null) => ({ id, escolha });

  it("aceita loja, folga e não definido", () => {
    const r = salvarEscalaDoDiaSchema.safeParse({
      data: "2026-10-19",
      itens: [item("m1", "l1"), item("m2", "FOLGA"), item("m3", null)],
    });
    expect(r.success).toBe(true);
  });

  it("rejeita motoboy repetido", () => {
    const r = salvarEscalaDoDiaSchema.safeParse({
      data: "2026-10-19",
      itens: [item("m1", "l1"), item("m1", "FOLGA")],
    });
    expect(r.success).toBe(false);
  });

  it("rejeita mais de 200 itens", () => {
    const itens = Array.from({ length: 201 }, (_, i) => item(`m${i}`, null));
    expect(salvarEscalaDoDiaSchema.safeParse({ data: "2026-10-19", itens }).success).toBe(false);
  });

  it("rejeita data inexistente ou fora do formato", () => {
    for (const data of ["2026-02-31", "19/10/2026", "2026-10-19T00:00"]) {
      expect(salvarEscalaDoDiaSchema.safeParse({ data, itens: [] }).success).toBe(false);
    }
    expect(copiarSemanaAnteriorSchema.safeParse({ semana: "2026-13-01" }).success).toBe(false);
  });
});

describe("erroDeEscolha", () => {
  it("aceita loja dele, ativa e da cidade dele, folga e não definido", () => {
    expect(erroDeEscolha(pedro, "l1", lojasAtivas)).toBeNull();
    expect(erroDeEscolha(pedro, "FOLGA", lojasAtivas)).toBeNull();
    expect(erroDeEscolha(pedro, null, lojasAtivas)).toBeNull();
  });

  it("aceita qualquer loja ativa de outra cidade (empréstimo do dia)", () => {
    expect(erroDeEscolha(pedro, "l3", lojasAtivas)).toBeNull();
    expect(erroDeEscolha(pedro, "l4", lojasAtivas)).toBeNull();
  });

  it("rejeita loja inexistente, inativa ou da cidade dele sem associação", () => {
    expect(erroDeEscolha(pedro, "l9", lojasAtivas)).not.toBeNull();
    expect(erroDeEscolha(pedro, "l2", lojasAtivas)).not.toBeNull();
    expect(erroDeEscolha(pedro, "l5", lojasAtivas)).not.toBeNull();
  });

  it("rejeita motoboy inativo ou inexistente, até para folga", () => {
    expect(erroDeEscolha({ ...pedro, status: "INATIVO" }, "FOLGA", lojasAtivas)).not.toBeNull();
    expect(erroDeEscolha(undefined, null, lojasAtivas)).not.toBeNull();
  });
});

describe("linhasParaCopiar", () => {
  const dia = (d: number) => new Date(Date.UTC(2026, 9, d));

  it("desloca 7 dias, não sobrescreve dia já lançado e pula loja inválida", () => {
    const anteriores = [
      { motoboyId: "m1", dataReferencia: dia(12), situacao: "TRABALHO" as const, lojaId: "l1" },
      { motoboyId: "m1", dataReferencia: dia(13), situacao: "FOLGA" as const, lojaId: null },
      { motoboyId: "m1", dataReferencia: dia(14), situacao: "TRABALHO" as const, lojaId: "l2" },
      { motoboyId: "m9", dataReferencia: dia(15), situacao: "FOLGA" as const, lojaId: null },
    ];
    const jaDefinidas = [{ motoboyId: "m1", dataReferencia: dia(20) }];

    expect(linhasParaCopiar(anteriores, jaDefinidas, [pedro], lojasAtivas)).toEqual([
      { motoboyId: "m1", dataReferencia: dia(19), situacao: "TRABALHO", lojaId: "l1" },
    ]);
  });
});
