import { toZonedTime } from "date-fns-tz";

const FUSO_BRASILIA = "America/Sao_Paulo";

/**
 * O dia calendário atual em América/São Paulo, como o instante UTC de meia
 * noite desse dia (o valor que `dataReferencia` grava e compara, `@db.Date`
 * no schema). Nunca assume o relógio do servidor como já local: converte
 * explicitamente via `date-fns-tz`, mesmo o fuso sendo fixo (sem horário de
 * verão desde 2019), para que escrita e leitura usem sempre a mesma fonte
 * (spec 0006).
 */
export function dataReferenciaDeHoje(agora: Date = new Date()): Date {
  // `toZonedTime` grava o horário de São Paulo usando setters LOCAIS
  // (`setFullYear`/`setHours`), então a leitura tem que usar os getters
  // locais correspondentes, nunca os `getUTC*` (que reintroduziriam o fuso
  // do próprio processo, o exato bug de "um dia a mais ou a menos" que essa
  // conversão existe para evitar).
  const local = toZonedTime(agora, FUSO_BRASILIA);
  return new Date(Date.UTC(local.getFullYear(), local.getMonth(), local.getDate()));
}

export function ehDataReferenciaDeHoje(dataReferencia: Date, agora: Date = new Date()): boolean {
  return dataReferencia.getTime() === dataReferenciaDeHoje(agora).getTime();
}

/**
 * O primeiro dia do mês calendário atual em América/São Paulo, no mesmo
 * formato UTC de meia noite que `dataReferenciaDeHoje` (comparável direto
 * com a coluna `dataReferencia`). Usado como início padrão dos filtros de
 * período do painel do admin.
 */
export function primeiroDiaDoMesAtual(agora: Date = new Date()): Date {
  const local = toZonedTime(agora, FUSO_BRASILIA);
  return new Date(Date.UTC(local.getFullYear(), local.getMonth(), 1));
}

/**
 * Primeiro e último dia do mês de uma `dataReferencia` já resolvida (meia
 * noite UTC representando um dia calendário de São Paulo). Usa getters UTC,
 * não locais: `referencia` já carrega os campos de ano/mês/dia corretos nos
 * seus componentes UTC, então extrair o mês por aí não reintroduz o fuso do
 * processo.
 */
export function primeiroDiaDoMes(referencia: Date): Date {
  return new Date(Date.UTC(referencia.getUTCFullYear(), referencia.getUTCMonth(), 1));
}

export function ultimoDiaDoMes(referencia: Date): Date {
  return new Date(Date.UTC(referencia.getUTCFullYear(), referencia.getUTCMonth() + 1, 0));
}

/**
 * O primeiro dia do mês calendário anterior ao atual, em América/São Paulo,
 * no mesmo formato UTC de meia noite. Usado para limitar quão antigo um
 * "registro esquecido" pode ser (spec 0007, AC-4): nunca mais antigo que o
 * mês passado, para não reabrir faturamento já fechado há mais tempo.
 */
export function primeiroDiaDoMesAnterior(agora: Date = new Date()): Date {
  const inicioMesAtual = primeiroDiaDoMesAtual(agora);
  return new Date(Date.UTC(inicioMesAtual.getUTCFullYear(), inicioMesAtual.getUTCMonth() - 1, 1));
}

/**
 * Verdadeiro quando `data` cai dentro do mês calendário atual ou do mês
 * anterior (América/São Paulo). Não checa sozinho se `data` é hoje ou uma
 * data futura, isso fica a cargo de quem chama (spec 0007, AC-4).
 */
export function dentroDoMesAtualOuAnterior(data: Date, agora: Date = new Date()): boolean {
  return data.getTime() >= primeiroDiaDoMesAnterior(agora).getTime();
}

/**
 * A segunda-feira da semana de uma `dataReferencia` já resolvida (meia noite
 * UTC). Getters UTC pelo mesmo motivo de `primeiroDiaDoMes`; não usa
 * `startOfWeek` do date-fns, que lê getters locais e erraria o dia num
 * processo fora de UTC (spec 0010).
 */
export function inicioDaSemana(referencia: Date): Date {
  const diasDesdeSegunda = (referencia.getUTCDay() + 6) % 7;
  return new Date(
    Date.UTC(
      referencia.getUTCFullYear(),
      referencia.getUTCMonth(),
      referencia.getUTCDate() - diasDesdeSegunda,
    ),
  );
}

/** `referencia` deslocada `dias` dias de calendário (negativo volta). */
export function somarDias(referencia: Date, dias: number): Date {
  return new Date(
    Date.UTC(referencia.getUTCFullYear(), referencia.getUTCMonth(), referencia.getUTCDate() + dias),
  );
}

/** Os 7 dias (segunda a domingo) da semana que começa em `segunda`. */
export function diasDaSemana(segunda: Date): Date[] {
  return Array.from({ length: 7 }, (_, i) => somarDias(segunda, i));
}
