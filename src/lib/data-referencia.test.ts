import { describe, expect, it } from "vitest";

import {
  dataReferenciaDeHoje,
  diasDaSemana,
  inicioDaSemana,
  primeiroDiaDoMesAnterior,
} from "./data-referencia";

describe("dataReferenciaDeHoje", () => {
  it("usa o dia de São Paulo, não o dia UTC (23h30 em SP = 02h30 UTC do dia seguinte)", () => {
    expect(dataReferenciaDeHoje(new Date("2026-10-21T02:30:00Z")).toISOString()).toBe(
      "2026-10-20T00:00:00.000Z",
    );
  });

  it("vira o dia à meia-noite de São Paulo", () => {
    expect(dataReferenciaDeHoje(new Date("2026-10-21T03:00:00Z")).toISOString()).toBe(
      "2026-10-21T00:00:00.000Z",
    );
  });
});

describe("primeiroDiaDoMesAnterior", () => {
  it("volta para dezembro do ano anterior em janeiro", () => {
    expect(primeiroDiaDoMesAnterior(new Date("2027-01-15T12:00:00Z")).toISOString()).toBe(
      "2026-12-01T00:00:00.000Z",
    );
  });
});

describe("inicioDaSemana", () => {
  it("domingo volta para a segunda anterior", () => {
    expect(inicioDaSemana(new Date("2026-10-25T00:00:00Z")).toISOString()).toBe(
      "2026-10-19T00:00:00.000Z",
    );
  });

  it("segunda é a própria segunda", () => {
    expect(inicioDaSemana(new Date("2026-10-19T00:00:00Z")).toISOString()).toBe(
      "2026-10-19T00:00:00.000Z",
    );
  });

  it("atravessa a virada de mês", () => {
    expect(inicioDaSemana(new Date("2026-11-01T00:00:00Z")).toISOString()).toBe(
      "2026-10-26T00:00:00.000Z",
    );
  });
});

describe("diasDaSemana", () => {
  it("devolve segunda a domingo", () => {
    const dias = diasDaSemana(new Date("2026-10-26T00:00:00Z")).map((d) =>
      d.toISOString().slice(0, 10),
    );
    expect(dias).toEqual([
      "2026-10-26",
      "2026-10-27",
      "2026-10-28",
      "2026-10-29",
      "2026-10-30",
      "2026-10-31",
      "2026-11-01",
    ]);
  });
});
