import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { dataReferenciaDeHoje, somarDias } from "@/lib/data-referencia";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";

import type { EstadoDoDia } from "@/features/escala/escala";
import { historicoDoPeriodo } from "@/features/escala/historico";
import { FiltroBar } from "@/features/faturamento/filtro-bar";
import {
  dataReferenciaParaInput,
  parsearFiltroPeriodo,
  type SearchParamsCru,
} from "@/features/faturamento/filtros";
import { atalhosDePeriodo } from "@/features/painel/metricas";

// dataReferencia é meia noite UTC do dia de São Paulo: formatar em UTC lê o
// mesmo dia de calendário (ver src/app/motoboy/page.tsx).
const formatoDia = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
});

const ESTADO: Record<
  EstadoDoDia,
  { rotulo: string; variant: "success" | "warning" | "secondary" | "outline" }
> = {
  TRABALHOU: { rotulo: "Trabalhou", variant: "success" },
  ESCALADO: { rotulo: "Escalado", variant: "outline" },
  SEM_ENTREGA: { rotulo: "Escalado sem entrega", variant: "warning" },
  FOLGA: { rotulo: "Folga", variant: "secondary" },
  TRABALHOU_NA_FOLGA: { rotulo: "Trabalhou na folga", variant: "warning" },
  SEM_ESCALA: { rotulo: "Sem escala", variant: "outline" },
};

const MAX_DIAS_DO_PERIODO = 366;

export default async function MotoboyHistoricoPage({
  params,
  searchParams,
}: {
  params: Promise<{ motoboyId: string }>;
  searchParams: Promise<SearchParamsCru>;
}) {
  const { motoboyId } = await params;
  const informado = parsearFiltroPeriodo(await searchParams);
  // Limita a um ano: o histórico monta uma linha por dia do período.
  const limite = somarDias(informado.ate, -(MAX_DIAS_DO_PERIODO - 1));
  const filtro = { ...informado, de: informado.de < limite ? limite : informado.de };
  const noPeriodo = { motoboyId, dataReferencia: { gte: filtro.de, lte: filtro.ate } };

  const [motoboy, escalas, registros] = await Promise.all([
    prisma.motoboy.findUnique({
      where: { id: motoboyId },
      select: { nome: true, status: true, cidade: { select: { nome: true } } },
    }),
    prisma.escalaDia.findMany({
      where: noPeriodo,
      select: { dataReferencia: true, situacao: true, loja: { select: { nome: true } } },
    }),
    prisma.registroDeEntrega.findMany({
      where: noPeriodo,
      select: { dataReferencia: true, quantidade: true },
    }),
  ]);

  if (!motoboy) {
    notFound();
  }

  const hoje = dataReferenciaDeHoje();
  const { dias, resumo } = historicoDoPeriodo(
    filtro.de,
    filtro.ate,
    hoje,
    escalas.map((escala) => ({
      dataReferencia: escala.dataReferencia,
      situacao: escala.situacao,
      lojaNome: escala.loja?.nome ?? null,
    })),
    registros,
  );

  const basePath = `/admin/motoboys/${motoboyId}`;
  const kpis = [
    { rotulo: "Dias trabalhados", valor: resumo.diasTrabalhados },
    { rotulo: "Folgas", valor: resumo.folgas },
    { rotulo: "Sem escala", valor: resumo.semEscala },
    { rotulo: "Divergências", valor: resumo.divergencias },
    { rotulo: "Entregas", valor: resumo.entregas },
  ];

  return (
    <div className="flex flex-col gap-4">
      <Link
        href="/admin/motoboys"
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4" />
        Motoboys
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            {motoboy.nome}
            <Badge variant={motoboy.status === "ATIVO" ? "success" : "outline"}>
              {motoboy.status === "ATIVO" ? "Ativo" : "Inativo"}
            </Badge>
          </h1>
          <p className="text-sm text-muted-foreground">{motoboy.cidade.nome}</p>
        </div>
        <nav aria-label="Atalhos de período" className="flex rounded-xl bg-muted p-1">
          {atalhosDePeriodo(hoje).map((atalho) => {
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
                href={`${basePath}?${query.toString()}`}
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

      <FiltroBar basePath={basePath} motoboyId={undefined} de={filtro.de} ate={filtro.ate} />

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {kpis.map((kpi) => (
          <Card key={kpi.rotulo} size="sm">
            <CardContent className="flex flex-col gap-1">
              <dt className="text-sm text-muted-foreground">{kpi.rotulo}</dt>
              <dd className="text-2xl font-semibold">{kpi.valor}</dd>
            </CardContent>
          </Card>
        ))}
      </dl>

      {dias.length === 0 ? (
        <Card>
          <CardContent className="text-sm text-muted-foreground">
            Nenhum dia no período até hoje.
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Dia</TableHead>
                  <TableHead>Escala</TableHead>
                  <TableHead className="text-right">Entregas</TableHead>
                  <TableHead>Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dias.map((dia) => (
                  <TableRow key={dia.data.getTime()}>
                    <TableCell className="capitalize">{formatoDia.format(dia.data)}</TableCell>
                    <TableCell>
                      {dia.situacao === "FOLGA" ? "Folga" : (dia.lojaNome ?? "—")}
                    </TableCell>
                    <TableCell className="text-right">{dia.entregas}</TableCell>
                    <TableCell>
                      <Badge variant={ESTADO[dia.estado].variant}>
                        {ESTADO[dia.estado].rotulo}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
