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
  formatoData,
  formatoMoeda,
  parsearFiltroPeriodo,
  type SearchParamsCru,
} from "@/features/faturamento/filtros";

export default async function EntregasPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsCru>;
}) {
  const filtro = parsearFiltroPeriodo(await searchParams);

  const where = {
    dataReferencia: { gte: filtro.de, lte: filtro.ate },
    ...(filtro.motoboyId ? { motoboyId: filtro.motoboyId } : {}),
  };

  const [motoboys, registros, totais] = await Promise.all([
    prisma.motoboy.findMany({ orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
    prisma.registroDeEntrega.findMany({
      where,
      orderBy: [{ dataReferencia: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        dataReferencia: true,
        quantidade: true,
        valorUnitarioAplicado: true,
        valorTotalAplicado: true,
        motoboy: { select: { nome: true } },
        loja: { select: { nome: true } },
        localDeEntrega: { select: { nome: true } },
      },
    }),
    prisma.registroDeEntrega.aggregate({ where, _sum: { valorTotalAplicado: true } }),
  ]);

  const totalPeriodo = totais._sum.valorTotalAplicado ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Entregas</h1>
        <p className="text-sm text-muted-foreground">
          Entregas registradas por todos os motoboys, filtradas por motoboy e período.
        </p>
      </div>

      <FiltroBar
        basePath="/admin/entregas"
        motoboys={motoboys}
        motoboyId={filtro.motoboyId}
        de={filtro.de}
        ate={filtro.ate}
      />

      <Card size="sm">
        <CardContent className="flex items-center justify-between gap-4">
          <span className="text-sm text-muted-foreground">Total no período</span>
          <span className="text-lg font-medium">{formatoMoeda.format(Number(totalPeriodo))}</span>
        </CardContent>
      </Card>

      {registros.length === 0 ? (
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
                  <TableHead>Data</TableHead>
                  <TableHead>Motoboy</TableHead>
                  <TableHead>Loja</TableHead>
                  <TableHead>Local de entrega</TableHead>
                  <TableHead className="text-right">Qtd.</TableHead>
                  <TableHead className="text-right">Valor unitário</TableHead>
                  <TableHead className="text-right">Valor total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {registros.map((registro) => (
                  <TableRow key={registro.id}>
                    <TableCell>{formatoData.format(registro.dataReferencia)}</TableCell>
                    <TableCell>{registro.motoboy.nome}</TableCell>
                    <TableCell>{registro.loja.nome}</TableCell>
                    <TableCell>{registro.localDeEntrega.nome}</TableCell>
                    <TableCell className="text-right">{registro.quantidade}</TableCell>
                    <TableCell className="text-right">
                      {formatoMoeda.format(Number(registro.valorUnitarioAplicado))}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatoMoeda.format(Number(registro.valorTotalAplicado))}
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
