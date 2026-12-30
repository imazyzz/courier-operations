import { DialogRegistroEsquecido } from "@/features/solicitacoes/dialog-registro-esquecido";
import { ListaSolicitacoes, type SolicitacaoRow } from "@/features/solicitacoes/lista-solicitacoes";
import { dataReferenciaParaInput } from "@/features/faturamento/filtros";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

function descricaoDaSolicitacao(
  solicitacao: Awaited<ReturnType<typeof buscarSolicitacoes>>[number],
): string {
  switch (solicitacao.tipo) {
    case "CORRECAO_QUANTIDADE":
      return `Quantidade nova: ${solicitacao.quantidadeNova} (${solicitacao.registro?.loja.nome} · ${solicitacao.registro?.localDeEntrega.nome})`;
    case "CORRECAO_LOJA_LOCAL": {
      const partes: string[] = [];
      if (solicitacao.lojaNova) partes.push(`loja nova: ${solicitacao.lojaNova.nome}`);
      if (solicitacao.localEntregaNovo) {
        partes.push(`local novo: ${solicitacao.localEntregaNovo.nome}`);
      }
      return partes.join(", ") || "Sem mudanças informadas";
    }
    case "EXCLUSAO":
      return `Exclusão do registro em ${solicitacao.registro?.loja.nome} · ${solicitacao.registro?.localDeEntrega.nome}`;
    case "REGISTRO_ESQUECIDO":
      return `${solicitacao.quantidadeNova} entrega(s) em ${solicitacao.lojaNova?.nome} · ${solicitacao.localEntregaNovo?.nome}`;
  }
}

async function buscarSolicitacoes(motoboyId: string) {
  return prisma.solicitacaoDeAlteracao.findMany({
    where: { motoboyId },
    orderBy: { createdAt: "desc" },
    include: {
      registro: { include: { loja: true, localDeEntrega: true } },
      lojaNova: true,
      localEntregaNovo: true,
    },
  });
}

export default async function SolicitacoesPage() {
  const user = await requireRole("MOTOBOY");

  const [lojasAssociadas, locaisAtivos, solicitacoesEncontradas] = await Promise.all([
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
    buscarSolicitacoes(user.motoboy.id),
  ]);

  const solicitacoes: SolicitacaoRow[] = solicitacoesEncontradas.map((solicitacao) => ({
    id: solicitacao.id,
    tipo: solicitacao.tipo,
    status: solicitacao.status,
    dataReferenciaAlvo: dataReferenciaParaInput(solicitacao.dataReferenciaAlvo),
    descricao: descricaoDaSolicitacao(solicitacao),
    motivo: solicitacao.motivo,
    respostaAdmin: solicitacao.respostaAdmin,
  }));

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Minhas solicitações</h1>
        <p className="text-sm text-muted-foreground">
          Acompanhe os pedidos de alteração dos seus registros de dias anteriores.
        </p>
      </div>

      <DialogRegistroEsquecido lojas={lojasAssociadas} locais={locaisAtivos} />

      <ListaSolicitacoes solicitacoes={solicitacoes} />
    </div>
  );
}
