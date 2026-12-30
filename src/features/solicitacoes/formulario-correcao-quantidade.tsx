"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { PendingButton } from "@/components/ui/pending-button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { criarSolicitacao } from "./actions";
import { criarSolicitacaoCorrecaoQuantidadeSchema } from "./schemas";

type FormValues = { quantidadeNova: string; motivo: string };

const DEFAULT_VALUES: FormValues = { quantidadeNova: "", motivo: "" };

export function FormularioCorrecaoQuantidade({
  registroId,
  onEnviado,
}: {
  registroId: string;
  onEnviado: () => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(
      criarSolicitacaoCorrecaoQuantidadeSchema.omit({ tipo: true, registroId: true }),
    ),
    defaultValues: DEFAULT_VALUES,
  });

  const errors = form.formState.errors;

  async function onSubmit(values: FormValues) {
    setFormError(null);

    const result = await criarSolicitacao({
      tipo: "CORRECAO_QUANTIDADE",
      registroId,
      ...values,
    });

    if (!result.ok) {
      setFormError(result.error);
      return;
    }

    toast.success("Solicitação enviada.");
    form.reset(DEFAULT_VALUES);
    onEnviado();
  }

  return (
    <form onSubmit={(event) => void form.handleSubmit(onSubmit)(event)} noValidate>
      <FieldGroup>
        <Field data-invalid={!!errors.quantidadeNova}>
          <FieldLabel htmlFor="correcao-quantidade-nova">Quantidade correta</FieldLabel>
          <Input
            id="correcao-quantidade-nova"
            type="number"
            inputMode="numeric"
            min={1}
            max={200}
            autoComplete="off"
            aria-invalid={!!errors.quantidadeNova}
            {...form.register("quantidadeNova")}
          />
          <FieldError errors={[errors.quantidadeNova]} />
        </Field>

        <Field data-invalid={!!errors.motivo}>
          <FieldLabel htmlFor="correcao-quantidade-motivo">Motivo</FieldLabel>
          <Textarea
            id="correcao-quantidade-motivo"
            aria-invalid={!!errors.motivo}
            {...form.register("motivo")}
          />
          <FieldError errors={[errors.motivo]} />
        </Field>

        {formError && (
          <p role="alert" className="text-sm font-normal text-destructive">
            {formError}
          </p>
        )}
      </FieldGroup>

      <PendingButton
        type="submit"
        className="mt-4 w-full"
        pending={form.formState.isSubmitting}
        pendingLabel="Enviando..."
      >
        Enviar solicitação
      </PendingButton>
    </form>
  );
}
