const DIA_MS = 24 * 60 * 60 * 1000;

/**
 * Intervalo de mesma duração imediatamente antes de [de, ate] (datas de
 * referência: meia-noite UTC de cada dia, inclusivas).
 */
export function periodoAnterior(de: Date, ate: Date): { de: Date; ate: Date } {
  const dias = Math.round((ate.getTime() - de.getTime()) / DIA_MS) + 1;
  const ateAnterior = new Date(de.getTime() - DIA_MS);
  return { de: new Date(ateAnterior.getTime() - (dias - 1) * DIA_MS), ate: ateAnterior };
}

/** Variação % arredondada; `null` sem base de comparação (anterior = 0). */
export function variacaoPercentual(atual: number, anterior: number): number | null {
  if (anterior === 0) return null;
  return Math.round(((atual - anterior) / anterior) * 100);
}

export type AtalhoPeriodo = { rotulo: string; de: Date; ate: Date };

/** Atalhos do painel, todos terminando em `hoje` (data de referência de São Paulo). */
export function atalhosDePeriodo(hoje: Date): AtalhoPeriodo[] {
  const primeiroDoMes = new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth(), 1));
  return [
    { rotulo: "Hoje", de: hoje, ate: hoje },
    { rotulo: "7 dias", de: new Date(hoje.getTime() - 6 * DIA_MS), ate: hoje },
    { rotulo: "Mês", de: primeiroDoMes, ate: hoje },
  ];
}
