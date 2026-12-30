import { z } from "zod";

export const cidadeSchema = z.object({
  nome: z.string().trim().min(1, "Informe o nome da cidade."),
});

export type CidadeInput = z.infer<typeof cidadeSchema>;

export const lojaSchema = z.object({
  nome: z.string().trim().min(1, "Informe o nome da loja."),
  cidadeId: z.string().min(1),
});

export type LojaInput = z.infer<typeof lojaSchema>;

export const localDeEntregaSchema = z.object({
  nome: z.string().trim().min(1, "Informe o nome do local de entrega."),
  cidadeId: z.string().min(1),
  valor: z
    .string()
    .trim()
    .min(1, "Informe o valor da comissão.")
    // Até 2 casas: `Decimal(10, 2)` arredondaria "0,001" para 0,00 em silêncio.
    .refine(
      (valor) => /^\d{1,8}([.,]\d{1,2})?$/.test(valor) && Number(valor.replace(",", ".")) > 0,
      "Informe um valor válido maior que zero, com até 2 casas decimais.",
    ),
});

export type LocalDeEntregaInput = z.infer<typeof localDeEntregaSchema>;
