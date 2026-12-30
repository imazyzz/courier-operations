import { describe, expect, it } from "vitest";

import { atalhosDePeriodo, periodoAnterior, variacaoPercentual } from "./metricas";

const d = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const iso = (data: Date) => data.toISOString().slice(0, 10);

describe("periodoAnterior", () => {
  it("devolve o intervalo de mesma duração que termina no dia anterior", () => {
    const anterior = periodoAnterior(d("2026-10-14"), d("2026-10-20"));
    expect([iso(anterior.de), iso(anterior.ate)]).toEqual(["2026-10-07", "2026-10-13"]);
  });

  it("compara um mês de 31 dias com os 31 dias anteriores", () => {
    const anterior = periodoAnterior(d("2026-10-01"), d("2026-10-31"));
    expect([iso(anterior.de), iso(anterior.ate)]).toEqual(["2026-08-31", "2026-09-30"]);
  });

  it("compara um único dia com o dia anterior", () => {
    const anterior = periodoAnterior(d("2026-10-20"), d("2026-10-20"));
    expect([iso(anterior.de), iso(anterior.ate)]).toEqual(["2026-10-19", "2026-10-19"]);
  });
});

describe("variacaoPercentual", () => {
  it("calcula a variação arredondada", () => {
    expect(variacaoPercentual(108, 100)).toBe(8);
    expect(variacaoPercentual(0, 10)).toBe(-100);
    expect(variacaoPercentual(2, 3)).toBe(-33);
  });

  it("devolve null quando não há base de comparação (anterior = 0)", () => {
    expect(variacaoPercentual(5, 0)).toBeNull();
    expect(variacaoPercentual(0, 0)).toBeNull();
  });
});

describe("atalhosDePeriodo", () => {
  it("gera Hoje, 7 dias e Mês terminando hoje", () => {
    const atalhos = atalhosDePeriodo(d("2026-10-20"));
    expect(atalhos.map((a) => [a.rotulo, iso(a.de), iso(a.ate)])).toEqual([
      ["Hoje", "2026-10-20", "2026-10-20"],
      ["7 dias", "2026-10-14", "2026-10-20"],
      ["Mês", "2026-10-01", "2026-10-20"],
    ]);
  });
});
