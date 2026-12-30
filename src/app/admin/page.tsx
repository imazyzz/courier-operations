import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Inbox } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { dataReferenciaDeHoje } from "@/lib/data-referencia";
import { cn } from "@/lib/utils";

import { divergenciasDaEscala } from "@/features/escala/escala";
import { FiltroBar } from "@/features/faturamento/filtro-bar";
import {
  dataReferenciaParaInput,
  formatoData,
  formatoMoeda,
  parsearFiltroPeriodo,
  type SearchParamsCru,
} from "@/features/faturamento/filtros";
import { atalhosDePeriodo, periodoAnterior, variacaoPercentual } from "@/features/painel/metricas";
import { RankingBarras } from "@/features/painel/ranking-barras";

const LIMITE_NOMES_SEM_ENTREGA = 10;
const LIMITE_DIVERGENCIAS = 10;

const ROTULO_DIVERGENCIA = {
  SEM_ENTREGA: "escalado sem entrega",
  TRABALHOU_NA_FOLGA: "trabalhou na folga",
} as const;

const ROTULO_TIPO: Record<string, string> = {
  CORRECAO_QUANTIDADE: "correção de quantidade",
  CORRECAO_LOJA_LOCAL: "correção de loja/local",
  EXCLUSAO: "exclusão",
  REGISTRO_ESQUECIDO: "entrega esquecida",
};

function Variacao({ valor }: { valor: number | null }) {
  if (valor === null) {
    return <span className="text-xs text-muted-foreground">— sem base no período anterior</span>;
  }
  const subiu = valor >= 0;
  const Icone = subiu ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-xs font-semibold",
        subiu ? "text-success" : "text-destructive",
      )}
    >
      <Icone aria-hidden="true" className="size-3.5" />
      {subiu ? "+" : ""}
      {valor}% vs. período anterior
    </span>
  );
}

export default async function AdminHomePage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsCru>;
}) {
  const filtro = parsearFiltroPeriodo(await searchParams);
  const anterior = periodoAnterior(filtro.de, filtro.ate);
  const somenteAtivos = { motoboy: { status: "ATIVO" as const } };
  const hoje = dataReferenciaDeHoje();
  // Divergências só até hoje: dia futuro ainda não tem como divergir.
  const ateDivergencias = filtro.ate < hoje ? filtro.ate : hoje;
  const periodoDivergencias = {
    dataReferencia: { gte: filtro.de, lte: ateDivergencias },
    ...somenteAtivos,
  };

  const [motoboysAtivos, agrupado, totaisAnteriores, pendentesPorTipo, escalas, entregasPorDia] =
    await Promise.all([
      prisma.motoboy.findMany({
        where: { status: "ATIVO" },
        orderBy: { nome: "asc" },
        select: { id: true, nome: true, cidade: { select: { nome: true } } },
      }),
      prisma.registroDeEntrega.groupBy({
        by: ["motoboyId"],
        where: { dataReferencia: { gte: filtro.de, lte: filtro.ate }, ...somenteAtivos },
        _sum: { quantidade: true, valorTotalAplicado: true },
      }),
      prisma.registroDeEntrega.aggregate({
        where: { dataReferencia: { gte: anterior.de, lte: anterior.ate }, ...somenteAtivos },
        _sum: { quantidade: true, valorTotalAplicado: true },
      }),
      prisma.solicitacaoDeAlteracao.groupBy({
        by: ["tipo"],
        where: { status: "PENDENTE" },
        _count: { _all: true },
      }),
      prisma.escalaDia.findMany({
        where: periodoDivergencias,
        select: { motoboyId: true, dataReferencia: true, situacao: true },
      }),
      prisma.registroDeEntrega.groupBy({
        by: ["motoboyId", "dataReferencia"],
        where: periodoDivergencias,
        _sum: { quantidade: true },
      }),
    ]);

  const gruposPorMotoboy = new Map(agrupado.map((grupo) => [grupo.motoboyId, grupo]));

  const ranking = motoboysAtivos
    .map((motoboy) => {
      const grupo = gruposPorMotoboy.get(motoboy.id);
      return {
        motoboyId: motoboy.id,
        nome: motoboy.nome,
        cidadeNome: motoboy.cidade.nome,
        quantidade: grupo?._sum.quantidade ?? 0,
        valorTotal: Number(grupo?._sum.valorTotalAplicado ?? 0),
      };
    })
    .sort((a, b) => b.quantidade - a.quantidade || a.nome.localeCompare(b.nome));

  const totalEntregas = ranking.reduce((soma, linha) => soma + linha.quantidade, 0);
  const totalFaturamento = ranking.reduce((soma, linha) => soma + linha.valorTotal, 0);
  const entregasAnteriores = totaisAnteriores._sum.quantidade ?? 0;
  const faturamentoAnterior = Number(totaisAnteriores._sum.valorTotalAplicado ?? 0);
  const comEntrega = ranking.filter((linha) => linha.quantidade > 0);
  const semEntrega = ranking.filter((linha) => linha.quantidade === 0);
  const nomesSemEntrega = semEntrega.slice(0, LIMITE_NOMES_SEM_ENTREGA);
  const outrosSemEntrega = semEntrega.length - nomesSemEntrega.length;

  const totalPendentes = pendentesPorTipo.reduce((soma, grupo) => soma + grupo._count._all, 0);
  const resumoPendentes = pendentesPorTipo
    .map((grupo) => `${grupo._count._all} ${ROTULO_TIPO[grupo.tipo] ?? grupo.tipo}`)
    .join(" · ");

  const periodoQuery = new URLSearchParams({
    de: dataReferenciaParaInput(filtro.de),
    ate: dataReferenciaParaInput(filtro.ate),
  }).toString();

  const atalhos = atalhosDePeriodo(hoje);

  const nomePorMotoboy = new Map(motoboysAtivos.map((motoboy) => [motoboy.id, motoboy.nome]));
  const divergencias = divergenciasDaEscala(
    escalas,
    entregasPorDia.map((linha) => ({
      motoboyId: linha.motoboyId,
      dataReferencia: linha.dataReferencia,
      quantidade: linha._sum.quantidade ?? 0,
    })),
    hoje,
  );
  const divergenciasVisiveis = divergencias.slice(0, LIMITE_DIVERGENCIAS);
  const outrasDivergencias = divergencias.length - divergenciasVisiveis.length;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Painel</h1>
          <p className="text-sm text-muted-foreground">
            O que precisa de você e como foi o período.
          </p>
        </div>
        <nav aria-label="Atalhos de período" className="flex rounded-xl bg-muted p-1">
          {atalhos.map((atalho) => {
            const ativo =
              atalho.de.getTime() === filtro.de.getTime() &&
              atalho.ate.getTime() === filtro.ate.getTime();
            const query = new URLSearchParams({
              de: dataReferenciaParaInput(atalho.de),
              ate: dataReferenciaParaInput(atalho.ate),
            });
            return (
              <Link
                key={atalho.rotulo}
                href={`/admin?${query.toString()}`}
                aria-current={ativo ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center rounded-lg px-3.5 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  ativo
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {atalho.rotulo}
              </Link>
            );
          })}
        </nav>
      </div>

      <details className="group rounded-xl text-sm">
        <summary className="w-fit cursor-pointer rounded-md font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
          Período personalizado
        </summary>
        <div className="mt-3">
          <FiltroBar basePath="/admin" motoboyId={undefined} de={filtro.de} ate={filtro.ate} />
        </div>
      </details>

      {totalPendentes > 0 && (
        <section
          aria-label="Pendências"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-accent bg-background p-4 shadow-card"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-accent/15 text-primary">
              <Inbox aria-hidden="true" className="size-5" />
            </span>
            <div>
              <p className="font-bold">
                {totalPendentes}{" "}
                {totalPendentes === 1
                  ? "solicitação aguardando você"
                  : "solicitações aguardando você"}
              </p>
              <p className="text-sm text-muted-foreground">{resumoPendentes}</p>
            </div>
          </div>
          <Link
            href="/admin/solicitacoes"
            className={cn(
              buttonVariants(),
              "rounded-xl bg-accent px-5 font-bold text-accent-foreground hover:bg-accent/85",
            )}
          >
            Revisar
          </Link>
        </section>
      )}

      {motoboysAtivos.length === 0 ? (
        <Card>
          <CardContent className="text-sm text-muted-foreground">
            Nenhum motoboy ativo cadastrado ainda.
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Card size="sm">
              <CardContent className="flex flex-col gap-1">
                <span className="text-sm text-muted-foreground">Entregas</span>
                <span className="text-2xl font-bold tabular-nums">{totalEntregas}</span>
                <Variacao valor={variacaoPercentual(totalEntregas, entregasAnteriores)} />
              </CardContent>
            </Card>
            <Card size="sm">
              <CardContent className="flex flex-col gap-1">
                <span className="text-sm text-muted-foreground">Faturamento</span>
                <span className="text-2xl font-bold tabular-nums">
                  {formatoMoeda.format(totalFaturamento)}
                </span>
                <Variacao valor={variacaoPercentual(totalFaturamento, faturamentoAnterior)} />
              </CardContent>
            </Card>
            <Card size="sm">
              <CardContent className="flex flex-col gap-1">
                <span className="text-sm text-muted-foreground">Motoboys ativos</span>
                <span className="text-2xl font-bold tabular-nums">{motoboysAtivos.length}</span>
                <span
                  className={cn(
                    "text-xs font-semibold",
                    semEntrega.length > 0 ? "text-warning" : "text-muted-foreground",
                  )}
                >
                  {semEntrega.length} sem entrega no período
                </span>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-[3fr_2fr]">
            <Card>
              <CardContent>
                <h2 className="mb-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  Ranking do período
                </h2>
                {comEntrega.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhuma entrega no período.</p>
                ) : (
                  <RankingBarras linhas={comEntrega} periodoQuery={periodoQuery} />
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <h2 className="mb-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  Precisa de atenção
                </h2>
                {semEntrega.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Todos os motoboys ativos entregaram no período.
                  </p>
                ) : (
                  <ul className="divide-y divide-border">
                    {nomesSemEntrega.map((linha) => (
                      <li key={linha.motoboyId} className="flex justify-between gap-3 py-2 text-sm">
                        <span className="font-medium">{linha.nome}</span>
                        <span className="font-semibold text-warning">sem entrega</span>
                      </li>
                    ))}
                    {outrosSemEntrega > 0 && (
                      <li className="py-2 text-sm text-muted-foreground">
                        +{outrosSemEntrega} outros
                      </li>
                    )}
                  </ul>
                )}

                {divergencias.length > 0 && (
                  <>
                    <h3 className="mt-4 mb-1 text-xs font-bold tracking-wide text-muted-foreground uppercase">
                      Escala × entregas
                    </h3>
                    <ul className="divide-y divide-border">
                      {divergenciasVisiveis.map((item) => (
                        <li
                          key={`${item.motoboyId}-${item.dataReferencia.getTime()}`}
                          className="flex justify-between gap-3 py-2 text-sm"
                        >
                          <Link
                            href={`/admin/motoboys/${item.motoboyId}?${periodoQuery}`}
                            className="rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                          >
                            {nomePorMotoboy.get(item.motoboyId)} ·{" "}
                            {formatoData.format(item.dataReferencia)}
                          </Link>
                          <span className="font-semibold text-warning">
                            {ROTULO_DIVERGENCIA[item.estado]}
                          </span>
                        </li>
                      ))}
                      {outrasDivergencias > 0 && (
                        <li className="py-2 text-sm text-muted-foreground">
                          +{outrasDivergencias} outras
                        </li>
                      )}
                    </ul>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
