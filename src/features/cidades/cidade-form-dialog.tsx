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

import { createCidade } from "./actions";
import { cidadeSchema, type CidadeInput } from "./schemas";

export function CidadeFormDialog() {
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<CidadeInput>({
    resolver: zodResolver(cidadeSchema),
    defaultValues: { nome: "" },
  });

  async function onSubmit(values: CidadeInput) {
    setFormError(null);

    const result = await createCidade(values);

    if (!result.ok) {
      setFormError(result.error);
      return;
    }

    toast.success("Cidade cadastrada.");
    form.reset();
    setOpen(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          form.reset();
          setFormError(null);
        }
      }}
    >
      <DialogTrigger render={<Button />}>
        <PlusIcon />
        Nova cidade
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova cidade</DialogTitle>
          <DialogDescription>
            Cadastre uma cidade para depois adicionar lojas e locais de entrega dentro dela.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(event) => void form.handleSubmit(onSubmit)(event)} noValidate>
          <FieldGroup>
            <Field data-invalid={!!form.formState.errors.nome}>
              <FieldLabel htmlFor="cidade-nome">Nome da cidade</FieldLabel>
              <Input
                id="cidade-nome"
                autoComplete="off"
                aria-invalid={!!form.formState.errors.nome}
                {...form.register("nome")}
              />
              <FieldError errors={[form.formState.errors.nome]} />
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
              Salvar cidade
            </PendingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
