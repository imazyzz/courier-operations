import { somarDias } from "@/lib/data-referencia";
import { prisma } from "@/lib/prisma";
import { dataReferenciaParaInput } from "@/features/faturamento/filtros";

import { TRABALHO, escolhaDaLinha } from "./funcionarios";
import type { PessoaDaGrade } from "./grade-escala";

/** Dados da grade de lançar escala (spec 0010/0011/0012), por semana. */
type Escala = Record<string, Record<string, string>>;
type LojaAtiva = { id: string; nome: string; cidadeId: string; cidade: { nome: string } };

export function buscarLojasAtivasComCidade(): Promise<LojaAtiva[]> {
  return prisma.loja.findMany({
    where: { ativa: true },
    orderBy: { nome: "asc" },
    select: { id: true, nome: true, cidadeId: true, cidade: { select: { nome: true } } },
  });
}

const rotuloComCidade = (loja: LojaAtiva) => `${loja.nome} (${loja.cidade.nome})`;

export async function gradeDeMotoboys(
  segunda: Date,
  lojasAtivas: LojaAtiva[],
): Promise<{ pessoas: PessoaDaGrade[]; escala: Escala }> {
  const [motoboys, linhas] = await Promise.all([
    prisma.motoboy.findMany({
      where: { status: "ATIVO" },
      orderBy: { nome: "asc" },
      select: {
        id: true,
        nome: true,
        cidadeId: true,
        cidade: { select: { nome: true } },
        lojas: {
          where: { loja: { ativa: true } },
          select: { loja: { select: { id: true, nome: true, cidadeId: true } } },
        },
      },
    }),
    prisma.escalaDia.findMany({
      where: {
        dataReferencia: { gte: segunda, lt: somarDias(segunda, 7) },
        motoboy: { status: "ATIVO" },
      },
      select: {
        motoboyId: true,
        dataReferencia: true,
        situacao: true,
        lojaId: true,
        loja: { select: { nome: true } },
      },
    }),
  ]);

  const pessoas: PessoaDaGrade[] = motoboys.map((motoboy) => ({
    id: motoboy.id,
    nome: motoboy.nome,
    grupo: motoboy.cidade.nome,
    opcoes: motoboy.lojas
      .map((item) => item.loja)
      .filter((loja) => loja.cidadeId === motoboy.cidadeId)
      .map((loja) => ({ valor: loja.id, rotulo: loja.nome }))
      .sort((a, b) => a.rotulo.localeCompare(b.rotulo, "pt-BR")),
    // Empréstimo do dia (spec 0011): qualquer loja ativa de outra cidade.
    outras: lojasAtivas
      .filter((loja) => loja.cidadeId !== motoboy.cidadeId)
      .map((loja) => ({ valor: loja.id, rotulo: rotuloComCidade(loja) })),
  }));
  const porId = new Map(pessoas.map((pessoa) => [pessoa.id, pessoa]));

  const escala: Escala = {};
  for (const linha of linhas) {
    const data = dataReferenciaParaInput(linha.dataReferencia);
    const escolha = linha.situacao === "FOLGA" ? "FOLGA" : linha.lojaId;
    if (!escolha) continue;
    escala[data] = { ...escala[data], [linha.motoboyId]: escolha };

    // Loja gravada que deixou de ser válida (inativada, desassociada): mostra
    // mesmo assim, para o admin ver e trocar; o servidor recusa salvá-la de novo.
    const pessoa = porId.get(linha.motoboyId);
    const conhecida =
      pessoa && [...pessoa.opcoes, ...pessoa.outras].some((o) => o.valor === escolha);
    if (pessoa && linha.lojaId && !conhecida) {
      pessoa.opcoes.push({
        valor: linha.lojaId,
        rotulo: `${linha.loja?.nome ?? "Loja"} (indisponível)`,
      });
    }
  }

  return { pessoas, escala };
}

export async function gradeDeFuncionarios(
  segunda: Date,
  lojasAtivas: LojaAtiva[],
): Promise<{ pessoas: PessoaDaGrade[]; escala: Escala }> {
  const [funcionarios, linhas] = await Promise.all([
    prisma.funcionario.findMany({
      where: { ativo: true },
      orderBy: { nome: "asc" },
      select: { id: true, nome: true, lojaId: true, loja: { select: { nome: true } } },
    }),
    prisma.escalaFuncionarioDia.findMany({
      where: {
        dataReferencia: { gte: segunda, lt: somarDias(segunda, 7) },
        funcionario: { ativo: true },
      },
      select: {
        funcionarioId: true,
        dataReferencia: true,
        situacao: true,
        lojaId: true,
        loja: { select: { nome: true } },
      },
    }),
  ]);

  const pessoas: PessoaDaGrade[] = funcionarios.map((funcionario) => ({
    id: funcionario.id,
    nome: funcionario.nome,
    grupo: funcionario.loja.nome,
    opcoes: [{ valor: TRABALHO, rotulo: "Trabalho" }],
    outras: lojasAtivas
      .filter((loja) => loja.id !== funcionario.lojaId)
      .map((loja) => ({ valor: loja.id, rotulo: rotuloComCidade(loja) })),
  }));
  const porId = new Map(pessoas.map((pessoa) => [pessoa.id, pessoa]));

  const escala: Escala = {};
  for (const linha of linhas) {
    const data = dataReferenciaParaInput(linha.dataReferencia);
    const escolha = escolhaDaLinha(linha);
    escala[data] = { ...escala[data], [linha.funcionarioId]: escolha };

    // Outra unidade que foi inativada: mostra para trocar; o servidor recusa salvá-la de novo.
    const pessoa = porId.get(linha.funcionarioId);
    if (pessoa && linha.lojaId && !pessoa.outras.some((o) => o.valor === escolha)) {
      pessoa.outras.push({
        valor: linha.lojaId,
        rotulo: `${linha.loja?.nome ?? "Loja"} (indisponível)`,
      });
    }
  }

  return { pessoas, escala };
}
