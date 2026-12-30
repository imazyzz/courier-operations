import type { SituacaoEscala } from "../../../generated/client";
import { agruparEscalaDoDia, type EscalaDoDiaAgrupada } from "./escala";
import { FOLGA, type LojasAtivas } from "./schemas";

/** Escolha "trabalha na loja base" de um funcionário (spec 0012). */
export const TRABALHO = "TRABALHO";

export type FuncionarioParaValidar = { id: string; nome: string; ativo: boolean; lojaId: string };

/**
 * Mensagem de erro se `escolha` não é válida para o funcionário: precisa
 * existir e estar ativo; "Trabalho", folga e não definido sempre valem; uma
 * loja (outra unidade) precisa estar ativa, de qualquer cidade.
 */
export function erroDeEscolhaFuncionario(
  funcionario: FuncionarioParaValidar | undefined,
  escolha: string | null,
  lojasAtivas: LojasAtivas,
): string | null {
  if (!funcionario) return "Funcionário não encontrado.";
  if (!funcionario.ativo) return `${funcionario.nome} está inativo.`;
  if (escolha === null || escolha === FOLGA || escolha === TRABALHO) return null;
  if (escolha === funcionario.lojaId || lojasAtivas.has(escolha)) return null;
  return `Loja inválida para ${funcionario.nome}.`;
}

/** Escolha da grade para a linha gravada: a loja base vira `TRABALHO` sem loja. */
export function linhaDaEscolha(
  funcionario: FuncionarioParaValidar,
  escolha: string,
): { situacao: SituacaoEscala; lojaId: string | null } {
  if (escolha === FOLGA) return { situacao: "FOLGA", lojaId: null };
  if (escolha === TRABALHO || escolha === funcionario.lojaId) {
    return { situacao: "TRABALHO", lojaId: null };
  }
  return { situacao: "TRABALHO", lojaId: escolha };
}

/** Inverso de `linhaDaEscolha`, para preencher a grade. */
export function escolhaDaLinha(linha: { situacao: SituacaoEscala; lojaId: string | null }): string {
  if (linha.situacao === "FOLGA") return FOLGA;
  return linha.lojaId ?? TRABALHO;
}

export type LinhaDeFuncionarioGravada = {
  funcionarioId: string;
  dataReferencia: Date;
  situacao: SituacaoEscala;
  lojaId: string | null;
};

const SETE_DIAS_MS = 7 * 24 * 60 * 60 * 1000;

/** Mesma regra de `linhasParaCopiar` (spec 0010, AC-4), para funcionários. */
export function linhasDeFuncionarioParaCopiar(
  semanaAnterior: LinhaDeFuncionarioGravada[],
  jaDefinidasNaSemana: { funcionarioId: string; dataReferencia: Date }[],
  funcionarios: FuncionarioParaValidar[],
  lojasAtivas: LojasAtivas,
): LinhaDeFuncionarioGravada[] {
  const chave = (id: string, data: Date) => `${id}|${data.getTime()}`;
  const ocupadas = new Set(
    jaDefinidasNaSemana.map((linha) => chave(linha.funcionarioId, linha.dataReferencia)),
  );
  const porId = new Map(funcionarios.map((funcionario) => [funcionario.id, funcionario]));

  return semanaAnterior.flatMap((linha) => {
    const dataReferencia = new Date(linha.dataReferencia.getTime() + SETE_DIAS_MS);
    if (ocupadas.has(chave(linha.funcionarioId, dataReferencia))) return [];
    const erro = erroDeEscolhaFuncionario(
      porId.get(linha.funcionarioId),
      escolhaDaLinha(linha),
      lojasAtivas,
    );
    return erro ? [] : [{ ...linha, dataReferencia }];
  });
}

/**
 * Funcionários da loja num dia: quem é dela e não foi para outra unidade, e
 * quem veio de outra loja trabalhar nela (com "de <loja base>").
 */
export function funcionariosDaLojaNoDia(
  lojaId: string,
  funcionarios: { id: string; nome: string; lojaId: string; lojaNome: string }[],
  linhas: { funcionarioId: string; situacao: SituacaoEscala; lojaId: string | null }[],
): EscalaDoDiaAgrupada {
  const porFuncionario = new Map(linhas.map((linha) => [linha.funcionarioId, linha]));
  const daLoja = funcionarios.filter(
    (funcionario) => (porFuncionario.get(funcionario.id)?.lojaId ?? funcionario.lojaId) === lojaId,
  );

  return agruparEscalaDoDia(
    daLoja,
    daLoja.flatMap((funcionario) => {
      const linha = porFuncionario.get(funcionario.id);
      if (!linha) return [];
      return [
        {
          motoboyId: funcionario.id,
          situacao: linha.situacao,
          lojaNome: funcionario.lojaId === lojaId ? "" : `de ${funcionario.lojaNome}`,
        },
      ];
    }),
  );
}

/**
 * Motoboys da loja num dia: escalados nela (de qualquer cidade) e, entre os
 * associados a ela, os de folga. Associado escalado em outra loja fica de fora.
 */
export function motoboysDaLojaNoDia(
  lojaId: string,
  motoboys: { id: string; nome: string; lojaIds: string[] }[],
  linhas: { motoboyId: string; situacao: SituacaoEscala; lojaId: string | null }[],
): EscalaDoDiaAgrupada {
  const porMotoboy = new Map(linhas.map((linha) => [linha.motoboyId, linha]));
  const daLoja = motoboys.filter((motoboy) => {
    const linha = porMotoboy.get(motoboy.id);
    if (linha?.situacao === "TRABALHO") return linha.lojaId === lojaId;
    return motoboy.lojaIds.includes(lojaId);
  });

  return agruparEscalaDoDia(
    daLoja,
    daLoja.flatMap((motoboy) => {
      const linha = porMotoboy.get(motoboy.id);
      return linha ? [{ motoboyId: motoboy.id, situacao: linha.situacao, lojaNome: "" }] : [];
    }),
  );
}
