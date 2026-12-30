import { z } from "zod";

import type { StatusMotoboy } from "../../../generated/client";

/** Escolha de uma pessoa num dia: id da loja, folga, ou `null` ("Não definido", apaga a linha). */
export const FOLGA = "FOLGA";

export const MAX_ITENS_POR_DIA = 200;

// `yyyy-mm-dd` de um dia que existe (rejeita 2026-02-31, que `new Date` rolaria para março).
const dataSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.")
  .refine((valor) => {
    const data = new Date(`${valor}T00:00:00.000Z`);
    return !Number.isNaN(data.getTime()) && data.toISOString().startsWith(valor);
  }, "Data inválida.");

// `id` do motoboy ou do funcionário, conforme a action (spec 0012).
const itemSchema = z.object({
  id: z.string().min(1),
  escolha: z.string().min(1).nullable(),
});

export const salvarEscalaDoDiaSchema = z.object({
  data: dataSchema,
  itens: z
    .array(itemSchema)
    .max(MAX_ITENS_POR_DIA, "Pessoas demais em um dia.")
    .refine(
      (itens) => new Set(itens.map((item) => item.id)).size === itens.length,
      "Pessoa repetida na escala do dia.",
    ),
});

export type SalvarEscalaDoDiaInput = z.infer<typeof salvarEscalaDoDiaSchema>;

export const copiarSemanaAnteriorSchema = z.object({ semana: dataSchema });

/** Motoboy com as lojas associadas (`MotoboyLoja`), como o servidor carrega para validar. */
export type MotoboyParaValidar = {
  id: string;
  nome: string;
  status: StatusMotoboy;
  cidadeId: string;
  lojas: { id: string; ativa: boolean; cidadeId: string }[];
};

/** Lojas ativas de todas as cidades: id da loja -> id da cidade. */
export type LojasAtivas = ReadonlyMap<string, string>;

/**
 * Mensagem de erro se `escolha` não é válida para o motoboy (AC-3): motoboy
 * precisa existir e estar ATIVO; loja precisa ser dele, ativa e da cidade
 * dele, ou qualquer loja ativa de outra cidade (empréstimo do dia, spec
 * 0011). `null` (não definido) e folga só exigem o motoboy válido.
 */
export function erroDeEscolha(
  motoboy: MotoboyParaValidar | undefined,
  escolha: string | null,
  lojasAtivas: LojasAtivas,
): string | null {
  if (!motoboy) return "Motoboy não encontrado.";
  if (motoboy.status !== "ATIVO") return `${motoboy.nome} está inativo.`;
  if (escolha === null || escolha === FOLGA) return null;

  const loja = motoboy.lojas.find((item) => item.id === escolha);
  if (loja?.ativa && loja.cidadeId === motoboy.cidadeId) return null;

  const cidadeDaLoja = lojasAtivas.get(escolha);
  if (cidadeDaLoja && cidadeDaLoja !== motoboy.cidadeId) return null;

  return `Loja inválida para ${motoboy.nome}.`;
}

export type LinhaDeEscalaGravada = {
  motoboyId: string;
  dataReferencia: Date;
  situacao: "TRABALHO" | "FOLGA";
  lojaId: string | null;
};

const SETE_DIAS_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Linhas da semana anterior deslocadas 7 dias, só para motoboy/dia ainda sem
 * linha na semana alvo (AC-4) e cuja escolha ainda é válida (motoboy ATIVO,
 * loja ainda válida em `erroDeEscolha`); as demais são puladas em silêncio.
 */
export function linhasParaCopiar(
  semanaAnterior: LinhaDeEscalaGravada[],
  jaDefinidasNaSemana: { motoboyId: string; dataReferencia: Date }[],
  motoboys: MotoboyParaValidar[],
  lojasAtivas: LojasAtivas,
): LinhaDeEscalaGravada[] {
  const chave = (motoboyId: string, data: Date) => `${motoboyId}|${data.getTime()}`;
  const ocupadas = new Set(
    jaDefinidasNaSemana.map((linha) => chave(linha.motoboyId, linha.dataReferencia)),
  );
  const porId = new Map(motoboys.map((motoboy) => [motoboy.id, motoboy]));

  return semanaAnterior.flatMap((linha) => {
    const dataReferencia = new Date(linha.dataReferencia.getTime() + SETE_DIAS_MS);
    const escolha = linha.situacao === "FOLGA" ? FOLGA : linha.lojaId;
    if (ocupadas.has(chave(linha.motoboyId, dataReferencia))) return [];
    if (escolha === null || erroDeEscolha(porId.get(linha.motoboyId), escolha, lojasAtivas))
      return [];
    return [{ ...linha, dataReferencia }];
  });
}
