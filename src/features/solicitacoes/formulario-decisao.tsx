"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { PendingButton } from "@/components/ui/pending-button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

import { aprovarSolicitacao, rejeitarSolicitacao } from "./actions";

type FormValues = { respostaAdmin: string };

const DEFAULT_VALUES: FormValues = { respostaAdmin: "" };

export function FormularioDecisao({
  solicitacaoId,
  acao,
  onDecidido,
}: {
  solicitacaoId: string;
  acao: "aprovar" | "rejeitar";
  onDecidido: () => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<FormValues>({ defaultValues: DEFAULT_VALUES });

  const errors = form.formState.errors;

  async function onSubmit(values: FormValues) {
    setFormError(null);

    if (acao === "rejeitar" && values.respostaAdmin.trim().length < 5) {
      form.setError("respostaAdmin", {
        message: "Informe o motivo da rejeição (mínimo 5 caracteres).",
      });
      return;
    }

    const decidir = acao === "aprovar" ? aprovarSolicitacao : rejeitarSolicitacao;
    const result = await decidir({ solicitacaoId, ...values });

    if (!result.ok) {
      setFormError(result.error);
      return;
    }

    toast.success(acao === "aprovar" ? "Solicitação aprovada." : "Solicitação rejeitada.");
    form.reset(DEFAULT_VALUES);
    onDecidido();
  }

  return (
    <form onSubmit={(event) => void form.handleSubmit(onSubmit)(event)} noValidate>
      <FieldGroup>
        <Field data-invalid={!!errors.respostaAdmin}>
          <FieldLabel htmlFor={`resposta-admin-${acao}-${solicitacaoId}`}>
            {acao === "aprovar" ? "Nota para o motoboy (opcional)" : "Motivo da rejeição"}
          </FieldLabel>
          <Textarea
            id={`resposta-admin-${acao}-${solicitacaoId}`}
            aria-invalid={!!errors.respostaAdmin}
            {...form.register("respostaAdmin")}
          />
          <FieldError errors={[errors.respostaAdmin]} />
        </Field>

        {formError && (
          <p role="alert" className="text-sm font-normal text-destructive">
            {formError}
          </p>
        )}
      </FieldGroup>

      <PendingButton
        type="submit"
        variant={acao === "aprovar" ? "default" : "destructive"}
        className="mt-4 w-full"
        pending={form.formState.isSubmitting}
        pendingLabel="Enviando..."
      >
        {acao === "aprovar" ? "Confirmar aprovação" : "Confirmar rejeição"}
      </PendingButton>
    </form>
  );
}
