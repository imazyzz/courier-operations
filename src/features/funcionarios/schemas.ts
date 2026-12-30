import { z } from "zod";

const nomeSchema = z.string().trim().min(1, "Informe o nome do funcionário.");
const lojaIdSchema = z.string().min(1, "Selecione a loja.");
const emailSchema = z
  .string()
  .trim()
  .min(1, "Informe o e-mail.")
  .email("Informe um e-mail válido.");
// Mesmo mínimo de `emailAndPassword.minPasswordLength` em src/lib/auth.ts.
const SENHA_MINIMA = 6;
const SENHA_CURTA = `A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.`;

export const funcionarioCreateSchema = z.object({
  nome: nomeSchema,
  lojaId: lojaIdSchema,
  email: emailSchema,
  password: z.string().min(SENHA_MINIMA, SENHA_CURTA),
  podeEditarEscala: z.boolean(),
});

export type FuncionarioCreateInput = z.infer<typeof funcionarioCreateSchema>;

export const funcionarioUpdateSchema = z.object({
  funcionarioId: z.string().min(1),
  nome: nomeSchema,
  lojaId: lojaIdSchema,
  email: emailSchema,
  // Vazio mantém a senha atual; só valida o tamanho mínimo quando o admin de
  // fato informa uma nova senha.
  password: z
    .string()
    .trim()
    .refine((value) => value.length === 0 || value.length >= SENHA_MINIMA, SENHA_CURTA),
  podeEditarEscala: z.boolean(),
});

export type FuncionarioUpdateInput = z.infer<typeof funcionarioUpdateSchema>;
