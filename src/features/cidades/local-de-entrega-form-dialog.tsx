"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { PendingButton } from "@/components/ui/pending-button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { createLocalDeEntrega } from "./actions";
import { localDeEntregaSchema, type LocalDeEntregaInput } from "./schemas";

export function LocalDeEntregaFormDialog({ cidadeId }: { cidadeId: string }) {
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<LocalDeEntregaInput>({
    resolver: zodResolver(localDeEntregaSchema),
    defaultValues: { nome: "", cidadeId, valor: "" },
  });

  async function onSubmit(values: LocalDeEntregaInput) {
    setFormError(null);

    const result = await createLocalDeEntrega(values);

    if (!result.ok) {
      setFormError(result.error);
      return;
    }

    toast.success("Local de entrega cadastrado.");
    form.reset({ nome: "", cidadeId, valor: "" });
    setOpen(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          form.reset({ nome: "", cidadeId, valor: "" });
          setFormError(null);
        }
      }}
    >
      <DialogTrigger render={<Button />}>
        <PlusIcon />
        Novo local de entrega
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo local de entrega</DialogTitle>
          <DialogDescription>
            Cadastre um local de entrega e o valor de comissão pago por entrega feita nele.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(event) => void form.handleSubmit(onSubmit)(event)} noValidate>
          <FieldGroup>
            <Field data-invalid={!!form.formState.errors.nome}>
              <FieldLabel htmlFor="local-nome">Nome do local</FieldLabel>
              <Input
                id="local-nome"
                autoComplete="off"
                aria-invalid={!!form.formState.errors.nome}
                {...form.register("nome")}
              />
              <FieldError errors={[form.formState.errors.nome]} />
            </Field>

            <Field data-invalid={!!form.formState.errors.valor}>
              <FieldLabel htmlFor="local-valor">Valor da comissão (R$)</FieldLabel>
              <Input
                id="local-valor"
                inputMode="decimal"
                placeholder="0,00"
                autoComplete="off"
                aria-invalid={!!form.formState.errors.valor}
                {...form.register("valor")}
              />
              <FieldError errors={[form.formState.errors.valor]} />
            </Field>

            {formError && (
              <p role="alert" className="text-sm font-normal text-destructive">
                {formError}
              </p>
            )}
          </FieldGroup>

          <DialogFooter>
            <PendingButton
              type="submit"
              pending={form.formState.isSubmitting}
              pendingLabel="Salvando..."
            >
              Salvar local de entrega
            </PendingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
