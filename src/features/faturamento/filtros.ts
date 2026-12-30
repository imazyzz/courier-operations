import { dataReferenciaDeHoje, primeiroDiaDoMesAtual } from "@/lib/data-referencia";

export type SearchParamsCru = Record<string, string | string[] | undefined>;

export type FiltroPeriodo = {
  motoboyId?: string;
  de: Date;
  ate: Date;
};

function primeiroValor(valor: string | string[] | undefined): string | undefined {
  return Array.isArray(valor) ? valor[0] : valor;
}

/** Converte `yyyy-mm-dd` (valor de `<input type="date">`) para meia noite UTC, formato comparável com `dataReferencia`. */
export function dataDeInputParaReferencia(valor: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return null;
  }

  const data = new Date(`${valor}T00:00:00.000Z`);
  return Number.isNaN(data.getTime()) ? null : data;
}

/** Formata uma data de referência de volta para `yyyy-mm-dd`, o valor esperado por `<input type="date">`. */
export function dataReferenciaParaInput(data: Date): string {
  return data.toISOString().slice(0, 10);
}

export function parsearFiltroPeriodo(searchParams: SearchParamsCru): FiltroPeriodo {
  const deInformado = primeiroValor(searchParams.de);
  const ateInformado = primeiroValor(searchParams.ate);
  const motoboyId = primeiroValor(searchParams.motoboyId);

  const de =
    (deInformado ? dataDeInputParaReferencia(deInformado) : null) ?? primeiroDiaDoMesAtual();
  const ate =
    (ateInformado ? dataDeInputParaReferencia(ateInformado) : null) ?? dataReferenciaDeHoje();

  return {
    motoboyId: motoboyId && motoboyId !== "todos" ? motoboyId : undefined,
    de: de.getTime() <= ate.getTime() ? de : ate,
    ate,
  };
}

export const formatoMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export const formatoData = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" });
