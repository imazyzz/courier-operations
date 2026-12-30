"use client";

import { useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check } from "lucide-react";
import { toast } from "sonner";

import { FieldError } from "@/components/ui/field";
import { PendingButton } from "@/components/ui/pending-button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

import { criarRegistro } from "./actions";
import { QuantidadeStepper } from "./quantidade-stepper";
import { criarRegistroSchema } from "./schemas";

export type LojaOption = { id: string; nome: string; cidadeId: string };
export type LocalEntregaOption = { id: string; nome: string; valor: string; cidadeId: string };

type RegistroFormValues = { lojaId: string; localEntregaId: string; quantidade: string };

const formatoMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function RegistroSheet({
  loja,
  locais,
  onClose,
}: {
  loja: LojaOption | null;
  locais: LocalEntregaOption[];
  onClose: () => void;
}) {
  return (
    <Sheet open={loja !== null} onOpenChange={(aberto) => !aberto && onClose()}>
      <SheetContent side="bottom" className="rounded-t-3xl px-4 pb-6">
        {loja && <RegistroSheetForm key={loja.id} loja={loja} locais={locais} onDone={onClose} />}
      </SheetContent>
    </Sheet>
  );
}

function RegistroSheetForm({
  loja,
  locais,
  onDone,
}: {
  loja: LojaOption;
  locais: LocalEntregaOption[];
  onDone: () => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  // Trava síncrona: dois toques no mesmo frame chegam antes de o botão desabilitar.
  const enviando = useRef(false);

  const form = useForm<RegistroFormValues>({
    resolver: zodResolver(criarRegistroSchema),
    defaultValues: {
      lojaId: loja.id,
      localEntregaId: locais.length === 1 ? locais[0].id : "",
      quantidade: "1",
    },
  });
  const errors = form.formState.errors;
  const localId = useWatch({ control: form.control, name: "localEntregaId" });
  const quantidade = Number(useWatch({ control: form.control, name: "quantidade" }));
  const local = locais.find((item) => item.id === localId);
  const total = local && quantidade > 0 ? Number(local.valor) * quantidade : null;

  async function onSubmit(values: RegistroFormValues) {
    if (enviando.current) return;
    enviando.current = true;
    setFormError(null);
    try {
      const result = await criarRegistro(values);
      if (!result.ok) {
        setFormError(result.error);
        return;
      }
      toast.success("Entrega registrada.");
      onDone();
    } finally {
      enviando.current = false;
    }
  }

  return (
    <form onSubmit={(event) => void form.handleSubmit(onSubmit)(event)} noValidate>
      <SheetHeader className="px-0">
        <SheetTitle className="text-lg">{loja.nome}</SheetTitle>
        <SheetDescription>Escolha o local e a quantidade.</SheetDescription>
      </SheetHeader>

      <fieldset className="mt-2">
        <legend className="mb-2 text-sm font-semibold text-muted-foreground">Local</legend>
        <Controller
          control={form.control}
          name="localEntregaId"
          render={({ field }) => (
            <div className="flex flex-wrap gap-2">
              {locais.map((item) => {
                const selecionado = field.value === item.id;
                return (
                  <label
                    key={item.id}
                    className={cn(
                      "flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border-2 px-4 text-sm transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                      selecionado
                        ? "border-accent bg-accent/10 font-semibold text-primary"
                        : "border-border font-medium text-foreground",
                    )}
                  >
                    <input
                      type="radio"
                      name={field.name}
                      value={item.id}
                      checked={selecionado}
                      onChange={() => field.onChange(item.id)}
                      className="sr-only"
                    />
                    {selecionado && <Check aria-hidden="true" className="size-4" />}
                    {item.nome}
                    <span className="text-muted-foreground tabular-nums">
                      {formatoMoeda.format(Number(item.valor))}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        />
        <FieldError errors={[errors.localEntregaId]} />
      </fieldset>

      <div className="mt-5">
        <label
          htmlFor="registro-quantidade"
          className="mb-2 block text-sm font-semibold text-muted-foreground"
        >
          Quantidade
        </label>
        <Controller
          control={form.control}
          name="quantidade"
          render={({ field }) => (
            <QuantidadeStepper
              id="registro-quantidade"
              value={field.value}
              onChange={field.onChange}
              invalid={!!errors.quantidade}
            />
          )}
        />
        <FieldError errors={[errors.quantidade]} />
      </div>

      {formError && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {formError}
        </p>
      )}

      <PendingButton
        type="submit"
        pending={form.formState.isSubmitting}
        pendingLabel="Registrando..."
        className="mt-5 h-14 w-full justify-between rounded-2xl bg-accent px-5 text-base font-bold text-accent-foreground hover:bg-accent/85"
      >
        <span>Registrar</span>
        <span className="tabular-nums">{total === null ? "" : formatoMoeda.format(total)}</span>
      </PendingButton>
    </form>
  );
}
