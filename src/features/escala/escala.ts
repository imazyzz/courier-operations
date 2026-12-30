import type { SituacaoEscala } from "../../../generated/client";

/**
 * Estado de um dia de um motoboy, sempre derivado (nunca gravado): cruza a
 * escala planejada com os registros de entrega do dia (spec 0010).
 */
export type EstadoDoDia =
  "TRABALHOU" | "ESCALADO" | "SEM_ENTREGA" | "FOLGA" | "TRABALHOU_NA_FOLGA" | "SEM_ESCALA";

/** `ehPassado`: o dia já terminou (anterior a hoje em São Paulo). */
export function estadoDoDia(
  situacao: SituacaoEscala | null,
  quantidadeDeEntregas: number,
  ehPassado: boolean,
): EstadoDoDia {
  const teveEntrega = quantidadeDeEntregas > 0;
  switch (situacao) {
    case "TRABALHO":
      if (teveEntrega) return "TRABALHOU";
      return ehPassado ? "SEM_ENTREGA" : "ESCALADO";
    case "FOLGA":
      return teveEntrega ? "TRABALHOU_NA_FOLGA" : "FOLGA";
    case null:
      return teveEntrega ? "TRABALHOU" : "SEM_ESCALA";
  }
}

export type ResumoDoPeriodo = {
  diasTrabalhados: number;
  folgas: number;
  semEscala: number;
  divergencias: number;
};

export function resumoDoPeriodo(estados: EstadoDoDia[]): ResumoDoPeriodo {
  const resumo: ResumoDoPeriodo = { diasTrabalhados: 0, folgas: 0, semEscala: 0, divergencias: 0 };
  for (const estado of estados) {
    if (estado === "TRABALHOU" || estado === "TRABALHOU_NA_FOLGA") resumo.diasTrabalhados++;
    if (estado === "FOLGA") resumo.folgas++;
    if (estado === "SEM_ESCALA") resumo.semEscala++;
    if (estado === "SEM_ENTREGA" || estado === "TRABALHOU_NA_FOLGA") resumo.divergencias++;
  }
  return resumo;
}

export type MotoboyDaEscala = { id: string; nome: string };
export type LinhaDeEscala = {
  motoboyId: string;
  situacao: SituacaoEscala;
  lojaNome: string | null;
};

export type EscalaDoDiaAgrupada = {
  trabalhando: { motoboyId: string; nome: string; lojaNome: string }[];
  folga: MotoboyDaEscala[];
  semEscala: MotoboyDaEscala[];
};

/**
 * Agrupa os motoboys em trabalhando (ordenado por loja, depois nome), folga
 * e sem escala. Linhas de motoboys fora de `motoboys` (ex.: inativos) são
 * ignoradas.
 */
export function agruparEscalaDoDia(
  motoboys: MotoboyDaEscala[],
  linhas: LinhaDeEscala[],
): EscalaDoDiaAgrupada {
  const porMotoboy = new Map(linhas.map((linha) => [linha.motoboyId, linha]));
  const porNome = (a: { nome: string }, b: { nome: string }) =>
    a.nome.localeCompare(b.nome, "pt-BR");
  const resultado: EscalaDoDiaAgrupada = { trabalhando: [], folga: [], semEscala: [] };

  for (const motoboy of [...motoboys].sort(porNome)) {
    const linha = porMotoboy.get(motoboy.id);
    if (!linha) {
      resultado.semEscala.push(motoboy);
    } else if (linha.situacao === "FOLGA") {
      resultado.folga.push(motoboy);
    } else {
      resultado.trabalhando.push({
        motoboyId: motoboy.id,
        nome: motoboy.nome,
        lojaNome: linha.lojaNome ?? "",
      });
    }
  }

  resultado.trabalhando.sort(
    (a, b) => a.lojaNome.localeCompare(b.lojaNome, "pt-BR") || porNome(a, b),
  );
  return resultado;
}

export type Divergencia = {
  motoboyId: string;
  dataReferencia: Date;
  estado: "SEM_ENTREGA" | "TRABALHOU_NA_FOLGA";
};

/**
 * Dias em que escala e entregas não batem (painel do admin): escalado sem
 * entrega em dia já encerrado, ou entrega em dia de folga. Mais recentes
 * primeiro. Dia sem escala nunca é divergência.
 */
export function divergenciasDaEscala(
  escalas: { motoboyId: string; dataReferencia: Date; situacao: SituacaoEscala }[],
  entregas: { motoboyId: string; dataReferencia: Date; quantidade: number }[],
  hoje: Date,
): Divergencia[] {
  const chave = (motoboyId: string, data: Date) => `${motoboyId}|${data.getTime()}`;
  const quantidadePorDia = new Map(
    entregas.map((linha) => [chave(linha.motoboyId, linha.dataReferencia), linha.quantidade]),
  );

  return escalas
    .filter((linha) => linha.dataReferencia.getTime() <= hoje.getTime())
    .flatMap((linha) => {
      const estado = estadoDoDia(
        linha.situacao,
        quantidadePorDia.get(chave(linha.motoboyId, linha.dataReferencia)) ?? 0,
        linha.dataReferencia.getTime() < hoje.getTime(),
      );
      return estado === "SEM_ENTREGA" || estado === "TRABALHOU_NA_FOLGA"
        ? [{ motoboyId: linha.motoboyId, dataReferencia: linha.dataReferencia, estado }]
        : [];
    })
    .sort((a, b) => b.dataReferencia.getTime() - a.dataReferencia.getTime());
}
