import { z } from "zod";

const nomeSchema = z.string().trim().min(1, "Informe o nome do motoboy.");
const cidadeIdSchema = z.string().min(1, "Selecione a cidade.");
const emailSchema = z
  .string()
  .trim()
  .min(1, "Informe o e-mail.")
  .email("Informe um e-mail válido.");
const lojaIdsSchema = z.array(z.string());
// Mesmo mínimo de `emailAndPassword.minPasswordLength` em src/lib/auth.ts.
const SENHA_MINIMA = 6;
const SENHA_CURTA = `A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.`;

export const motoboyCreateSchema = z.object({
  nome: nomeSchema,
  cidadeId: cidadeIdSchema,
  email: emailSchema,
  password: z.string().min(SENHA_MINIMA, SENHA_CURTA),
  lojaIds: lojaIdsSchema,
});

export type MotoboyCreateInput = z.infer<typeof motoboyCreateSchema>;

export const motoboyUpdateSchema = z.object({
  motoboyId: z.string().min(1),
  nome: nomeSchema,
  cidadeId: cidadeIdSchema,
  email: emailSchema,
  // Vazio mantém a senha atual (AC-5); só valida o tamanho mínimo quando o
  // admin de fato informa uma nova senha.
  password: z
    .string()
    .trim()
    .refine((value) => value.length === 0 || value.length >= SENHA_MINIMA, SENHA_CURTA),
  lojaIds: lojaIdsSchema,
});

export type MotoboyUpdateInput = z.infer<typeof motoboyUpdateSchema>;
