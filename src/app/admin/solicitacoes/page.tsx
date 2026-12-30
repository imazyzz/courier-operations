import { Card, CardContent } from "@/components/ui/card";
import { formatoData } from "@/features/faturamento/filtros";
import {
  ListaSolicitacoesAdmin,
  type SolicitacaoAdminRow,
} from "@/features/solicitacoes/admin-lista-solicitacoes";
import { prisma } from "@/lib/prisma";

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

async function buscarSolicitacoes() {
  return prisma.solicitacaoDeAlteracao.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: {
      motoboy: { select: { nome: true } },
      registro: { include: { loja: true, localDeEntrega: true } },
      lojaNova: true,
      localEntregaNovo: true,
    },
  });
}

export default async function SolicitacoesAdminPage() {
  const solicitacoesEncontradas = await buscarSolicitacoes();

  const solicitacoes: SolicitacaoAdminRow[] = solicitacoesEncontradas.map((solicitacao) => ({
    id: solicitacao.id,
    motoboyNome: solicitacao.motoboy.nome,
    tipo: solicitacao.tipo,
    status: solicitacao.status,
    dataReferenciaAlvoFormatada: formatoData.format(solicitacao.dataReferenciaAlvo),
    descricao: descricaoDaSolicitacao(solicitacao),
    motivo: solicitacao.motivo,
    respostaAdmin: solicitacao.respostaAdmin,
  }));

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Solicitações de alteração</h1>
        <p className="text-sm text-muted-foreground">
          Revise os pedidos dos motoboys para corrigir registros de dias anteriores. Aprovar aplica
          a mudança direto no registro; rejeitar exige um motivo visível para o motoboy.
        </p>
      </div>

      <Card>
        <CardContent>
          <ListaSolicitacoesAdmin solicitacoes={solicitacoes} />
        </CardContent>
      </Card>
    </div>
  );
}
