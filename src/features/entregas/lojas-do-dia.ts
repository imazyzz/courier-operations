import type { Prisma } from "../../../generated/client";

/**
 * Lojas em que o motoboy pode registrar no dia: as ativas associadas a ele e
 * a loja ativa em que está escalado naquele dia, mesmo de outra cidade
 * (empréstimo do dia, spec 0011). O local vem sempre da cidade da loja.
 */
export function lojasDoMotoboyNoDia(
  motoboyId: string,
  dataReferencia: Date,
): Prisma.LojaWhereInput {
  return {
    ativa: true,
    OR: [
      { motoboys: { some: { motoboyId } } },
      { escalas: { some: { motoboyId, dataReferencia, situacao: "TRABALHO" } } },
    ],
  };
}
