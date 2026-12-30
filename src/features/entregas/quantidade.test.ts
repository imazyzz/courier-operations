import { describe, expect, it } from "vitest";

import { passoQuantidade } from "./quantidade";

describe("passoQuantidade", () => {
  it("soma e subtrai a partir do texto digitado", () => {
    expect(passoQuantidade("5", 1)).toBe("6");
    expect(passoQuantidade("25", -1)).toBe("24");
  });

  it("campo vazio (apagado para digitar) volta para 1 ao usar os botões", () => {
    expect(passoQuantidade("", 1)).toBe("1");
    expect(passoQuantidade("", -1)).toBe("1");
  });

  it("respeita os limites 1 e 200", () => {
    expect(passoQuantidade("1", -1)).toBe("1");
    expect(passoQuantidade("200", 1)).toBe("200");
    expect(passoQuantidade("350", -1)).toBe("200");
  });
});
