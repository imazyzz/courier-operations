import { dataDeInputParaReferencia, dataReferenciaParaInput } from "@/features/faturamento/filtros";
import { primeiroDiaDoMes } from "@/lib/data-referencia";

export type SearchParamsCru = Record<string, string | string[] | undefined>;

export type FiltroHistorico = {
  mesReferencia: Date;
  diaSelecionado: Date;
};

function primeiroValor(valor: string | string[] | undefined): string | undefined {
  return Array.isArray(valor) ? valor[0] : valor;
}

/** Converte `yyyy-mm` (o parâmetro `mes` na URL) para o primeiro dia desse mês, meia noite UTC. */
function mesDeInputParaReferencia(valor: string): Date | null {
  if (!/^\d{4}-\d{2}$/.test(valor)) {
    return null;
  }

  const data = new Date(`${valor}-01T00:00:00.000Z`);
  return Number.isNaN(data.getTime()) ? null : data;
}

export function mesReferenciaParaInput(data: Date): string {
  return dataReferenciaParaInput(data).slice(0, 7);
}

/**
 * O dia selecionado nunca passa de hoje (não existe faturamento futuro), e o
 * mês exibido segue o dia selecionado quando a URL não veio com `mes`
 * próprio (ex.: link direto para um dia específico).
 */
export function parsearFiltroHistorico(searchParams: SearchParamsCru, hoje: Date): FiltroHistorico {
  const diaInformado = primeiroValor(searchParams.data);
  const mesInformado = primeiroValor(searchParams.mes);

  const diaBruto = diaInformado ? dataDeInputParaReferencia(diaInformado) : null;
  const diaSelecionado = diaBruto && diaBruto.getTime() <= hoje.getTime() ? diaBruto : hoje;

  const mesReferencia =
    (mesInformado ? mesDeInputParaReferencia(mesInformado) : null) ??
    primeiroDiaDoMes(diaSelecionado);

  return { mesReferencia, diaSelecionado };
}
