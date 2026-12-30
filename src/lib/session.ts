import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

import { podeEditarEscala, type Role } from "@/lib/papeis";

export type { Role };

export type CurrentUser =
  | { id: string; name: string; role: "ADMIN"; motoboy: null }
  | {
      id: string;
      name: string;
      role: "MOTOBOY";
      motoboy: { id: string; cidadeId: string };
    }
  | {
      id: string;
      name: string;
      role: "FUNCIONARIO";
      motoboy: null;
      funcionario: { id: string; lojaId: string; podeEditarEscala: boolean };
    };

export class AuthError extends Error {}

/**
 * Sessão + papel (id, nome, papel) de quem está logado, e os dados do
 * `Motoboy` vinculado quando o papel é MOTOBOY (incluindo a cidade).
 * Revalida `Motoboy.status` a cada chamada, não só no login (AC-12): um
 * motoboy que virou INATIVO com a sessão já aberta perde o acesso aqui.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return null;
  }

  const { user } = session;

  if (user.role === "ADMIN") {
    return { id: user.id, name: user.name, role: "ADMIN", motoboy: null };
  }

  if (user.role === "FUNCIONARIO") {
    const funcionario = user.funcionarioId
      ? await prisma.funcionario.findUnique({
          where: { id: user.funcionarioId },
          select: { id: true, lojaId: true, ativo: true, podeEditarEscala: true },
        })
      : null;

    // Revalida a cada chamada, como o motoboy: inativo perde acesso com sessão aberta.
    if (!funcionario?.ativo) {
      return null;
    }

    return {
      id: user.id,
      name: user.name,
      role: "FUNCIONARIO",
      motoboy: null,
      funcionario: {
        id: funcionario.id,
        lojaId: funcionario.lojaId,
        podeEditarEscala: funcionario.podeEditarEscala,
      },
    };
  }

  if (user.role !== "MOTOBOY" || !user.motoboyId) {
    return null;
  }

  const motoboy = await prisma.motoboy.findUnique({
    where: { id: user.motoboyId },
    select: { id: true, cidadeId: true, status: true },
  });

  if (!motoboy || motoboy.status === "INATIVO") {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    role: "MOTOBOY",
    motoboy: { id: motoboy.id, cidadeId: motoboy.cidadeId },
  };
}

/** Exige sessão válida; lança `AuthError` se não houver. */
export async function requireCurrentUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();

  if (!user) {
    throw new AuthError("Sessão inválida ou expirada.");
  }

  return user;
}

/** Exige sessão válida com o papel exato informado; lança `AuthError` senão. */
export async function requireRole<R extends Role>(
  role: R,
): Promise<Extract<CurrentUser, { role: R }>> {
  const user = await requireCurrentUser();

  if (user.role !== role) {
    throw new AuthError("Você não tem permissão para esta ação.");
  }

  return user as Extract<CurrentUser, { role: R }>;
}

/** Exige sessão válida de quem pode editar a escala; lança `AuthError` senão. */
export async function requireEditorDeEscala(): Promise<CurrentUser> {
  const user = await requireCurrentUser();

  if (!podeEditarEscala(user)) {
    throw new AuthError("Você não tem permissão para esta ação.");
  }

  return user;
}
