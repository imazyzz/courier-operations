"use server";

import { revalidatePath } from "next/cache";

import { Prisma } from "../../../generated/client";
import { inicioDaSemana, somarDias } from "@/lib/data-referencia";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { AuthError, requireEditorDeEscala } from "@/lib/session";
import { dataDeInputParaReferencia } from "@/features/faturamento/filtros";
import {
  erroDeEscolhaFuncionario,
  linhaDaEscolha,
  linhasDeFuncionarioParaCopiar,
  type FuncionarioParaValidar,
} from "./funcionarios";
import {
  FOLGA,
  copiarSemanaAnteriorSchema,
  erroDeEscolha,
  linhasParaCopiar,
  salvarEscalaDoDiaSchema,
  type LojasAtivas,
  type MotoboyParaValidar,
} from "./schemas";

type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

function toActionResult(error: unknown): ActionResult<never> {
  if (error instanceof AuthError) {
    return { ok: false, error: "Você não tem permissão para fazer isso." };
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return {
      ok: false,
      error: "Outra pessoa salvou este dia ao mesmo tempo. Recarregue a página.",
    };
  }

  logger.error({ err: error }, "Falha inesperada em action de escala");
  return { ok: false, error: "Não foi possível concluir a ação. Tente novamente." };
}

function revalidarTelasDeEscala() {
  revalidatePath("/admin/escala");
  revalidatePath("/admin/motoboys", "layout");
  revalidatePath("/admin");
  revalidatePath("/motoboy");
  revalidatePath("/funcionario", "layout");
}

async function motoboysParaValidar(where: {
  id?: { in: string[] };
  status?: "ATIVO";
}): Promise<MotoboyParaValidar[]> {
  const motoboys = await prisma.motoboy.findMany({
    where,
    select: {
      id: true,
      nome: true,
      status: true,
      cidadeId: true,
      lojas: { select: { loja: { select: { id: true, ativa: true, cidadeId: true } } } },
    },
  });
  return motoboys.map((motoboy) => ({
    ...motoboy,
    lojas: motoboy.lojas.map((item) => item.loja),
  }));
}

async function buscarLojasAtivas(): Promise<LojasAtivas> {
  const lojas = await prisma.loja.findMany({
    where: { ativa: true },
    select: { id: true, cidadeId: true },
  });
  return new Map(lojas.map((loja) => [loja.id, loja.cidadeId]));
}

/** Grava o dia inteiro dos motoboys enviados (AC-2): substitui as linhas deles naquele dia. */
export async function salvarEscalaDoDia(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireEditorDeEscala();

    const parsed = salvarEscalaDoDiaSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
    }

    const dataReferencia = dataDeInputParaReferencia(parsed.data.data);
    if (!dataReferencia) return { ok: false, error: "Data inválida." };

    const { itens } = parsed.data;
    const motoboyIds = itens.map((item) => item.id);
    const [motoboys, lojasAtivas] = await Promise.all([
      motoboysParaValidar({ id: { in: motoboyIds } }),
      buscarLojasAtivas(),
    ]);
    const porId = new Map(motoboys.map((m) => [m.id, m]));

    for (const item of itens) {
      const erro = erroDeEscolha(porId.get(item.id), item.escolha, lojasAtivas);
      if (erro) return { ok: false, error: erro };
    }

    const linhas = itens.flatMap(({ id: motoboyId, escolha }) =>
      escolha === null
        ? []
        : [
            {
              motoboyId,
              dataReferencia,
              situacao: escolha === FOLGA ? ("FOLGA" as const) : ("TRABALHO" as const),
              lojaId: escolha === FOLGA ? null : escolha,
              definidoPorId: user.id,
            },
          ],
    );

    await prisma.$transaction([
      prisma.escalaDia.deleteMany({ where: { dataReferencia, motoboyId: { in: motoboyIds } } }),
      prisma.escalaDia.createMany({ data: linhas }),
    ]);

    revalidarTelasDeEscala();
    return { ok: true, data: undefined };
  } catch (error) {
    return toActionResult(error);
  }
}

/** Preenche os dias ainda não definidos da semana com a semana anterior (AC-4). */
export async function copiarSemanaAnterior(
  input: unknown,
): Promise<ActionResult<{ copiadas: number }>> {
  try {
    const user = await requireEditorDeEscala();

    const parsed = copiarSemanaAnteriorSchema.safeParse(input);
    const referencia = parsed.success ? dataDeInputParaReferencia(parsed.data.semana) : null;
    if (!referencia) return { ok: false, error: "Semana inválida." };

    const segunda = inicioDaSemana(referencia);

    const [semanaAnterior, jaDefinidas, motoboys, lojasAtivas] = await Promise.all([
      prisma.escalaDia.findMany({
        where: { dataReferencia: { gte: somarDias(segunda, -7), lt: segunda } },
        select: { motoboyId: true, dataReferencia: true, situacao: true, lojaId: true },
      }),
      prisma.escalaDia.findMany({
        where: { dataReferencia: { gte: segunda, lt: somarDias(segunda, 7) } },
        select: { motoboyId: true, dataReferencia: true },
      }),
      motoboysParaValidar({ status: "ATIVO" }),
      buscarLojasAtivas(),
    ]);

    const linhas = linhasParaCopiar(semanaAnterior, jaDefinidas, motoboys, lojasAtivas);
    // skipDuplicates: se outro admin lançou o mesmo motoboy/dia nesse meio tempo, mantém o dele.
    const { count } = await prisma.escalaDia.createMany({
      data: linhas.map((linha) => ({ ...linha, definidoPorId: user.id })),
      skipDuplicates: true,
    });

    revalidarTelasDeEscala();
    return { ok: true, data: { copiadas: count } };
  } catch (error) {
    return toActionResult(error);
  }
}

async function funcionariosParaValidar(where: {
  id?: { in: string[] };
  ativo?: true;
}): Promise<FuncionarioParaValidar[]> {
  return prisma.funcionario.findMany({
    where,
    select: { id: true, nome: true, ativo: true, lojaId: true },
  });
}

/** Grava o dia dos funcionários enviados (spec 0012): trabalho, folga ou outra unidade. */
export async function salvarEscalaDeFuncionariosDoDia(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireEditorDeEscala();

    const parsed = salvarEscalaDoDiaSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
    }

    const dataReferencia = dataDeInputParaReferencia(parsed.data.data);
    if (!dataReferencia) return { ok: false, error: "Data inválida." };

    const { itens } = parsed.data;
    const funcionarioIds = itens.map((item) => item.id);
    const [funcionarios, lojasAtivas] = await Promise.all([
      funcionariosParaValidar({ id: { in: funcionarioIds } }),
      buscarLojasAtivas(),
    ]);
    const porId = new Map(funcionarios.map((f) => [f.id, f]));

    const linhas = [];
    for (const { id, escolha } of itens) {
      const funcionario = porId.get(id);
      const erro = erroDeEscolhaFuncionario(funcionario, escolha, lojasAtivas);
      if (erro) return { ok: false, error: erro };
      if (funcionario && escolha !== null) {
        linhas.push({
          funcionarioId: id,
          dataReferencia,
          ...linhaDaEscolha(funcionario, escolha),
          definidoPorId: user.id,
        });
      }
    }

    await prisma.$transaction([
      prisma.escalaFuncionarioDia.deleteMany({
        where: { dataReferencia, funcionarioId: { in: funcionarioIds } },
      }),
      prisma.escalaFuncionarioDia.createMany({ data: linhas }),
    ]);

    revalidarTelasDeEscala();
    return { ok: true, data: undefined };
  } catch (error) {
    return toActionResult(error);
  }
}

/** "Copiar semana anterior" dos funcionários (mesma regra dos motoboys). */
export async function copiarSemanaAnteriorDeFuncionarios(
  input: unknown,
): Promise<ActionResult<{ copiadas: number }>> {
  try {
    const user = await requireEditorDeEscala();

    const parsed = copiarSemanaAnteriorSchema.safeParse(input);
    const referencia = parsed.success ? dataDeInputParaReferencia(parsed.data.semana) : null;
    if (!referencia) return { ok: false, error: "Semana inválida." };

    const segunda = inicioDaSemana(referencia);

    const [semanaAnterior, jaDefinidas, funcionarios, lojasAtivas] = await Promise.all([
      prisma.escalaFuncionarioDia.findMany({
        where: { dataReferencia: { gte: somarDias(segunda, -7), lt: segunda } },
        select: { funcionarioId: true, dataReferencia: true, situacao: true, lojaId: true },
      }),
      prisma.escalaFuncionarioDia.findMany({
        where: { dataReferencia: { gte: segunda, lt: somarDias(segunda, 7) } },
        select: { funcionarioId: true, dataReferencia: true },
      }),
      funcionariosParaValidar({ ativo: true }),
      buscarLojasAtivas(),
    ]);

    const linhas = linhasDeFuncionarioParaCopiar(
      semanaAnterior,
      jaDefinidas,
      funcionarios,
      lojasAtivas,
    );
    const { count } = await prisma.escalaFuncionarioDia.createMany({
      data: linhas.map((linha) => ({ ...linha, definidoPorId: user.id })),
      skipDuplicates: true,
    });

    revalidarTelasDeEscala();
    return { ok: true, data: { copiadas: count } };
  } catch (error) {
    return toActionResult(error);
  }
}
