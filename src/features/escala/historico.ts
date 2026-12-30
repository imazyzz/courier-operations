import type { SituacaoEscala } from "../../../generated/client";
import { estadoDoDia, resumoDoPeriodo, type EstadoDoDia, type ResumoDoPeriodo } from "./escala";

const DIA_MS = 24 * 60 * 60 * 1000;

export type EscalaDoHistorico = {
  dataReferencia: Date;
  situacao: SituacaoEscala;
  lojaNome: string | null;
};

export type RegistroDoHistorico = { dataReferencia: Date; quantidade: number };

export type DiaDoHistorico = {
  data: Date;
  situacao: SituacaoEscala | null;
  lojaNome: string | null;
  entregas: number;
  estado: EstadoDoDia;
  ehPassado: boolean;
};

export type HistoricoDoPeriodo = {
  dias: DiaDoHistorico[];
  resumo: ResumoDoPeriodo & { entregas: number };
};

/**
 * Histórico de um motoboy no período `[de, ate]` (datas de meia noite UTC,
 * spec 0010), do dia mais recente para o mais antigo. Lista todo dia até
 * `hoje` (para "sem escala" contar certo) e, depois de hoje, só dias com
 * escala ou entrega.
 */
export function historicoDoPeriodo(
  de: Date,
  ate: Date,
  hoje: Date,
  escalas: EscalaDoHistorico[],
  registros: RegistroDoHistorico[],
): HistoricoDoPeriodo {
  const escalaPorDia = new Map(escalas.map((escala) => [escala.dataReferencia.getTime(), escala]));
  const entregasPorDia = new Map<number, number>();
  for (const registro of registros) {
    const dia = registro.dataReferencia.getTime();
    entregasPorDia.set(dia, (entregasPorDia.get(dia) ?? 0) + registro.quantidade);
  }

  const dias: DiaDoHistorico[] = [];
  for (let dia = ate.getTime(); dia >= de.getTime(); dia -= DIA_MS) {
    const escala = escalaPorDia.get(dia);
    const entregas = entregasPorDia.get(dia) ?? 0;
    if (dia > hoje.getTime() && !escala && entregas === 0) continue;

    const ehPassado = dia < hoje.getTime();
    const situacao = escala?.situacao ?? null;
    dias.push({
      data: new Date(dia),
      situacao,
      lojaNome: escala?.lojaNome ?? null,
      entregas,
      estado: estadoDoDia(situacao, entregas, ehPassado),
      ehPassado,
    });
  }

  return {
    dias,
    resumo: {
      // Dias futuros (folga já lançada, escalado) não contam no resumo.
      ...resumoDoPeriodo(
        dias.filter((dia) => dia.data.getTime() <= hoje.getTime()).map((dia) => dia.estado),
      ),
      entregas: dias.reduce((soma, dia) => soma + dia.entregas, 0),
    },
  };
}
