"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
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
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CidadeOption } from "@/features/motoboys/motoboy-form-dialog";

import { createFuncionario, updateFuncionario } from "./actions";
import { funcionarioCreateSchema, funcionarioUpdateSchema } from "./schemas";

type FuncionarioEditTarget = {
  id: string;
  nome: string;
  lojaId: string;
  email: string;
  podeEditarEscala: boolean;
};

type FuncionarioFormValues = {
  nome: string;
  lojaId: string;
  email: string;
  password: string;
  podeEditarEscala: boolean;
};

type FuncionarioFormDialogProps =
  | { mode: "create"; cidades: CidadeOption[] }
  | { mode: "edit"; cidades: CidadeOption[]; funcionario: FuncionarioEditTarget };

function defaultValuesFor(props: FuncionarioFormDialogProps): FuncionarioFormValues {
  if (props.mode === "edit") {
    return {
      nome: props.funcionario.nome,
      lojaId: props.funcionario.lojaId,
      email: props.funcionario.email,
      password: "",
      podeEditarEscala: props.funcionario.podeEditarEscala,
    };
  }

  return { nome: "", lojaId: "", email: "", password: "", podeEditarEscala: false };
}

export function FuncionarioFormDialog(props: FuncionarioFormDialogProps) {
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const editSchema = funcionarioUpdateSchema.omit({ funcionarioId: true });
  const form = useForm<FuncionarioFormValues>({
    resolver: zodResolver(props.mode === "create" ? funcionarioCreateSchema : editSchema),
    defaultValues: defaultValuesFor(props),
  });

  // Só lojas ativas são selecionáveis; a loja atual continua visível na edição
  // mesmo se tiver sido inativada.
  const lojaAtualId = props.mode === "edit" ? props.funcionario.lojaId : null;
  const grupos = props.cidades
    .map((cidade) => ({
      ...cidade,
      lojas: cidade.lojas.filter((loja) => loja.ativa || loja.id === lojaAtualId),
    }))
    .filter((cidade) => cidade.lojas.length > 0);
  const itens = Object.fromEntries(
    grupos.flatMap((cidade) =>
      cidade.lojas.map((loja) => [loja.id, `${loja.nome} (${cidade.nome})`]),
    ),
  );

  async function onSubmit(values: FuncionarioFormValues) {
    setFormError(null);

    const result =
      props.mode === "create"
        ? await createFuncionario(values)
        : await updateFuncionario({ funcionarioId: props.funcionario.id, ...values });

    if (!result.ok) {
      setFormError(result.error);
      return;
    }

    toast.success(props.mode === "create" ? "Funcionário cadastrado." : "Funcionário atualizado.");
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
            Novo funcionário
          </>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {props.mode === "create" ? "Novo funcionário" : "Editar funcionário"}
          </DialogTitle>
          <DialogDescription>
            {props.mode === "create"
              ? "Cadastre o funcionário e a conta de login dele para ver a escala."
              : "Atualize os dados e a loja deste funcionário."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(event) => void form.handleSubmit(onSubmit)(event)} noValidate>
          <FieldGroup>
            <Field data-invalid={!!errors.nome}>
              <FieldLabel htmlFor="funcionario-nome">Nome</FieldLabel>
              <Input
                id="funcionario-nome"
                autoComplete="off"
                aria-invalid={!!errors.nome}
                {...form.register("nome")}
              />
              <FieldError errors={[errors.nome]} />
            </Field>

            <Field data-invalid={!!errors.lojaId}>
              <FieldLabel htmlFor="funcionario-loja">Loja</FieldLabel>
              <Controller
                control={form.control}
                name="lojaId"
                render={({ field }) => (
                  <Select
                    items={itens}
                    value={field.value || null}
                    onValueChange={(value) => field.onChange(value ?? "")}
                  >
                    <SelectTrigger id="funcionario-loja" aria-invalid={!!errors.lojaId}>
                      <SelectValue placeholder="Selecione a loja" />
                    </SelectTrigger>
                    <SelectContent>
                      {grupos.map((cidade) => (
                        <SelectGroup key={cidade.id}>
                          <SelectLabel>{cidade.nome}</SelectLabel>
                          {cidade.lojas.map((loja) => (
                            <SelectItem key={loja.id} value={loja.id}>
                              {loja.nome}
                              {!loja.ativa && (
                                <span className="text-muted-foreground">(inativa)</span>
                              )}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError errors={[errors.lojaId]} />
            </Field>

            <Field data-invalid={!!errors.email}>
              <FieldLabel htmlFor="funcionario-email">E-mail de login</FieldLabel>
              <Input
                id="funcionario-email"
                type="email"
                autoComplete="off"
                aria-invalid={!!errors.email}
                {...form.register("email")}
              />
              <FieldError errors={[errors.email]} />
            </Field>

            <Field data-invalid={!!errors.password}>
              <FieldLabel htmlFor="funcionario-senha">
                {props.mode === "create" ? "Senha" : "Nova senha"}
              </FieldLabel>
              <Input
                id="funcionario-senha"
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
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 rounded border-input accent-primary"
                  aria-describedby="funcionario-escala-ajuda"
                  {...form.register("podeEditarEscala")}
                />
                Responsável pela escala
              </label>
              <FieldDescription id="funcionario-escala-ajuda">
                Pode editar a escala de motoboys e funcionários de todas as lojas. Não vê valores
                nem faturamento.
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
              Salvar funcionário
            </PendingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
