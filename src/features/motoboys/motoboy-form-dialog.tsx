"use client";

import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PencilIcon, PlusIcon } from "lucide-react";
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
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { createMotoboy, updateMotoboy } from "./actions";
import { motoboyCreateSchema, motoboyUpdateSchema } from "./schemas";

export type CidadeOption = {
  id: string;
  nome: string;
  lojas: { id: string; nome: string; ativa: boolean }[];
};

type MotoboyEditTarget = {
  id: string;
  nome: string;
  cidadeId: string;
  email: string;
  lojaIds: string[];
};

type MotoboyFormValues = {
  nome: string;
  cidadeId: string;
  email: string;
  password: string;
  lojaIds: string[];
};

type MotoboyFormDialogProps =
  | { mode: "create"; cidades: CidadeOption[] }
  | { mode: "edit"; cidades: CidadeOption[]; motoboy: MotoboyEditTarget };

function defaultValuesFor(props: MotoboyFormDialogProps): MotoboyFormValues {
  if (props.mode === "edit") {
    return {
      nome: props.motoboy.nome,
      cidadeId: props.motoboy.cidadeId,
      email: props.motoboy.email,
      password: "",
      lojaIds: props.motoboy.lojaIds,
    };
  }

  return { nome: "", cidadeId: "", email: "", password: "", lojaIds: [] };
}

export function MotoboyFormDialog(props: MotoboyFormDialogProps) {
  const { cidades } = props;
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const editSchema = motoboyUpdateSchema.omit({ motoboyId: true });
  const form = useForm<MotoboyFormValues>({
    resolver: zodResolver(props.mode === "create" ? motoboyCreateSchema : editSchema),
    defaultValues: defaultValuesFor(props),
  });

  const cidadeIdValue = useWatch({ control: form.control, name: "cidadeId" });

  async function onSubmit(values: MotoboyFormValues) {
    setFormError(null);

    const result =
      props.mode === "create"
        ? await createMotoboy(values)
        : await updateMotoboy({ motoboyId: props.motoboy.id, ...values });

    if (!result.ok) {
      setFormError(result.error);
      return;
    }

    toast.success(props.mode === "create" ? "Motoboy cadastrado." : "Motoboy atualizado.");
    form.reset(defaultValuesFor(props));
    setOpen(false);
  }

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) {
      form.reset(defaultValuesFor(props));
      setFormError(null);
    }
  }

  const errors = form.formState.errors;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          props.mode === "create" ? (
            <Button />
          ) : (
            <Button variant="outline" size="sm">
              <PencilIcon />
              Editar
            </Button>
          )
        }
      >
        {props.mode === "create" && (
          <>
            <PlusIcon />
            Novo motoboy
          </>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{props.mode === "create" ? "Novo motoboy" : "Editar motoboy"}</DialogTitle>
          <DialogDescription>
            {props.mode === "create"
              ? "Cadastre o motoboy e a conta de login dele para entrar em /motoboy."
              : "Atualize os dados, a cidade e as lojas deste motoboy."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(event) => void form.handleSubmit(onSubmit)(event)} noValidate>
          <FieldGroup>
            <Field data-invalid={!!errors.nome}>
              <FieldLabel htmlFor="motoboy-nome">Nome</FieldLabel>
              <Input
                id="motoboy-nome"
                autoComplete="off"
                aria-invalid={!!errors.nome}
                {...form.register("nome")}
              />
              <FieldError errors={[errors.nome]} />
            </Field>

            <Field data-invalid={!!errors.cidadeId}>
              <FieldLabel htmlFor="motoboy-cidade">Cidade</FieldLabel>
              <Controller
                control={form.control}
                name="cidadeId"
                render={({ field }) => (
                  <Select
                    value={field.value || null}
                    onValueChange={(value) => {
                      // Trocar de cidade invalida as lojas selecionadas: só
                      // lojas da cidade nova ficam disponíveis dali em
                      // diante (AC-4).
                      if (value !== field.value) {
                        form.setValue("lojaIds", []);
                      }
                      field.onChange(value ?? "");
                    }}
                  >
                    <SelectTrigger id="motoboy-cidade" aria-invalid={!!errors.cidadeId}>
                      <SelectValue placeholder="Selecione a cidade" />
                    </SelectTrigger>
                    <SelectContent>
                      {cidades.map((cidade) => (
                        <SelectItem key={cidade.id} value={cidade.id}>
                          {cidade.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError errors={[errors.cidadeId]} />
            </Field>

            <Field data-invalid={!!errors.email}>
              <FieldLabel htmlFor="motoboy-email">E-mail de login</FieldLabel>
              <Input
                id="motoboy-email"
                type="email"
                autoComplete="off"
                aria-invalid={!!errors.email}
                {...form.register("email")}
              />
              <FieldError errors={[errors.email]} />
            </Field>

            <Field data-invalid={!!errors.password}>
              <FieldLabel htmlFor="motoboy-senha">
                {props.mode === "create" ? "Senha" : "Nova senha"}
              </FieldLabel>
              <Input
                id="motoboy-senha"
                type="password"
                autoComplete="new-password"
                aria-invalid={!!errors.password}
                {...form.register("password")}
              />
              {props.mode === "edit" && (
                <FieldDescription>Deixe em branco para manter a senha atual.</FieldDescription>
              )}
              <FieldError errors={[errors.password]} />
            </Field>

            <Field>
              <FieldLabel>Lojas</FieldLabel>
              <Controller
                control={form.control}
                name="lojaIds"
                render={({ field }) => {
                  const cidadeSelecionada = cidades.find((cidade) => cidade.id === cidadeIdValue);
                  const opcoes = (cidadeSelecionada?.lojas ?? []).filter(
                    (loja) => loja.ativa || field.value.includes(loja.id),
                  );

                  if (!cidadeSelecionada) {
                    return (
                      <p className="text-sm text-muted-foreground">
                        Selecione uma cidade primeiro.
                      </p>
                    );
                  }

                  if (opcoes.length === 0) {
                    return (
                      <p className="text-sm text-muted-foreground">
                        Nenhuma loja ativa cadastrada nesta cidade.
                      </p>
                    );
                  }

                  return (
                    <div className="flex flex-col gap-2 rounded-lg border border-border p-3">
                      {opcoes.map((loja) => (
                        <label key={loja.id} className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            className="size-4 rounded border-input accent-primary"
                            checked={field.value.includes(loja.id)}
                            onChange={(event) => {
                              field.onChange(
                                event.target.checked
                                  ? [...field.value, loja.id]
                                  : field.value.filter((id) => id !== loja.id),
                              );
                            }}
                          />
                          {loja.nome}
                          {!loja.ativa && <span className="text-muted-foreground">(inativa)</span>}
                        </label>
                      ))}
                    </div>
                  );
                }}
              />
              <FieldDescription>
                Opcional: o motoboy pode ser associado a lojas depois, na edição.
              </FieldDescription>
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
              Salvar motoboy
            </PendingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
