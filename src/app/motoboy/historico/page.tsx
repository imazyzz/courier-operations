import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { dataReferenciaParaInput } from "@/features/faturamento/filtros";
import { HistoricoCalendario } from "@/features/historico/calendario";
import { parsearFiltroHistorico, type SearchParamsCru } from "@/features/historico/filtros";
import { RegistrosDoDia } from "@/features/historico/registros-do-dia";
import { dataReferenciaDeHoje, primeiroDiaDoMes, ultimoDiaDoMes } from "@/lib/data-referencia";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

const formatoMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
// mesmo motivo do `formatoData` em `motoboy/page.tsx`: a dataReferencia já é
// o dia calendário de São Paulo codificado em UTC, formatar de novo com o
// fuso reconverteria e voltaria um dia.
const formatoDataCompleta = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long",
  day: "2-digit",
  month: "long",
  timeZone: "UTC",
});

function capitalizarPrimeiraLetra(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export default async function HistoricoPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsCru>;
}) {
  const user = await requireRole("MOTOBOY");
  const hoje = dataReferenciaDeHoje();
  const filtro = parsearFiltroHistorico(await searchParams, hoje);

  const inicioDoMes = primeiroDiaDoMes(filtro.mesReferencia);
  const fimDoMes = ultimoDiaDoMes(filtro.mesReferencia);

  const [registrosDoMes, registrosDoDia, lojasAssociadas, locaisAtivos] = await Promise.all([
    prisma.registroDeEntrega.findMany({
      where: {
        motoboyId: user.motoboy.id,
        dataReferencia: { gte: inicioDoMes, lte: fimDoMes },
      },
      distinct: ["dataReferencia"],
      select: { dataReferencia: true },
    }),
    prisma.registroDeEntrega.findMany({
      where: { motoboyId: user.motoboy.id, dataReferencia: filtro.diaSelecionado },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        quantidade: true,
        valorUnitarioAplicado: true,
        valorTotalAplicado: true,
        loja: { select: { nome: true } },
        localDeEntrega: { select: { nome: true } },
      },
    }),
    prisma.loja.findMany({
      where: { ativa: true, motoboys: { some: { motoboyId: user.motoboy.id } } },
      orderBy: { nome: "asc" },
      select: { id: true, nome: true },
    }),
    prisma.localDeEntrega.findMany({
      where: { cidadeId: user.motoboy.cidadeId, ativo: true },
      orderBy: { nome: "asc" },
      select: { id: true, nome: true },
    }),
  ]);

  const diasComEntregas = registrosDoMes.map((registro) =>
    dataReferenciaParaInput(registro.dataReferencia),
  );

  const registros = registrosDoDia.map((registro) => ({
    id: registro.id,
    lojaNome: registro.loja.nome,
    localNome: registro.localDeEntrega.nome,
    quantidade: registro.quantidade,
    valorUnitario: registro.valorUnitarioAplicado.toString(),
    valorTotal: registro.valorTotalAplicado.toString(),
  }));

  const totalDoDia = registrosDoDia.reduce(
    (soma, registro) => soma + Number(registro.valorTotalAplicado),
    0,
  );

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Histórico</h1>
        <p className="text-sm text-muted-foreground">
          Escolha um dia no calendário para ver as entregas registradas nele.
        </p>
      </div>

      <Card>
        <CardContent>
          <HistoricoCalendario
            basePath="/motoboy/historico"
            mesReferencia={filtro.mesReferencia}
            diaSelecionado={filtro.diaSelecionado}
            hoje={hoje}
            diasComEntregas={diasComEntregas}
          />
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-muted-foreground">
          {capitalizarPrimeiraLetra(formatoDataCompleta.format(filtro.diaSelecionado))}
        </h2>

        <Card>
          <CardHeader>
            <CardDescription>Total do dia</CardDescription>
            <CardTitle className="text-3xl">{formatoMoeda.format(totalDoDia)}</CardTitle>
          </CardHeader>
        </Card>

        <RegistrosDoDia
          registros={registros}
          podeSolicitarAlteracao={filtro.diaSelecionado.getTime() !== hoje.getTime()}
          lojas={lojasAssociadas}
          locais={locaisAtivos}
        />
      </div>
    </div>
  );
}
