"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { PendingButton } from "@/components/ui/pending-button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

import { criarSolicitacao } from "./actions";
import { criarSolicitacaoCorrecaoLojaLocalSchema } from "./schemas";

export type LojaOption = { id: string; nome: string };
export type LocalEntregaOption = { id: string; nome: string };

const MANTER_ATUAL = "__manter__";

type FormValues = { lojaNovaId: string; localEntregaNovoId: string; motivo: string };

const DEFAULT_VALUES: FormValues = {
  lojaNovaId: MANTER_ATUAL,
  localEntregaNovoId: MANTER_ATUAL,
  motivo: "",
};

const schema = criarSolicitacaoCorrecaoLojaLocalSchema.omit({ tipo: true, registroId: true });

export function FormularioCorrecaoLojaLocal({
  registroId,
  lojas,
  locais,
  onEnviado,
}: {
  registroId: string;
  lojas: LojaOption[];
  locais: LocalEntregaOption[];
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
      tipo: "CORRECAO_LOJA_LOCAL",
      registroId,
      lojaNovaId: values.lojaNovaId === MANTER_ATUAL ? "" : values.lojaNovaId,
      localEntregaNovoId:
        values.localEntregaNovoId === MANTER_ATUAL ? "" : values.localEntregaNovoId,
      motivo: values.motivo,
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
        <Field data-invalid={!!errors.lojaNovaId}>
          <FieldLabel htmlFor="correcao-loja-nova">Loja nova</FieldLabel>
          <Controller
            control={form.control}
            name="lojaNovaId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="correcao-loja-nova" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={MANTER_ATUAL}>Manter a loja atual</SelectItem>
                  {lojas.map((loja) => (
                    <SelectItem key={loja.id} value={loja.id}>
                      {loja.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <FieldError errors={[errors.lojaNovaId]} />
        </Field>

        <Field data-invalid={!!errors.localEntregaNovoId}>
          <FieldLabel htmlFor="correcao-local-novo">Local de entrega novo</FieldLabel>
          <Controller
            control={form.control}
            name="localEntregaNovoId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="correcao-local-novo" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={MANTER_ATUAL}>Manter o local atual</SelectItem>
                  {locais.map((local) => (
                    <SelectItem key={local.id} value={local.id}>
                      {local.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <FieldError errors={[errors.localEntregaNovoId]} />
        </Field>

        <Field data-invalid={!!errors.motivo}>
          <FieldLabel htmlFor="correcao-loja-local-motivo">Motivo</FieldLabel>
          <Textarea
            id="correcao-loja-local-motivo"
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
