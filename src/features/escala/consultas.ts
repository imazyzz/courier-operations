import { prisma } from "@/lib/prisma";
import { agruparEscalaDoDia, type EscalaDoDiaAgrupada } from "./escala";

/**
 * Escala de um dia dos motoboys ATIVO, opcionalmente só de uma cidade (visão
 * do motoboy: nunca mostra outra cidade). Só nome e loja, sem valores. Com
 * `cidadeId`, entra também quem veio de outra cidade escalado numa loja
 * desta naquele dia (spec 0011); loja de fora da cidade do motoboy leva o
 * nome da cidade.
 */
export async function buscarEscalaDoDia(
  dataReferencia: Date,
  cidadeId?: string,
): Promise<EscalaDoDiaAgrupada> {
  const filtroMotoboy = {
    status: "ATIVO" as const,
    ...(cidadeId
      ? { OR: [{ cidadeId }, { escalas: { some: { dataReferencia, loja: { cidadeId } } } }] }
      : {}),
  };
  const [motoboys, linhas] = await Promise.all([
    prisma.motoboy.findMany({
      where: filtroMotoboy,
      select: { id: true, nome: true },
    }),
    prisma.escalaDia.findMany({
      where: { dataReferencia, motoboy: filtroMotoboy },
      select: {
        motoboyId: true,
        situacao: true,
        motoboy: { select: { cidadeId: true } },
        loja: { select: { nome: true, cidadeId: true, cidade: { select: { nome: true } } } },
      },
    }),
  ]);

  return agruparEscalaDoDia(
    motoboys,
    linhas.map((linha) => ({
      motoboyId: linha.motoboyId,
      situacao: linha.situacao,
      lojaNome: !linha.loja
        ? null
        : linha.loja.cidadeId === linha.motoboy.cidadeId
          ? linha.loja.nome
          : `${linha.loja.nome} (${linha.loja.cidade.nome})`,
    })),
  );
}
