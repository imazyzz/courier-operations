import { describe, expect, it } from "vitest";

import {
  TRABALHO,
  erroDeEscolhaFuncionario,
  escolhaDaLinha,
  funcionariosDaLojaNoDia,
  linhaDaEscolha,
  linhasDeFuncionarioParaCopiar,
  motoboysDaLojaNoDia,
  type FuncionarioParaValidar,
} from "./funcionarios";

const ana: FuncionarioParaValidar = { id: "f1", nome: "Ana", ativo: true, lojaId: "l1" };
const lojasAtivas = new Map([
  ["l1", "c1"],
  ["l2", "c2"],
]);

describe("erroDeEscolhaFuncionario", () => {
  it("aceita trabalho, folga, não definido e outra loja ativa", () => {
    for (const escolha of [TRABALHO, "FOLGA", null, "l2"]) {
      expect(erroDeEscolhaFuncionario(ana, escolha, lojasAtivas)).toBeNull();
    }
  });

  it("rejeita loja inexistente/inativa e funcionário inativo ou inexistente", () => {
    expect(erroDeEscolhaFuncionario(ana, "l9", lojasAtivas)).not.toBeNull();
    expect(erroDeEscolhaFuncionario({ ...ana, ativo: false }, "FOLGA", lojasAtivas)).not.toBeNull();
    expect(erroDeEscolhaFuncionario(undefined, null, lojasAtivas)).not.toBeNull();
  });
});

describe("linhaDaEscolha / escolhaDaLinha", () => {
  it("loja base vira TRABALHO sem loja; outra unidade guarda a loja", () => {
    expect(linhaDaEscolha(ana, TRABALHO)).toEqual({ situacao: "TRABALHO", lojaId: null });
    expect(linhaDaEscolha(ana, "l1")).toEqual({ situacao: "TRABALHO", lojaId: null });
    expect(linhaDaEscolha(ana, "l2")).toEqual({ situacao: "TRABALHO", lojaId: "l2" });
    expect(linhaDaEscolha(ana, "FOLGA")).toEqual({ situacao: "FOLGA", lojaId: null });
  });

  it("volta para a escolha da grade", () => {
    expect(escolhaDaLinha({ situacao: "TRABALHO", lojaId: null })).toBe(TRABALHO);
    expect(escolhaDaLinha({ situacao: "TRABALHO", lojaId: "l2" })).toBe("l2");
    expect(escolhaDaLinha({ situacao: "FOLGA", lojaId: null })).toBe("FOLGA");
  });
});

describe("linhasDeFuncionarioParaCopiar", () => {
  const dia = (d: number) => new Date(Date.UTC(2026, 9, d));

  it("desloca 7 dias, não sobrescreve dia lançado e pula loja que ficou inválida", () => {
    const anteriores = [
      { funcionarioId: "f1", dataReferencia: dia(12), situacao: "TRABALHO" as const, lojaId: null },
      { funcionarioId: "f1", dataReferencia: dia(13), situacao: "FOLGA" as const, lojaId: null },
      { funcionarioId: "f1", dataReferencia: dia(14), situacao: "TRABALHO" as const, lojaId: "l9" },
      { funcionarioId: "f9", dataReferencia: dia(15), situacao: "FOLGA" as const, lojaId: null },
    ];
    const jaDefinidas = [{ funcionarioId: "f1", dataReferencia: dia(20) }];

    expect(linhasDeFuncionarioParaCopiar(anteriores, jaDefinidas, [ana], lojasAtivas)).toEqual([
      { funcionarioId: "f1", dataReferencia: dia(19), situacao: "TRABALHO", lojaId: null },
    ]);
  });
});

describe("funcionariosDaLojaNoDia", () => {
  const funcionarios = [
    { id: "f1", nome: "Ana", lojaId: "l1", lojaNome: "Centro" },
    { id: "f2", nome: "Bia", lojaId: "l1", lojaNome: "Centro" },
    { id: "f3", nome: "Caio", lojaId: "l2", lojaNome: "Praia" },
    { id: "f4", nome: "Duda", lojaId: "l1", lojaNome: "Centro" },
  ];

  it("inclui quem veio de outra loja e tira quem foi para outra unidade", () => {
    const equipe = funcionariosDaLojaNoDia("l1", funcionarios, [
      { funcionarioId: "f1", situacao: "TRABALHO", lojaId: null },
      { funcionarioId: "f2", situacao: "TRABALHO", lojaId: "l2" },
      { funcionarioId: "f3", situacao: "TRABALHO", lojaId: "l1" },
      { funcionarioId: "f4", situacao: "FOLGA", lojaId: null },
    ]);

    expect(equipe.trabalhando).toEqual([
      { motoboyId: "f1", nome: "Ana", lojaNome: "" },
      { motoboyId: "f3", nome: "Caio", lojaNome: "de Praia" },
    ]);
    expect(equipe.folga.map((f) => f.nome)).toEqual(["Duda"]);
  });
});

describe("motoboysDaLojaNoDia", () => {
  it("escalados na loja e folgas dos associados; associado em outra loja fica de fora", () => {
    const equipe = motoboysDaLojaNoDia(
      "l1",
      [
        { id: "m1", nome: "Pedro", lojaIds: ["l1"] },
        { id: "m2", nome: "Rui", lojaIds: ["l1"] },
        { id: "m3", nome: "Saulo", lojaIds: [] },
        { id: "m4", nome: "Téo", lojaIds: ["l1"] },
      ],
      [
        { motoboyId: "m1", situacao: "FOLGA", lojaId: null },
        { motoboyId: "m2", situacao: "TRABALHO", lojaId: "l2" },
        { motoboyId: "m3", situacao: "TRABALHO", lojaId: "l1" },
      ],
    );

    expect(equipe.trabalhando.map((m) => m.nome)).toEqual(["Saulo"]);
    expect(equipe.folga.map((m) => m.nome)).toEqual(["Pedro"]);
    expect(equipe.semEscala.map((m) => m.nome)).toEqual(["Téo"]);
  });
});
