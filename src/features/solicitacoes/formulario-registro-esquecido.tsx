"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { PendingButton } from "@/components/ui/pending-button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { dataReferenciaParaInput } from "@/features/faturamento/filtros";
import { dataReferenciaDeHoje } from "@/lib/data-referencia";

import { criarSolicitacao } from "./actions";
import { criarSolicitacaoRegistroEsquecidoSchema } from "./schemas";

export type LojaOption = { id: string; nome: string };
export type LocalEntregaOption = { id: string; nome: string };

type FormValues = {
  dataReferenciaAlvo: string;
  lojaId: string;
  localEntregaId: string;
  quantidadeNova: string;
  motivo: string;
};

const schema = criarSolicitacaoRegistroEsquecidoSchema.omit({ tipo: true });

function valoresPadrao(): FormValues {
  return {
    dataReferenciaAlvo: dataReferenciaParaInput(dataReferenciaDeHoje()),
    lojaId: "",
    localEntregaId: "",
    quantidadeNova: "",
    motivo: "",
  };
}

export function FormularioRegistroEsquecido({
  lojas,
  locais,
  onEnviado,
}: {
  lojas: LojaOption[];
  locais: LocalEntregaOption[];
  onEnviado: () => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: valoresPadrao(),
  });

  const errors = form.formState.errors;
  const maximo = dataReferenciaParaInput(dataReferenciaDeHoje());

  async function onSubmit(values: FormValues) {
    setFormError(null);

    const result = await criarSolicitacao({ tipo: "REGISTRO_ESQUECIDO", ...values });

    if (!result.ok) {
      setFormError(result.error);
      return;
    }

    toast.success("Solicitação enviada.");
    form.reset(valoresPadrao());
    onEnviado();
  }

  return (
    <form onSubmit={(event) => void form.handleSubmit(onSubmit)(event)} noValidate>
      <FieldGroup>
        <Field data-invalid={!!errors.dataReferenciaAlvo}>
          <FieldLabel htmlFor="registro-esquecido-data">Dia da entrega</FieldLabel>
          <Input
            id="registro-esquecido-data"
            type="date"
            max={maximo}
            aria-invalid={!!errors.dataReferenciaAlvo}
            {...form.register("dataReferenciaAlvo")}
          />
          <FieldError errors={[errors.dataReferenciaAlvo]} />
        </Field>

        <Field data-invalid={!!errors.lojaId}>
          <FieldLabel htmlFor="registro-esquecido-loja">Loja</FieldLabel>
          <Controller
            control={form.control}
            name="lojaId"
            render={({ field }) => (
              <Select value={field.value || null} onValueChange={(v) => field.onChange(v ?? "")}>
                <SelectTrigger id="registro-esquecido-loja" className="w-full">
                  <SelectValue placeholder="Selecione a loja" />
                </SelectTrigger>
                <SelectContent>
                  {lojas.map((loja) => (
                    <SelectItem key={loja.id} value={loja.id}>
                      {loja.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <FieldError errors={[errors.lojaId]} />
        </Field>

        <Field data-invalid={!!errors.localEntregaId}>
          <FieldLabel htmlFor="registro-esquecido-local">Local de entrega</FieldLabel>
          <Controller
            control={form.control}
            name="localEntregaId"
            render={({ field }) => (
              <Select value={field.value || null} onValueChange={(v) => field.onChange(v ?? "")}>
                <SelectTrigger id="registro-esquecido-local" className="w-full">
                  <SelectValue placeholder="Selecione o local de entrega" />
                </SelectTrigger>
                <SelectContent>
                  {locais.map((local) => (
                    <SelectItem key={local.id} value={local.id}>
                      {local.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <FieldError errors={[errors.localEntregaId]} />
        </Field>

        <Field data-invalid={!!errors.quantidadeNova}>
          <FieldLabel htmlFor="registro-esquecido-quantidade">Quantidade</FieldLabel>
          <Input
            id="registro-esquecido-quantidade"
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
          <FieldLabel htmlFor="registro-esquecido-motivo">Motivo</FieldLabel>
          <Textarea
            id="registro-esquecido-motivo"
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
