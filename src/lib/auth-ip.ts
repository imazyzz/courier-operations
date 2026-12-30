/**
 * Headers de onde o Better Auth tira o IP do rate limit. Em produção só vale
 * `x-vercel-forwarded-for`: a borda da Vercel o define e o cliente não o
 * forja (`x-forwarded-for` pode, e burlava o limite). Em `next dev` esse
 * header não existe e todos cairiam num balde só; lá o Next preenche
 * `x-forwarded-for` com o IP do socket, dando um balde por cliente. Forjar o
 * header em dev só serve para escapar do próprio limite, nunca afeta produção.
 */
export function cabecalhosDeIp(nodeEnv: string | undefined): string[] {
  return nodeEnv === "development"
    ? ["x-vercel-forwarded-for", "x-forwarded-for"]
    : ["x-vercel-forwarded-for"];
}
