import { describe, expect, it } from "vitest";

import { cabecalhosDeIp } from "./auth-ip";

describe("cabecalhosDeIp", () => {
  it("em produção confia só no header definido pela borda da Vercel", () => {
    expect(cabecalhosDeIp("production")).toEqual(["x-vercel-forwarded-for"]);
  });

  it("em desenvolvimento também lê x-forwarded-for, preenchido pelo next dev", () => {
    expect(cabecalhosDeIp("development")).toEqual(["x-vercel-forwarded-for", "x-forwarded-for"]);
  });

  it("sem NODE_ENV ou com valor desconhecido fica no modo estrito de produção", () => {
    expect(cabecalhosDeIp(undefined)).toEqual(["x-vercel-forwarded-for"]);
    expect(cabecalhosDeIp("test")).toEqual(["x-vercel-forwarded-for"]);
  });
});
