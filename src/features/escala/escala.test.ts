import { describe, expect, it } from "vitest";

import { agruparEscalaDoDia, divergenciasDaEscala, estadoDoDia, resumoDoPeriodo } from "./escala";

describe("estadoDoDia", () => {
  it.each([
    ["TRABALHO", 3, true, "TRABALHOU"],
    ["TRABALHO", 0, true, "SEM_ENTREGA"],
    ["TRABALHO", 0, false, "ESCALADO"],
    ["FOLGA", 0, true, "FOLGA"],
    ["FOLGA", 2, false, "TRABALHOU_NA_FOLGA"],
    [null, 1, true, "TRABALHOU"],
    [null, 0, true, "SEM_ESCALA"],
  ] as const)("%s com %i entregas (passado=%s) = %s", (situacao, qtd, passado, esperado) => {
    expect(estadoDoDia(situacao, qtd, passado)).toBe(esperado);
  });
});

describe("resumoDoPeriodo", () => {
  it("conta trabalhados, folgas, sem escala e divergências", () => {
    expect(
      resumoDoPeriodo([
        "TRABALHOU",
        "TRABALHOU_NA_FOLGA",
        "FOLGA",
        "FOLGA",
        "SEM_ENTREGA",
        "SEM_ESCALA",
        "ESCALADO",
      ]),
    ).toEqual({ diasTrabalhados: 2, folgas: 2, semEscala: 1, divergencias: 2 });
  });
});

describe("agruparEscalaDoDia", () => {
  it("separa por situação, ordena por loja e nome e ignora quem não está na lista", () => {
    const motoboys = [
      { id: "c", nome: "Carlos" },
      { id: "a", nome: "Ana" },
      { id: "b", nome: "Bruno" },
      { id: "d", nome: "Davi" },
    ];
    const resultado = agruparEscalaDoDia(motoboys, [
      { motoboyId: "c", situacao: "TRABALHO", lojaNome: "Loja A" },
      { motoboyId: "a", situacao: "TRABALHO", lojaNome: "Loja B" },
      { motoboyId: "d", situacao: "TRABALHO", lojaNome: "Loja A" },
      { motoboyId: "b", situacao: "FOLGA", lojaNome: null },
      { motoboyId: "inativo", situacao: "FOLGA", lojaNome: null },
    ]);

    expect(resultado.trabalhando.map((t) => t.nome)).toEqual(["Carlos", "Davi", "Ana"]);
    expect(resultado.folga).toEqual([{ id: "b", nome: "Bruno" }]);
    expect(resultado.semEscala).toEqual([]);
  });

  it("motoboy sem linha cai em sem escala", () => {
    expect(agruparEscalaDoDia([{ id: "a", nome: "Ana" }], []).semEscala).toEqual([
      { id: "a", nome: "Ana" },
    ]);
  });
});

describe("divergenciasDaEscala", () => {
  const d = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
  const hoje = d("2026-10-20");

  it("lista folga com entrega e escalado sem entrega já encerrado, mais recentes primeiro", () => {
    const resultado = divergenciasDaEscala(
      [
        { motoboyId: "a", dataReferencia: d("2026-10-18"), situacao: "TRABALHO" },
        { motoboyId: "a", dataReferencia: d("2026-10-19"), situacao: "TRABALHO" },
        { motoboyId: "b", dataReferencia: d("2026-10-20"), situacao: "FOLGA" },
        { motoboyId: "b", dataReferencia: d("2026-10-19"), situacao: "FOLGA" },
      ],
      [
        { motoboyId: "a", dataReferencia: d("2026-10-19"), quantidade: 4 },
        { motoboyId: "b", dataReferencia: d("2026-10-20"), quantidade: 2 },
      ],
      hoje,
    );

    expect(
      resultado.map((r) => [r.motoboyId, r.dataReferencia.toISOString().slice(0, 10), r.estado]),
    ).toEqual([
      ["b", "2026-10-20", "TRABALHOU_NA_FOLGA"],
      ["a", "2026-10-18", "SEM_ENTREGA"],
    ]);
  });

  it("hoje escalado sem entrega e dias futuros não são divergência", () => {
    expect(
      divergenciasDaEscala(
        [
          { motoboyId: "a", dataReferencia: hoje, situacao: "TRABALHO" },
          { motoboyId: "a", dataReferencia: d("2026-10-22"), situacao: "TRABALHO" },
        ],
        [],
        hoje,
      ),
    ).toEqual([]);
  });
});
