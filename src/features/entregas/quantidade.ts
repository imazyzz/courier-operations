export const QUANTIDADE_MIN = 1;
export const QUANTIDADE_MAX = 200;

/** Próximo valor dos botões −/+ a partir do texto do campo (que pode estar vazio). */
export function passoQuantidade(texto: string, delta: 1 | -1): string {
  const atual = Number.parseInt(texto, 10);
  if (Number.isNaN(atual)) return String(QUANTIDADE_MIN);
  return String(Math.min(QUANTIDADE_MAX, Math.max(QUANTIDADE_MIN, atual + delta)));
}
