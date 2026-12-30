"use server";

import { revalidatePath } from "next/cache";

import { dataDeInputParaReferencia } from "@/features/faturamento/filtros";
import { dataReferenciaDeHoje, dentroDoMesAtualOuAnterior } from "@/lib/data-referencia";
import { prisma } from "@/lib/prisma";
import { AuthError, requireRole } from "@/lib/session";
import {
  aprovarSolicitacaoSchema,
  cancelarSolicitacaoSchema,
  criarSolicitacaoSchema,
  rejeitarSolicitacaoSchema,
} from "./schemas";

type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

const ERRO_LOJA_NAO_ASSOCIADA = "Você não está associado a essa loja.";
const ERRO_LOCAL_INVALIDO = "Local de entrega inválido para sua cidade.";
const ERRO_REGISTRO_SUMIU = "Este registro não é seu ou não existe mais.";
const ERRO_REGISTRO_DE_HOJE = "Registros de hoje são editados direto, sem solicitação.";
const ERRO_PENDENTE_DUPLICADA = "Já existe uma solicitação pendente para este registro.";
const ERRO_PEDIDO_PENDENTE_IGUAL = "Já existe um pedido pendente igual a este.";
const ERRO_SOLICITACAO_SUMIU = "Esta solicitação não é sua ou não existe mais.";
const ERRO_SO_CANCELA_PENDENTE = "Só é possível cancelar uma solicitação pendente.";
const ERRO_SOLICITACAO_INEXISTENTE = "Esta solicitação não existe mais.";
const ERRO_JA_DECIDIDA = "Esta solicitação já foi decidida.";
const ERRO_REGISTRO_NAO_EXISTE_MAIS =
  "O registro original não existe mais (pode ter sido apagado por outra solicitação aprovada).";
const ERRO_DATA_FORA_DO_INTERVALO =
  "O dia informado precisa ser um dia anterior dentro do mês atual ou do mês passado.";
const ERRO_LOJA_LOCAL_VAZIOS = "Informe uma loja nova, um local novo, ou os dois.";
const ERRO_QUANTIDADE_IGUAL = "A quantidade nova precisa ser diferente da atual.";
const ERRO_SEM_MUDANCA = "Informe uma loja nova ou um local novo diferente do atual.";

function toActionResult(error: unknown): ActionResult<never> {
  if (error instanceof AuthError) {
    return { ok: false, error: "Você não tem permissão para fazer isso." };
  }

  return { ok: false, error: "Não foi possível concluir a ação. Tente novamente." };
}

async function validarLojaDoMotoboy(motoboyId: string, lojaId: string): Promise<boolean> {
  const associacao = await prisma.motoboyLoja.findUnique({
    where: { motoboyId_lojaId: { motoboyId, lojaId } },
  });
  if (!associacao) return false;

  const loja = await prisma.loja.findFirst({ where: { id: lojaId, ativa: true } });
  return !!loja;
}

async function validarLocalDaCidade(cidadeId: string, localEntregaId: string) {
  return prisma.localDeEntrega.findFirst({
    where: { id: localEntregaId, cidadeId, ativo: true },
    select: { valor: true },
  });
}

export async function criarSolicitacao(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireRole("MOTOBOY");

    const parsed = criarSolicitacaoSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
    }

    const dados = parsed.data;
    const hoje = dataReferenciaDeHoje();

    if (dados.tipo === "REGISTRO_ESQUECIDO") {
      const dataReferenciaAlvo = dataDeInputParaReferencia(dados.dataReferenciaAlvo);
      if (!dataReferenciaAlvo) {
        return { ok: false, error: "Informe uma data válida." };
      }
      if (
        dataReferenciaAlvo.getTime() >= hoje.getTime() ||
        !dentroDoMesAtualOuAnterior(dataReferenciaAlvo)
      ) {
        return { ok: false, error: ERRO_DATA_FORA_DO_INTERVALO };
      }

      const lojaValida = await validarLojaDoMotoboy(user.motoboy.id, dados.lojaId);
      if (!lojaValida) {
        return { ok: false, error: ERRO_LOJA_NAO_ASSOCIADA };
      }

      const local = await validarLocalDaCidade(user.motoboy.cidadeId, dados.localEntregaId);
      if (!local) {
        return { ok: false, error: ERRO_LOCAL_INVALIDO };
      }

      const pendenteIgual = await prisma.solicitacaoDeAlteracao.findFirst({
        where: {
          motoboyId: user.motoboy.id,
          tipo: "REGISTRO_ESQUECIDO",
          status: "PENDENTE",
          dataReferenciaAlvo,
          lojaNovaId: dados.lojaId,
          localEntregaNovoId: dados.localEntregaId,
        },
      });
      if (pendenteIgual) {
        return { ok: false, error: ERRO_PEDIDO_PENDENTE_IGUAL };
      }

      const solicitacao = await prisma.solicitacaoDeAlteracao.create({
        data: {
          motoboyId: user.motoboy.id,
          tipo: "REGISTRO_ESQUECIDO",
          dataReferenciaAlvo,
          lojaNovaId: dados.lojaId,
          localEntregaNovoId: dados.localEntregaId,
          quantidadeNova: Number(dados.quantidadeNova),
          valorUnitarioProposto: local.valor,
          motivo: dados.motivo,
        },
      });

      revalidatePath("/motoboy/solicitacoes");
      return { ok: true, data: { id: solicitacao.id } };
    }

    const registro = await prisma.registroDeEntrega.findFirst({
      where: { id: dados.registroId, motoboyId: user.motoboy.id },
      select: {
        dataReferencia: true,
        quantidade: true,
        lojaId: true,
        localEntregaId: true,
      },
    });
    if (!registro) {
      return { ok: false, error: ERRO_REGISTRO_SUMIU };
    }

    if (registro.dataReferencia.getTime() === hoje.getTime()) {
      return { ok: false, error: ERRO_REGISTRO_DE_HOJE };
    }

    const pendenteExistente = await prisma.solicitacaoDeAlteracao.findFirst({
      where: { registroId: dados.registroId, status: "PENDENTE" },
    });
    if (pendenteExistente) {
      return { ok: false, error: ERRO_PENDENTE_DUPLICADA };
    }

    if (dados.tipo === "CORRECAO_QUANTIDADE") {
      const quantidadeNova = Number(dados.quantidadeNova);
      if (quantidadeNova === registro.quantidade) {
        return { ok: false, error: ERRO_QUANTIDADE_IGUAL };
      }

      const solicitacao = await prisma.solicitacaoDeAlteracao.create({
        data: {
          motoboyId: user.motoboy.id,
          tipo: "CORRECAO_QUANTIDADE",
          registroId: dados.registroId,
          dataReferenciaAlvo: registro.dataReferencia,
          quantidadeNova,
          motivo: dados.motivo,
        },
      });

      revalidatePath("/motoboy/solicitacoes");
      return { ok: true, data: { id: solicitacao.id } };
    }

    if (dados.tipo === "CORRECAO_LOJA_LOCAL") {
      const lojaNovaId = dados.lojaNovaId || null;
      const localEntregaNovoId = dados.localEntregaNovoId || null;

      if (!lojaNovaId && !localEntregaNovoId) {
        return { ok: false, error: ERRO_LOJA_LOCAL_VAZIOS };
      }

      if (lojaNovaId === registro.lojaId && localEntregaNovoId === registro.localEntregaId) {
        return { ok: false, error: ERRO_SEM_MUDANCA };
      }

      let valorUnitarioProposto:
        NonNullable<Awaited<ReturnType<typeof validarLocalDaCidade>>>["valor"] | null = null;

      if (lojaNovaId) {
        const lojaValida = await validarLojaDoMotoboy(user.motoboy.id, lojaNovaId);
        if (!lojaValida) {
          return { ok: false, error: ERRO_LOJA_NAO_ASSOCIADA };
        }
      }

      if (localEntregaNovoId) {
        const local = await validarLocalDaCidade(user.motoboy.cidadeId, localEntregaNovoId);
        if (!local) {
          return { ok: false, error: ERRO_LOCAL_INVALIDO };
        }
        valorUnitarioProposto = local.valor;
      }

      const solicitacao = await prisma.solicitacaoDeAlteracao.create({
        data: {
          motoboyId: user.motoboy.id,
          tipo: "CORRECAO_LOJA_LOCAL",
          registroId: dados.registroId,
          dataReferenciaAlvo: registro.dataReferencia,
          lojaNovaId: lojaNovaId ?? undefined,
          localEntregaNovoId: localEntregaNovoId ?? undefined,
          valorUnitarioProposto: valorUnitarioProposto ?? undefined,
          motivo: dados.motivo,
        },
      });

      revalidatePath("/motoboy/solicitacoes");
      return { ok: true, data: { id: solicitacao.id } };
    }

    // dados.tipo === "EXCLUSAO"
    const solicitacao = await prisma.solicitacaoDeAlteracao.create({
      data: {
        motoboyId: user.motoboy.id,
        tipo: "EXCLUSAO",
        registroId: dados.registroId,
        dataReferenciaAlvo: registro.dataReferencia,
        motivo: dados.motivo,
      },
    });

    revalidatePath("/motoboy/solicitacoes");
    return { ok: true, data: { id: solicitacao.id } };
  } catch (error) {
    return toActionResult(error);
  }
}

export async function cancelarSolicitacao(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireRole("MOTOBOY");

    const parsed = cancelarSolicitacaoSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
    }

    const solicitacao = await prisma.solicitacaoDeAlteracao.findFirst({
      where: { id: parsed.data.solicitacaoId, motoboyId: user.motoboy.id },
      select: { status: true },
    });
    if (!solicitacao) {
      return { ok: false, error: ERRO_SOLICITACAO_SUMIU };
    }

    if (solicitacao.status !== "PENDENTE") {
      return { ok: false, error: ERRO_SO_CANCELA_PENDENTE };
    }

    const cancelada = await prisma.solicitacaoDeAlteracao.updateMany({
      where: { id: parsed.data.solicitacaoId, motoboyId: user.motoboy.id, status: "PENDENTE" },
      data: { status: "CANCELADA" },
    });
    if (cancelada.count !== 1) {
      return { ok: false, error: ERRO_SO_CANCELA_PENDENTE };
    }

    revalidatePath("/motoboy/solicitacoes");
    return { ok: true, data: undefined };
  } catch (error) {
    return toActionResult(error);
  }
}

export async function aprovarSolicitacao(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireRole("ADMIN");

    const parsed = aprovarSolicitacaoSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
    }

    const solicitacao = await prisma.solicitacaoDeAlteracao.findUnique({
      where: { id: parsed.data.solicitacaoId },
    });
    if (!solicitacao) {
      return { ok: false, error: ERRO_SOLICITACAO_INEXISTENTE };
    }
    if (solicitacao.status !== "PENDENTE") {
      return { ok: false, error: ERRO_JA_DECIDIDA };
    }
    if (solicitacao.tipo !== "REGISTRO_ESQUECIDO" && !solicitacao.registroId) {
      return { ok: false, error: ERRO_REGISTRO_NAO_EXISTE_MAIS };
    }

    const aplicada = await prisma.$transaction(async (tx) => {
      // Reivindica a solicitação antes de aplicar: duas aprovações simultâneas
      // (ou aprovar x cancelar) não aplicam a mesma alteração duas vezes.
      const reivindicada = await tx.solicitacaoDeAlteracao.updateMany({
        where: { id: solicitacao.id, status: "PENDENTE" },
        data: {
          status: "APROVADA",
          respostaAdmin: parsed.data.respostaAdmin?.trim() || null,
          decididoPorId: user.id,
          decididoEm: new Date(),
        },
      });
      if (reivindicada.count !== 1) return false;

      if (solicitacao.tipo === "CORRECAO_QUANTIDADE") {
        const registro = await tx.registroDeEntrega.findUniqueOrThrow({
          where: { id: solicitacao.registroId! },
          select: { valorUnitarioAplicado: true },
        });
        await tx.registroDeEntrega.update({
          where: { id: solicitacao.registroId! },
          data: {
            quantidade: solicitacao.quantidadeNova!,
            valorTotalAplicado: registro.valorUnitarioAplicado.times(solicitacao.quantidadeNova!),
          },
        });
      } else if (solicitacao.tipo === "CORRECAO_LOJA_LOCAL") {
        const registro = await tx.registroDeEntrega.findUniqueOrThrow({
          where: { id: solicitacao.registroId! },
          select: { quantidade: true },
        });
        await tx.registroDeEntrega.update({
          where: { id: solicitacao.registroId! },
          data: {
            ...(solicitacao.lojaNovaId ? { lojaId: solicitacao.lojaNovaId } : {}),
            ...(solicitacao.localEntregaNovoId
              ? {
                  localEntregaId: solicitacao.localEntregaNovoId,
                  valorUnitarioAplicado: solicitacao.valorUnitarioProposto!,
                  valorTotalAplicado: solicitacao.valorUnitarioProposto!.times(registro.quantidade),
                }
              : {}),
          },
        });
      } else if (solicitacao.tipo === "EXCLUSAO") {
        await tx.registroDeEntrega.delete({ where: { id: solicitacao.registroId! } });
      } else {
        await tx.registroDeEntrega.create({
          data: {
            motoboyId: solicitacao.motoboyId,
            lojaId: solicitacao.lojaNovaId!,
            localEntregaId: solicitacao.localEntregaNovoId!,
            quantidade: solicitacao.quantidadeNova!,
            valorUnitarioAplicado: solicitacao.valorUnitarioProposto!,
            valorTotalAplicado: solicitacao.valorUnitarioProposto!.times(
              solicitacao.quantidadeNova!,
            ),
            dataReferencia: solicitacao.dataReferenciaAlvo,
          },
        });
      }
      return true;
    });
    if (!aplicada) {
      return { ok: false, error: ERRO_JA_DECIDIDA };
    }

    revalidatePath("/admin/solicitacoes");
    revalidatePath("/motoboy/solicitacoes");
    return { ok: true, data: undefined };
  } catch (error) {
    return toActionResult(error);
  }
}

export async function rejeitarSolicitacao(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireRole("ADMIN");

    const parsed = rejeitarSolicitacaoSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
    }

    const solicitacao = await prisma.solicitacaoDeAlteracao.findUnique({
      where: { id: parsed.data.solicitacaoId },
      select: { status: true },
    });
    if (!solicitacao) {
      return { ok: false, error: ERRO_SOLICITACAO_INEXISTENTE };
    }
    if (solicitacao.status !== "PENDENTE") {
      return { ok: false, error: ERRO_JA_DECIDIDA };
    }

    const rejeitada = await prisma.solicitacaoDeAlteracao.updateMany({
      where: { id: parsed.data.solicitacaoId, status: "PENDENTE" },
      data: {
        status: "REJEITADA",
        respostaAdmin: parsed.data.respostaAdmin,
        decididoPorId: user.id,
        decididoEm: new Date(),
      },
    });
    if (rejeitada.count !== 1) {
      return { ok: false, error: ERRO_JA_DECIDIDA };
    }

    revalidatePath("/admin/solicitacoes");
    revalidatePath("/motoboy/solicitacoes");
    return { ok: true, data: undefined };
  } catch (error) {
    return toActionResult(error);
  }
}
