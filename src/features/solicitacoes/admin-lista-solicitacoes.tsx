import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { DialogDecidirSolicitacao } from "./dialog-decidir-solicitacao";

export type SolicitacaoAdminRow = {
  id: string;
  motoboyNome: string;
  tipo: "CORRECAO_QUANTIDADE" | "CORRECAO_LOJA_LOCAL" | "EXCLUSAO" | "REGISTRO_ESQUECIDO";
  status: "PENDENTE" | "APROVADA" | "REJEITADA" | "CANCELADA";
  dataReferenciaAlvoFormatada: string;
  descricao: string;
  motivo: string;
  respostaAdmin: string | null;
};

const TIPO_LABEL: Record<SolicitacaoAdminRow["tipo"], string> = {
  CORRECAO_QUANTIDADE: "Correção de quantidade",
  CORRECAO_LOJA_LOCAL: "Correção de loja/local",
  EXCLUSAO: "Exclusão",
  REGISTRO_ESQUECIDO: "Registro esquecido",
};

const STATUS_VARIANT: Record<
  SolicitacaoAdminRow["status"],
  "warning" | "success" | "destructive" | "outline"
> = {
  PENDENTE: "warning",
  APROVADA: "success",
  REJEITADA: "destructive",
  CANCELADA: "outline",
};

const STATUS_LABEL: Record<SolicitacaoAdminRow["status"], string> = {
  PENDENTE: "Pendente",
  APROVADA: "Aprovada",
  REJEITADA: "Rejeitada",
  CANCELADA: "Cancelada",
};

export function ListaSolicitacoesAdmin({ solicitacoes }: { solicitacoes: SolicitacaoAdminRow[] }) {
  if (solicitacoes.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhuma solicitação ainda.</p>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Motoboy</TableHead>
          <TableHead>Tipo</TableHead>
          <TableHead>Dia</TableHead>
          <TableHead>Pedido</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Ações</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {solicitacoes.map((solicitacao) => (
          <TableRow key={solicitacao.id}>
            <TableCell>{solicitacao.motoboyNome}</TableCell>
            <TableCell>{TIPO_LABEL[solicitacao.tipo]}</TableCell>
            <TableCell>{solicitacao.dataReferenciaAlvoFormatada}</TableCell>
            <TableCell>
              <div className="flex flex-col gap-1">
                <span>{solicitacao.descricao}</span>
                <span className="text-sm text-muted-foreground">Motivo: {solicitacao.motivo}</span>
                {solicitacao.respostaAdmin && (
                  <span className="text-sm text-muted-foreground">
                    Resposta: {solicitacao.respostaAdmin}
                  </span>
                )}
              </div>
            </TableCell>
            <TableCell>
              <Badge variant={STATUS_VARIANT[solicitacao.status]}>
                {STATUS_LABEL[solicitacao.status]}
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              {solicitacao.status === "PENDENTE" ? (
                <div className="flex flex-wrap justify-end gap-2">
                  <DialogDecidirSolicitacao solicitacaoId={solicitacao.id} acao="aprovar" />
                  <DialogDecidirSolicitacao solicitacaoId={solicitacao.id} acao="rejeitar" />
                </div>
              ) : (
                <span className="text-sm text-muted-foreground">—</span>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
