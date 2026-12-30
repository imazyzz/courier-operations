import { z } from "zod";

const quantidadeSchema = z
  .string()
  .trim()
  .min(1, "Informe a quantidade.")
  .refine((valor) => /^\d+$/.test(valor), "Quantidade deve ser um número inteiro.")
  .refine(
    (valor) => Number(valor) >= 1 && Number(valor) <= 200,
    "Quantidade deve ser entre 1 e 200.",
  );

const motivoSchema = z
  .string()
  .trim()
  .min(5, "O motivo precisa ter pelo menos 5 caracteres.")
  .max(500, "O motivo pode ter no máximo 500 caracteres.");

const dataReferenciaAlvoSchema = z
  .string()
  .trim()
  .refine((valor) => /^\d{4}-\d{2}-\d{2}$/.test(valor), "Informe uma data válida.");

export const criarSolicitacaoCorrecaoQuantidadeSchema = z.object({
  tipo: z.literal("CORRECAO_QUANTIDADE"),
  registroId: z.string().min(1, "Selecione o registro."),
  quantidadeNova: quantidadeSchema,
  motivo: motivoSchema,
});

export const criarSolicitacaoCorrecaoLojaLocalSchema = z.object({
  tipo: z.literal("CORRECAO_LOJA_LOCAL"),
  registroId: z.string().min(1, "Selecione o registro."),
  lojaNovaId: z.string().trim(),
  localEntregaNovoId: z.string().trim(),
  motivo: motivoSchema,
});

export const criarSolicitacaoExclusaoSchema = z.object({
  tipo: z.literal("EXCLUSAO"),
  registroId: z.string().min(1, "Selecione o registro."),
  motivo: motivoSchema,
});

export const criarSolicitacaoRegistroEsquecidoSchema = z.object({
  tipo: z.literal("REGISTRO_ESQUECIDO"),
  dataReferenciaAlvo: dataReferenciaAlvoSchema,
  lojaId: z.string().min(1, "Selecione a loja."),
  localEntregaId: z.string().min(1, "Selecione o local de entrega."),
  quantidadeNova: quantidadeSchema,
  motivo: motivoSchema,
});

export const criarSolicitacaoSchema = z.discriminatedUnion("tipo", [
  criarSolicitacaoCorrecaoQuantidadeSchema,
  criarSolicitacaoCorrecaoLojaLocalSchema,
  criarSolicitacaoExclusaoSchema,
  criarSolicitacaoRegistroEsquecidoSchema,
]);

export type CriarSolicitacaoInput = z.infer<typeof criarSolicitacaoSchema>;

export const cancelarSolicitacaoSchema = z.object({
  solicitacaoId: z.string().min(1),
});

export type CancelarSolicitacaoInput = z.infer<typeof cancelarSolicitacaoSchema>;

export const aprovarSolicitacaoSchema = z.object({
  solicitacaoId: z.string().min(1),
  respostaAdmin: z
    .string()
    .trim()
    .max(500, "A resposta pode ter no máximo 500 caracteres.")
    .optional(),
});

export type AprovarSolicitacaoInput = z.infer<typeof aprovarSolicitacaoSchema>;

export const rejeitarSolicitacaoSchema = z.object({
  solicitacaoId: z.string().min(1),
  respostaAdmin: z
    .string()
    .trim()
    .min(5, "Informe o motivo da rejeição.")
    .max(500, "A resposta pode ter no máximo 500 caracteres."),
});

export type RejeitarSolicitacaoInput = z.infer<typeof rejeitarSolicitacaoSchema>;
