import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { lojasDoMotoboyNoDia } from "@/features/entregas/lojas-do-dia";
import { RegistroForm } from "@/features/entregas/registro-form";
import { RegistrosList } from "@/features/entregas/registros-list";
import { buscarEscalaDoDia } from "@/features/escala/consultas";
import { EscalaDoDia } from "@/features/escala/escala-do-dia";
import { dataReferenciaDeHoje } from "@/lib/data-referencia";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

const formatoMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
// `hoje` (dataReferenciaDeHoje) já é o dia calendário de São Paulo
// codificado como meia-noite UTC; formatar de novo com
// timeZone: "America/Sao_Paulo" reconverteria e voltaria um dia (21h do dia
// anterior). Formata em UTC para ler os mesmos campos de calendário já
// resolvidos.
const formatoData = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "long",
  timeZone: "UTC",
});

export default async function MotoboyHomePage() {
  const user = await requireRole("MOTOBOY");
  const hoje = dataReferenciaDeHoje();

  const lojasDeHoje = lojasDoMotoboyNoDia(user.motoboy.id, hoje);

  const [lojasAssociadas, locaisAtivos, registrosDeHoje, escala] = await Promise.all([
    prisma.loja.findMany({
      where: lojasDeHoje,
      orderBy: { nome: "asc" },
      select: { id: true, nome: true, cidadeId: true },
    }),
    // Locais das cidades das lojas de hoje (inclui a de outra cidade, se escalado nela).
    prisma.localDeEntrega.findMany({
      where: { ativo: true, cidade: { lojas: { some: lojasDeHoje } } },
      orderBy: { nome: "asc" },
      select: { id: true, nome: true, valor: true, cidadeId: true },
    }),
    prisma.registroDeEntrega.findMany({
      where: { motoboyId: user.motoboy.id, dataReferencia: hoje },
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
    buscarEscalaDoDia(hoje, user.motoboy.cidadeId),
  ]);

  const minhaLoja = escala.trabalhando.find((m) => m.motoboyId === user.motoboy.id)?.lojaNome;
  const deFolga = escala.folga.some((m) => m.id === user.motoboy.id);
  const tamanhoEquipe = escala.trabalhando.length + escala.folga.length;

  const registros = registrosDeHoje.map((registro) => ({
    id: registro.id,
    lojaNome: registro.loja.nome,
    localNome: registro.localDeEntrega.nome,
    quantidade: registro.quantidade,
    valorUnitario: registro.valorUnitarioAplicado.toString(),
    valorTotal: registro.valorTotalAplicado.toString(),
  }));

  const totalDoDia = registrosDeHoje.reduce(
    (soma, registro) => soma + Number(registro.valorTotalAplicado),
    0,
  );

  const quantidadeDoDia = registrosDeHoje.reduce((soma, registro) => soma + registro.quantidade, 0);
  const locais = locaisAtivos.map((local) => ({ ...local, valor: local.valor.toString() }));

  const semLoja = lojasAssociadas.length === 0;
  const semLocal = locaisAtivos.length === 0;

  return (
    <div className="flex flex-col gap-5">
      <section
        aria-label="Resumo do dia"
        className="sticky top-14 z-20 -mx-4 -mt-4 bg-primary px-5 pt-4 pb-5 text-primary-foreground"
      >
        <h1 className="text-sm font-medium text-primary-foreground/80 first-letter:uppercase">
          Hoje, {formatoData.format(hoje)}
        </h1>
        <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums">
          {formatoMoeda.format(totalDoDia)}
        </p>
        <p className="mt-2 inline-flex rounded-full bg-primary-foreground/10 px-2.5 py-1 text-xs font-semibold tabular-nums">
          {quantidadeDoDia} {quantidadeDoDia === 1 ? "entrega" : "entregas"}
        </p>
      </section>

      <Card size="sm">
        <CardContent className="flex flex-col gap-3">
          <p className="text-base font-semibold">
            {minhaLoja
              ? `Hoje você está na ${minhaLoja}`
              : deFolga
                ? "Você está de folga hoje"
                : "Sua escala de hoje ainda não foi lançada"}
          </p>
          <details>
            <summary className="w-fit cursor-pointer rounded-md py-1 font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
              Escala da equipe ({tamanhoEquipe})
            </summary>
            <div className="mt-2">
              <EscalaDoDia escala={escala} mostrarSemEscala={false} />
            </div>
          </details>
        </CardContent>
      </Card>

      {semLoja || semLocal ? (
        <div className="flex flex-col gap-2">
          {semLoja && (
            <Alert variant="warning">
              <AlertTitle>Sem loja associada</AlertTitle>
              <AlertDescription>
                Você ainda não está associado a nenhuma loja ativa. Fale com o admin para liberar
                seu cadastro.
              </AlertDescription>
            </Alert>
          )}
          {semLocal && (
            <Alert variant="warning">
              <AlertTitle>Sem local de entrega</AlertTitle>
              <AlertDescription>
                Sua cidade ainda não tem nenhum local de entrega ativo cadastrado. Fale com o admin.
              </AlertDescription>
            </Alert>
          )}
        </div>
      ) : (
        <RegistroForm lojas={lojasAssociadas} locais={locais} deFolga={deFolga} />
      )}

      <div className="flex flex-col gap-2">
        <h2 className="text-base font-semibold">Entregas de hoje</h2>
        <RegistrosList registros={registros} />
      </div>
    </div>
  );
}
