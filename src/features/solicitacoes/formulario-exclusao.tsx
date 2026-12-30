"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { PendingButton } from "@/components/ui/pending-button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

import { criarSolicitacao } from "./actions";
import { criarSolicitacaoExclusaoSchema } from "./schemas";

type FormValues = { motivo: string };

const DEFAULT_VALUES: FormValues = { motivo: "" };

const schema = criarSolicitacaoExclusaoSchema.omit({ tipo: true, registroId: true });

export function FormularioExclusao({
  registroId,
  onEnviado,
}: {
  registroId: string;
  onEnviado: () => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: DEFAULT_VALUES,
  });

  const errors = form.formState.errors;

  async function onSubmit(values: FormValues) {
    setFormError(null);

    const result = await criarSolicitacao({
      tipo: "EXCLUSAO",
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
        <Field data-invalid={!!errors.motivo}>
          <FieldLabel htmlFor="exclusao-motivo">Motivo da exclusão</FieldLabel>
          <Textarea
            id="exclusao-motivo"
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
        variant="destructive"
        className="mt-4 w-full"
        pending={form.formState.isSubmitting}
        pendingLabel="Enviando..."
      >
        Pedir exclusão
      </PendingButton>
    </form>
  );
}
