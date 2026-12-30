"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { APIError } from "better-auth/api";

import { Prisma, type StatusMotoboy } from "../../../generated/client";
import { auth } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { AuthError, requireRole } from "@/lib/session";
import { motoboyCreateSchema, motoboyUpdateSchema } from "./schemas";

type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

const ERRO_EMAIL_DUPLICADO = "Já existe uma conta com esse e-mail.";
const ERRO_LOJA_FORA_DA_CIDADE = "Uma das lojas selecionadas não pertence a essa cidade.";
const ERRO_NAO_ENCONTRADO = "Motoboy não encontrado.";

// A versão instalada do plugin `admin` do Better Auth usa dois códigos
// diferentes para e-mail duplicado dependendo do endpoint (createUser usa
// USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL; outras versões/rotas podem usar
// USER_ALREADY_EXISTS), então checa os dois em vez de fixar um só.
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

  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return { ok: false, error: "Já existe um cadastro com esse nome." };
  }

  logger.error({ err: error }, "Falha inesperada em action de motoboys");
  return { ok: false, error: "Não foi possível concluir a ação. Tente novamente." };
}

async function lojaIdsPertencemACidade(lojaIds: string[], cidadeId: string): Promise<boolean> {
  if (lojaIds.length === 0) {
    return true;
  }

  const count = await prisma.loja.count({ where: { id: { in: lojaIds }, cidadeId } });
  return count === lojaIds.length;
}

export async function createMotoboy(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    await requireRole("ADMIN");

    const parsed = motoboyCreateSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
    }

    const { nome, cidadeId, email, password, lojaIds } = parsed.data;

    if (!(await lojaIdsPertencemACidade(lojaIds, cidadeId))) {
      return { ok: false, error: ERRO_LOJA_FORA_DA_CIDADE };
    }

    const motoboy = await prisma.motoboy.create({ data: { nome, cidadeId } });

    let userId: string;
    try {
      const created = await auth.api.createUser({
        body: {
          email,
          password,
          name: nome,
          // Sempre explícito: a config do plugin não define `defaultRole`
          // (spec 0005), então uma chamada sem `role` gravaria o padrão do
          // plugin ("user"), um valor que não existe no enum `Role` do
          // projeto e faria a criação falhar.
          role: "MOTOBOY",
          data: { emailVerified: true },
        },
        headers: await headers(),
      });
      userId = created.user.id;
    } catch (error) {
      // AC-7: nunca deixa um Motoboy sem conta de login no banco.
      try {
        await prisma.motoboy.delete({ where: { id: motoboy.id } });
      } catch (cleanupError) {
        logger.error(
          { motoboyId: motoboy.id, err: cleanupError },
          "Motoboy órfão (sem conta de login) após falha ao criar a conta",
        );
        return { ok: false, error: "Não foi possível concluir o cadastro, tente novamente." };
      }

      if (isEmailAlreadyExistsError(error)) {
        return { ok: false, error: ERRO_EMAIL_DUPLICADO };
      }

      throw error;
    }

    await prisma.user.update({ where: { id: userId }, data: { motoboyId: motoboy.id } });

    if (lojaIds.length > 0) {
      await prisma.motoboyLoja.createMany({
        data: lojaIds.map((lojaId) => ({ motoboyId: motoboy.id, lojaId })),
      });
    }

    revalidatePath("/admin/motoboys");
    return { ok: true, data: { id: motoboy.id } };
  } catch (error) {
    return toActionResult(error);
  }
}

export async function updateMotoboy(input: unknown): Promise<ActionResult> {
  try {
    await requireRole("ADMIN");

    const parsed = motoboyUpdateSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
    }

    const { motoboyId, nome, cidadeId, email, password, lojaIds } = parsed.data;

    const existente = await prisma.motoboy.findUnique({
      where: { id: motoboyId },
      select: { usuario: { select: { id: true, email: true } } },
    });

    if (!existente?.usuario) {
      return { ok: false, error: ERRO_NAO_ENCONTRADO };
    }

    if (!(await lojaIdsPertencemACidade(lojaIds, cidadeId))) {
      return { ok: false, error: ERRO_LOJA_FORA_DA_CIDADE };
    }

    const userId = existente.usuario.id;
    const emailMudou = existente.usuario.email.toLowerCase() !== email.toLowerCase();
    const senhaMudou = password.length > 0;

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
      // Força um novo login com a credencial nova (AC-5).
      await auth.api.revokeUserSessions({ body: { userId }, headers: await headers() });
    }

    await prisma.motoboy.update({ where: { id: motoboyId }, data: { nome, cidadeId } });
    // Substitui todas as associações pelas selecionadas: cobre tanto a
    // edição normal quanto a troca de cidade, que já derruba as lojas da
    // cidade antiga porque `lojaIds` só pode conter lojas da cidade nova
    // (validado acima) (AC-4).
    await prisma.motoboyLoja.deleteMany({ where: { motoboyId } });
    if (lojaIds.length > 0) {
      await prisma.motoboyLoja.createMany({
        data: lojaIds.map((lojaId) => ({ motoboyId, lojaId })),
      });
    }

    revalidatePath("/admin/motoboys");
    return { ok: true, data: undefined };
  } catch (error) {
    return toActionResult(error);
  }
}

export async function setMotoboyStatus(
  motoboyId: string,
  status: StatusMotoboy,
): Promise<ActionResult> {
  try {
    await requireRole("ADMIN");

    await prisma.motoboy.update({ where: { id: motoboyId }, data: { status } });

    if (status === "INATIVO") {
      // Sem isso, endpoints do Better Auth (update-user, change-password) seguem
      // aceitando a sessão antiga do motoboy inativo por até 30 dias.
      const usuario = await prisma.user.findFirst({ where: { motoboyId }, select: { id: true } });
      if (usuario) {
        await auth.api.revokeUserSessions({
          body: { userId: usuario.id },
          headers: await headers(),
        });
      }
    }

    revalidatePath("/admin/motoboys");
    return { ok: true, data: undefined };
  } catch (error) {
    return toActionResult(error);
  }
}
