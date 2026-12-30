import { describe, expect, it } from "vitest";

import { historicoDoPeriodo } from "./historico";

const d = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

describe("historicoDoPeriodo", () => {
  const escalas = [
    { dataReferencia: d("2026-10-01"), situacao: "TRABALHO" as const, lojaNome: "Centro" },
    { dataReferencia: d("2026-10-02"), situacao: "TRABALHO" as const, lojaNome: "Centro" },
    { dataReferencia: d("2026-10-03"), situacao: "FOLGA" as const, lojaNome: null },
    { dataReferencia: d("2026-10-05"), situacao: "TRABALHO" as const, lojaNome: "Norte" },
    { dataReferencia: d("2026-10-07"), situacao: "FOLGA" as const, lojaNome: null },
  ];
  const registros = [
    { dataReferencia: d("2026-10-01"), quantidade: 3 },
    { dataReferencia: d("2026-10-01"), quantidade: 2 },
    { dataReferencia: d("2026-10-03"), quantidade: 1 },
  ];

  const { dias, resumo } = historicoDoPeriodo(
    d("2026-10-01"),
    d("2026-10-08"),
    d("2026-10-05"),
    escalas,
    registros,
  );

  it("lista do mais recente ao mais antigo, pulando futuros sem escala nem entrega", () => {
    expect(dias.map((dia) => dia.data.toISOString().slice(0, 10))).toEqual([
      "2026-10-07",
      "2026-10-05",
      "2026-10-04",
      "2026-10-03",
      "2026-10-02",
      "2026-10-01",
    ]);
  });

  it("deriva o estado de cada dia e soma entregas do mesmo dia", () => {
    expect(dias.map((dia) => [dia.estado, dia.entregas, dia.ehPassado])).toEqual([
      ["FOLGA", 0, false],
      ["ESCALADO", 0, false],
      ["SEM_ESCALA", 0, true],
      ["TRABALHOU_NA_FOLGA", 1, true],
      ["SEM_ENTREGA", 0, true],
      ["TRABALHOU", 5, true],
    ]);
    expect(dias[1]?.lojaNome).toBe("Norte");
  });

  it("resume o período sem contar a folga futura (07/10)", () => {
    expect(resumo).toEqual({
      diasTrabalhados: 2,
      folgas: 0,
      semEscala: 1,
      divergencias: 2,
      entregas: 6,
    });
  });
});
