"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldGroup, FieldLabel, FieldError } from "@/components/ui/field";
import { mensagemErroLogin } from "./mensagem-erro-login";
import { AREA_DO_PAPEL, type Role } from "@/lib/papeis";

const semInscricao = () => () => {};

const loginSchema = z.object({
  email: z.email("Informe um e-mail válido."),
  password: z.string().min(1, "Informe a senha."),
});

type LoginValues = z.infer<typeof loginSchema>;

export function LoginForm() {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [navegando, startNavegacao] = useTransition();
  // false no HTML do servidor, true após hidratar: antes disso o botão fica
  // desabilitado para o navegador não fazer um envio nativo do formulário.
  const hidratado = useSyncExternalStore(
    semInscricao,
    () => true,
    () => false,
  );

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginValues) {
    setFormError(null);

    let resultado: Awaited<ReturnType<typeof authClient.signIn.email>>;
    try {
      resultado = await authClient.signIn.email({
        email: values.email,
        password: values.password,
      });
    } catch {
      setFormError(mensagemErroLogin(null));
      return;
    }

    const { data, error } = resultado;
    if (error || !data) {
      setFormError(mensagemErroLogin(error));
      return;
    }

    const role = (data.user as { role?: Role }).role;
    // Dentro da transição, `navegando` fica true até a tela do papel carregar:
    // o botão não volta a "Entrar" no meio da navegação.
    startNavegacao(() => {
      router.push(role ? AREA_DO_PAPEL[role] : "/");
      router.refresh();
    });
  }

  const ocupado = form.formState.isSubmitting || navegando;

  return (
    <form method="post" onSubmit={(event) => void form.handleSubmit(onSubmit)(event)} noValidate>
      <FieldGroup>
        <Field data-invalid={!!form.formState.errors.email}>
          <FieldLabel htmlFor="email">E-mail</FieldLabel>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            aria-invalid={!!form.formState.errors.email}
            {...form.register("email")}
          />
          <FieldError errors={[form.formState.errors.email]} />
        </Field>

        <Field data-invalid={!!form.formState.errors.password}>
          <FieldLabel htmlFor="password">Senha</FieldLabel>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            aria-invalid={!!form.formState.errors.password}
            {...form.register("password")}
          />
          <FieldError errors={[form.formState.errors.password]} />
        </Field>

        {formError && (
          <p role="alert" className="text-sm font-normal text-destructive">
            {formError}
          </p>
        )}

        <Button
          type="submit"
          disabled={!hidratado || ocupado}
          aria-busy={ocupado}
          size="lg"
          className="w-full rounded-xl"
        >
          {ocupado ? "Entrando..." : "Entrar"}
        </Button>
      </FieldGroup>
    </form>
  );
}
