const CREDENCIAIS_INVALIDAS = "E-mail ou senha incorretos.";
const MUITAS_TENTATIVAS = "Muitas tentativas. Aguarde um minuto e tente de novo.";
const SEM_CONEXAO = "Não foi possível entrar. Verifique sua conexão.";
const NAVEGADOR_NAO_VERIFICADO =
  "Não foi possível verificar seu navegador. Recarregue a página e tente de novo.";

/** `code` do 403 que a rota de login devolve quando o BotID classifica a requisição como bot. */
export const BOT_DETECTADO = "BOT_DETECTED";

/**
 * Mensagem do login a partir do erro do Better Auth. Credencial inválida e
 * motoboy inativo continuam com a mesma mensagem genérica (não revela qual
 * conta existe); só o rate limit, o BotID e a falta de resposta ganham texto
 * próprio. O BotID usa `code` porque o 403 sozinho é também o motoboy inativo.
 */
export function mensagemErroLogin(erro: { status?: number; code?: string } | null): string {
  if (!erro || !erro.status) return SEM_CONEXAO;
  if (erro.status === 429) return MUITAS_TENTATIVAS;
  if (erro.status === 403 && erro.code === BOT_DETECTADO) return NAVEGADOR_NAO_VERIFICADO;
  return CREDENCIAIS_INVALIDAS;
}
