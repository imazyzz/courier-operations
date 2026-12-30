import { describe, expect, it } from "vitest";

import { podeEditarEscala } from "./papeis";

describe("podeEditarEscala", () => {
  it("admin e funcionário responsável editam; os demais não", () => {
    expect(podeEditarEscala({ role: "ADMIN" })).toBe(true);
    expect(podeEditarEscala({ role: "FUNCIONARIO", funcionario: { podeEditarEscala: true } })).toBe(
      true,
    );
    expect(
      podeEditarEscala({ role: "FUNCIONARIO", funcionario: { podeEditarEscala: false } }),
    ).toBe(false);
    expect(podeEditarEscala({ role: "MOTOBOY", funcionario: null })).toBe(false);
  });
});
