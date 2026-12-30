"use server";

import { revalidatePath } from "next/cache";

import { Prisma } from "../../../generated/client";
import { prisma } from "@/lib/prisma";
import { AuthError, requireRole } from "@/lib/session";
import { cidadeSchema, localDeEntregaSchema, lojaSchema } from "./schemas";

type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

function toActionResult(error: unknown): ActionResult<never> {
  if (error instanceof AuthError) {
    return { ok: false, error: "Você não tem permissão para fazer isso." };
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return { ok: false, error: "Já existe um cadastro com esse nome." };
  }

  return { ok: false, error: "Não foi possível concluir a ação. Tente novamente." };
}

export async function createCidade(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    await requireRole("ADMIN");

    const parsed = cidadeSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
    }

    const cidade = await prisma.cidade.create({ data: { nome: parsed.data.nome } });

    revalidatePath("/admin/cidades");
    return { ok: true, data: { id: cidade.id } };
  } catch (error) {
    return toActionResult(error);
  }
}

export async function createLoja(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    await requireRole("ADMIN");

    const parsed = lojaSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
    }

    const loja = await prisma.loja.create({
      data: { nome: parsed.data.nome, cidadeId: parsed.data.cidadeId },
    });

    revalidatePath(`/admin/cidades/${parsed.data.cidadeId}`);
    return { ok: true, data: { id: loja.id } };
  } catch (error) {
    return toActionResult(error);
  }
}

export async function setLojaAtiva(lojaId: string, ativa: boolean): Promise<ActionResult> {
  try {
    await requireRole("ADMIN");

    const loja = await prisma.loja.update({ where: { id: lojaId }, data: { ativa } });

    revalidatePath(`/admin/cidades/${loja.cidadeId}`);
    return { ok: true, data: undefined };
  } catch (error) {
    return toActionResult(error);
  }
}

export async function createLocalDeEntrega(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    await requireRole("ADMIN");

    const parsed = localDeEntregaSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
    }

    const local = await prisma.localDeEntrega.create({
      data: {
        nome: parsed.data.nome,
        cidadeId: parsed.data.cidadeId,
        valor: parsed.data.valor.replace(",", "."),
      },
    });

    revalidatePath(`/admin/cidades/${parsed.data.cidadeId}`);
    return { ok: true, data: { id: local.id } };
  } catch (error) {
    return toActionResult(error);
  }
}

export async function setLocalDeEntregaAtivo(
  localId: string,
  ativo: boolean,
): Promise<ActionResult> {
  try {
    await requireRole("ADMIN");

    const local = await prisma.localDeEntrega.update({ where: { id: localId }, data: { ativo } });

    revalidatePath(`/admin/cidades/${local.cidadeId}`);
    return { ok: true, data: undefined };
  } catch (error) {
    return toActionResult(error);
  }
}
