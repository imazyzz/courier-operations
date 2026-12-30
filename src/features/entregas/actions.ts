"use server";

import { revalidatePath } from "next/cache";

import { dataReferenciaDeHoje } from "@/lib/data-referencia";
import { prisma } from "@/lib/prisma";
import { AuthError, requireRole } from "@/lib/session";
import { lojasDoMotoboyNoDia } from "./lojas-do-dia";
import { atualizarQuantidadeRegistroSchema, criarRegistroSchema } from "./schemas";

type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

const ERRO_LOJA_NAO_ASSOCIADA = "Você não está associado a essa loja.";
const ERRO_LOCAL_INVALIDO = "Local de entrega inválido para a cidade da loja.";
const ERRO_REGISTRO_SUMIU = "Este registro não é mais seu ou não existe mais.";
const ERRO_NAO_EDITA_MAIS = "Este registro já não é mais de hoje e não pode ser editado.";
const ERRO_NAO_APAGA_MAIS = "Este registro já não é mais de hoje e não pode ser apagado.";

function toActionResult(error: unknown): ActionResult<never> {
  if (error instanceof AuthError) {
    return { ok: false, error: "Você não tem permissão para fazer isso." };
  }

  return { ok: false, error: "Não foi possível concluir a ação. Tente novamente." };
}

export async function criarRegistro(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireRole("MOTOBOY");

    const parsed = criarRegistroSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
    }

    const { lojaId, localEntregaId } = parsed.data;
    const quantidade = Number(parsed.data.quantidade);

    const dataReferencia = dataReferenciaDeHoje();

    // Loja inativa não recebe registro novo, mesmo que a associação continue.
    const loja = await prisma.loja.findFirst({
      where: { id: lojaId, ...lojasDoMotoboyNoDia(user.motoboy.id, dataReferencia) },
      select: { cidadeId: true },
    });
    if (!loja) {
      return { ok: false, error: ERRO_LOJA_NAO_ASSOCIADA };
    }

    // Local e valor da cidade onde a entrega aconteceu, não da cidade do motoboy.
    const local = await prisma.localDeEntrega.findFirst({
      where: { id: localEntregaId, cidadeId: loja.cidadeId, ativo: true },
      select: { valor: true },
    });
    if (!local) {
      return { ok: false, error: ERRO_LOCAL_INVALIDO };
    }

    const registro = await prisma.registroDeEntrega.create({
      data: {
        motoboyId: user.motoboy.id,
        lojaId,
        localEntregaId,
        quantidade,
        valorUnitarioAplicado: local.valor,
        valorTotalAplicado: local.valor.times(quantidade),
        dataReferencia,
      },
    });

    revalidatePath("/motoboy");
    return { ok: true, data: { id: registro.id } };
  } catch (error) {
    return toActionResult(error);
  }
}

export async function atualizarQuantidadeRegistro(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireRole("MOTOBOY");

    const parsed = atualizarQuantidadeRegistroSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
    }

    const { registroId } = parsed.data;
    const quantidade = Number(parsed.data.quantidade);

    const registro = await prisma.registroDeEntrega.findFirst({
      where: { id: registroId, motoboyId: user.motoboy.id },
      select: { dataReferencia: true, valorUnitarioAplicado: true },
    });
    if (!registro) {
      return { ok: false, error: ERRO_REGISTRO_SUMIU };
    }

    const hoje = dataReferenciaDeHoje();
    if (registro.dataReferencia.getTime() !== hoje.getTime()) {
      return { ok: false, error: ERRO_NAO_EDITA_MAIS };
    }

    await prisma.registroDeEntrega.update({
      where: { id: registroId },
      data: {
        quantidade,
        valorTotalAplicado: registro.valorUnitarioAplicado.times(quantidade),
      },
    });

    revalidatePath("/motoboy");
    return { ok: true, data: undefined };
  } catch (error) {
    return toActionResult(error);
  }
}

export async function excluirRegistro(registroId: string): Promise<ActionResult> {
  try {
    const user = await requireRole("MOTOBOY");

    const registro = await prisma.registroDeEntrega.findFirst({
      where: { id: registroId, motoboyId: user.motoboy.id },
      select: { dataReferencia: true },
    });
    if (!registro) {
      return { ok: false, error: ERRO_REGISTRO_SUMIU };
    }

    const hoje = dataReferenciaDeHoje();
    if (registro.dataReferencia.getTime() !== hoje.getTime()) {
      return { ok: false, error: ERRO_NAO_APAGA_MAIS };
    }

    await prisma.registroDeEntrega.delete({ where: { id: registroId } });

    revalidatePath("/motoboy");
    return { ok: true, data: undefined };
  } catch (error) {
    return toActionResult(error);
  }
}
