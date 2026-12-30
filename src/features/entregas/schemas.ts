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

export const criarRegistroSchema = z.object({
  lojaId: z.string().min(1, "Selecione a loja."),
  localEntregaId: z.string().min(1, "Selecione o local de entrega."),
  quantidade: quantidadeSchema,
});

export type CriarRegistroInput = z.infer<typeof criarRegistroSchema>;

export const atualizarQuantidadeRegistroSchema = z.object({
  registroId: z.string().min(1),
  quantidade: quantidadeSchema,
});

export type AtualizarQuantidadeRegistroInput = z.infer<typeof atualizarQuantidadeRegistroSchema>;
