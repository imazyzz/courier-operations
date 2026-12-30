"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { APIError } from "better-auth/api";

import { auth } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { AuthError, requireRole } from "@/lib/session";
import { funcionarioCreateSchema, funcionarioUpdateSchema } from "./schemas";

type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

const ERRO_EMAIL_DUPLICADO = "Já existe uma conta com esse e-mail.";
const ERRO_LOJA_INVALIDA = "Selecione uma loja ativa.";
const ERRO_NAO_ENCONTRADO = "Funcionário não encontrado.";

// Mesmos dois códigos tratados em src/features/motoboys/actions.ts: o plugin
// `admin` do Better Auth varia o código de e-mail duplicado por endpoint.
function isEmailAlreadyExistsError(error: unknown): boolean {
  return (
    error instanceof APIError &&
    (error.body?.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" ||
      error.body?.code === "USER_ALREADY_EXISTS")
  );
}

function toActionResult(error: unknown): ActionResult<never> {
  if (error instanceof AuthError) {
    return { ok: false, error: "Você não tem permissão para fazer isso." };
  }

  if (isEmailAlreadyExistsError(error)) {
    return { ok: false, error: ERRO_EMAIL_DUPLICADO };
  }

  logger.error({ err: error }, "Falha inesperada em action de funcionários");
  return { ok: false, error: "Não foi possível concluir a ação. Tente novamente." };
}

async function lojaAtivaExiste(lojaId: string): Promise<boolean> {
  return (await prisma.loja.count({ where: { id: lojaId, ativa: true } })) > 0;
}

function revalidarTelas() {
  revalidatePath("/admin/funcionarios");
  revalidatePath("/admin/escala");
  revalidatePath("/funcionario", "layout");
}

export async function createFuncionario(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    await requireRole("ADMIN");

    const parsed = funcionarioCreateSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
    }

    const { nome, lojaId, email, password, podeEditarEscala } = parsed.data;

    if (!(await lojaAtivaExiste(lojaId))) {
      return { ok: false, error: ERRO_LOJA_INVALIDA };
    }

    const funcionario = await prisma.funcionario.create({
      data: { nome, lojaId, podeEditarEscala },
    });

    let userId: string;
    try {
      const created = await auth.api.createUser({
        body: {
          email,
          password,
          name: nome,
          // Sempre explícito: sem `role` o plugin grava "user", que não existe
          // no enum `Role` do projeto.
          role: "FUNCIONARIO",
          data: { emailVerified: true },
        },
        headers: await headers(),
      });
      userId = created.user.id;
    } catch (error) {
      // Nunca deixa um Funcionario sem conta de login no banco.
      try {
        await prisma.funcionario.delete({ where: { id: funcionario.id } });
      } catch (cleanupError) {
        logger.error(
          { funcionarioId: funcionario.id, err: cleanupError },
          "Funcionário órfão (sem conta de login) após falha ao criar a conta",
        );
        return { ok: false, error: "Não foi possível concluir o cadastro, tente novamente." };
      }

      if (isEmailAlreadyExistsError(error)) {
        return { ok: false, error: ERRO_EMAIL_DUPLICADO };
      }

      throw error;
    }

    await prisma.user.update({ where: { id: userId }, data: { funcionarioId: funcionario.id } });

    revalidarTelas();
    return { ok: true, data: { id: funcionario.id } };
  } catch (error) {
    return toActionResult(error);
  }
}

export async function updateFuncionario(input: unknown): Promise<ActionResult> {
  try {
    await requireRole("ADMIN");

    const parsed = funcionarioUpdateSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
    }

    const { funcionarioId, nome, lojaId, email, password, podeEditarEscala } = parsed.data;

    const existente = await prisma.funcionario.findUnique({
      where: { id: funcionarioId },
      select: { lojaId: true, usuario: { select: { id: true, email: true } } },
    });

    if (!existente?.usuario) {
      return { ok: false, error: ERRO_NAO_ENCONTRADO };
    }

    // Manter a loja atual é permitido mesmo que ela tenha sido inativada;
    // trocar só para uma loja ativa.
    if (lojaId !== existente.lojaId && !(await lojaAtivaExiste(lojaId))) {
      return { ok: false, error: ERRO_LOJA_INVALIDA };
    }

    const userId = existente.usuario.id;
    const emailMudou = existente.usuario.email.toLowerCase() !== email.toLowerCase();
    const senhaMudou = password.length > 0;

    // Banco primeiro: se as escritas de auth falharem, nome/loja/flag já estão certos.
    // Tirar `podeEditarEscala` vale na hora: a sessão relê o funcionário a cada requisição.
    await prisma.funcionario.update({
      where: { id: funcionarioId },
      data: { nome, lojaId, podeEditarEscala },
    });

    try {
      await auth.api.adminUpdateUser({
        body: { userId, data: { email, name: nome } },
        headers: await headers(),
      });
    } catch (error) {
      if (isEmailAlreadyExistsError(error)) {
        return { ok: false, error: ERRO_EMAIL_DUPLICADO };
      }
      throw error;
    }

    if (senhaMudou) {
      await auth.api.setUserPassword({
        body: { userId, newPassword: password },
        headers: await headers(),
      });
    }

    if (emailMudou || senhaMudou) {
      // Força um novo login com a credencial nova.
      await auth.api.revokeUserSessions({ body: { userId }, headers: await headers() });
    }

    revalidarTelas();
    return { ok: true, data: undefined };
  } catch (error) {
    return toActionResult(error);
  }
}

export async function setFuncionarioAtivo(
  funcionarioId: string,
  ativo: boolean,
): Promise<ActionResult> {
  try {
    await requireRole("ADMIN");

    await prisma.funcionario.update({ where: { id: funcionarioId }, data: { ativo } });

    if (!ativo) {
      // Sem isso, endpoints do Better Auth seguem aceitando a sessão antiga do
      // funcionário inativo por até 30 dias.
      const usuario = await prisma.user.findFirst({
        where: { funcionarioId },
        select: { id: true },
      });
      if (usuario) {
        await auth.api.revokeUserSessions({
          body: { userId: usuario.id },
          headers: await headers(),
        });
      }
    }

    revalidarTelas();
    return { ok: true, data: undefined };
  } catch (error) {
    return toActionResult(error);
  }
}
