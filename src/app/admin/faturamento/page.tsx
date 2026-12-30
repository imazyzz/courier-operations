import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { prisma } from "@/lib/prisma";

import { FiltroBar } from "@/features/faturamento/filtro-bar";
import {
  dataReferenciaParaInput,
  formatoMoeda,
  parsearFiltroPeriodo,
  type SearchParamsCru,
} from "@/features/faturamento/filtros";

export default async function FaturamentoPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsCru>;
}) {
  const filtro = parsearFiltroPeriodo(await searchParams);

  const where = {
    dataReferencia: { gte: filtro.de, lte: filtro.ate },
    ...(filtro.motoboyId ? { motoboyId: filtro.motoboyId } : {}),
  };

  const [motoboys, agrupado] = await Promise.all([
    prisma.motoboy.findMany({
      orderBy: { nome: "asc" },
      select: { id: true, nome: true, cidade: { select: { nome: true } } },
    }),
    prisma.registroDeEntrega.groupBy({
      by: ["motoboyId"],
      where,
      _sum: { valorTotalAplicado: true, quantidade: true },
    }),
  ]);

  const motoboysPorId = new Map(motoboys.map((motoboy) => [motoboy.id, motoboy]));

  const linhas = agrupado
    .map((grupo) => ({
      motoboyId: grupo.motoboyId,
      nome: motoboysPorId.get(grupo.motoboyId)?.nome ?? "Motoboy removido",
      cidadeNome: motoboysPorId.get(grupo.motoboyId)?.cidade.nome ?? "",
      quantidade: grupo._sum.quantidade ?? 0,
      valorTotal: Number(grupo._sum.valorTotalAplicado ?? 0),
    }))
    .sort((a, b) => b.valorTotal - a.valorTotal);

  const totalPeriodo = linhas.reduce((soma, linha) => soma + linha.valorTotal, 0);

  const periodoQuery = new URLSearchParams({
    de: dataReferenciaParaInput(filtro.de),
    ate: dataReferenciaParaInput(filtro.ate),
  });

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Faturamento</h1>
        <p className="text-sm text-muted-foreground">
          Valor devido a cada motoboy no período, a partir do valor já congelado em cada entrega.
        </p>
      </div>

      <FiltroBar
        basePath="/admin/faturamento"
        motoboys={motoboys}
        motoboyId={filtro.motoboyId}
        de={filtro.de}
        ate={filtro.ate}
      />

      <Card size="sm">
        <CardContent className="flex items-center justify-between gap-4">
          <span className="text-sm text-muted-foreground">Total no período</span>
          <span className="text-lg font-medium">{formatoMoeda.format(totalPeriodo)}</span>
        </CardContent>
      </Card>

      {linhas.length === 0 ? (
        <Card>
          <CardContent className="text-sm text-muted-foreground">
            Nenhuma entrega registrada nesse período.
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Motoboy</TableHead>
                  <TableHead>Cidade</TableHead>
                  <TableHead className="text-right">Entregas</TableHead>
                  <TableHead className="text-right">Valor total</TableHead>
                  <TableHead className="w-0" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {linhas.map((linha) => (
                  <TableRow key={linha.motoboyId}>
                    <TableCell className="font-medium">{linha.nome}</TableCell>
                    <TableCell>{linha.cidadeNome}</TableCell>
                    <TableCell className="text-right">{linha.quantidade}</TableCell>
                    <TableCell className="text-right font-medium">
                      {formatoMoeda.format(linha.valorTotal)}
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/admin/entregas?motoboyId=${linha.motoboyId}&${periodoQuery.toString()}`}
                        className="text-sm text-primary underline-offset-4 hover:underline"
                      >
                        Ver entregas
                      </Link>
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
