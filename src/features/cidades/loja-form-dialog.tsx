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

import { createLoja } from "./actions";
import { lojaSchema, type LojaInput } from "./schemas";

export function LojaFormDialog({ cidadeId }: { cidadeId: string }) {
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<LojaInput>({
    resolver: zodResolver(lojaSchema),
    defaultValues: { nome: "", cidadeId },
  });

  async function onSubmit(values: LojaInput) {
    setFormError(null);

    const result = await createLoja(values);

    if (!result.ok) {
      setFormError(result.error);
      return;
    }

    toast.success("Loja cadastrada.");
    form.reset({ nome: "", cidadeId });
    setOpen(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          form.reset({ nome: "", cidadeId });
          setFormError(null);
        }
      }}
    >
      <DialogTrigger render={<Button />}>
        <PlusIcon />
        Nova loja
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova loja</DialogTitle>
          <DialogDescription>Cadastre uma loja dentro desta cidade.</DialogDescription>
        </DialogHeader>

        <form onSubmit={(event) => void form.handleSubmit(onSubmit)(event)} noValidate>
          <FieldGroup>
            <Field data-invalid={!!form.formState.errors.nome}>
              <FieldLabel htmlFor="loja-nome">Nome da loja</FieldLabel>
              <Input
                id="loja-nome"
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
              Salvar loja
            </PendingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
