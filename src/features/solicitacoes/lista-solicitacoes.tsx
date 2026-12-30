"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import { cancelarSolicitacao } from "./actions";

export type SolicitacaoRow = {
  id: string;
  tipo: "CORRECAO_QUANTIDADE" | "CORRECAO_LOJA_LOCAL" | "EXCLUSAO" | "REGISTRO_ESQUECIDO";
  status: "PENDENTE" | "APROVADA" | "REJEITADA" | "CANCELADA";
  dataReferenciaAlvo: string;
  descricao: string;
  motivo: string;
  respostaAdmin: string | null;
};

const TIPO_LABEL: Record<SolicitacaoRow["tipo"], string> = {
  CORRECAO_QUANTIDADE: "Correção de quantidade",
  CORRECAO_LOJA_LOCAL: "Correção de loja/local",
  EXCLUSAO: "Exclusão",
  REGISTRO_ESQUECIDO: "Registro esquecido",
};

const STATUS_VARIANT: Record<
  SolicitacaoRow["status"],
  "warning" | "success" | "destructive" | "outline"
> = {
  PENDENTE: "warning",
  APROVADA: "success",
  REJEITADA: "destructive",
  CANCELADA: "outline",
};

const STATUS_LABEL: Record<SolicitacaoRow["status"], string> = {
  PENDENTE: "Pendente",
  APROVADA: "Aprovada",
  REJEITADA: "Rejeitada",
  CANCELADA: "Cancelada",
};

const formatoData = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

export function ListaSolicitacoes({ solicitacoes }: { solicitacoes: SolicitacaoRow[] }) {
  const [isPending, startTransition] = useTransition();

  function cancelar(solicitacaoId: string) {
    startTransition(async () => {
      const result = await cancelarSolicitacao({ solicitacaoId });

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      toast.success("Solicitação cancelada.");
    });
  }

  if (solicitacoes.length === 0) {
    return (
      <Card>
        <CardContent className="text-sm text-muted-foreground">
          Você ainda não abriu nenhuma solicitação.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {solicitacoes.map((solicitacao) => (
        <Card key={solicitacao.id} size="sm">
          <CardContent className="flex flex-col gap-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col">
                <span className="font-medium">{TIPO_LABEL[solicitacao.tipo]}</span>
                <span className="text-sm text-muted-foreground">
                  {formatoData.format(new Date(`${solicitacao.dataReferenciaAlvo}T00:00:00.000Z`))}
                </span>
              </div>
              <Badge variant={STATUS_VARIANT[solicitacao.status]}>
                {STATUS_LABEL[solicitacao.status]}
              </Badge>
            </div>

            <p className="text-sm">{solicitacao.descricao}</p>
            <p className="text-sm text-muted-foreground">Motivo: {solicitacao.motivo}</p>

            {solicitacao.respostaAdmin && (
              <p className="text-sm text-muted-foreground">
                Resposta do admin: {solicitacao.respostaAdmin}
              </p>
            )}

            {solicitacao.status === "PENDENTE" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="self-start"
                disabled={isPending}
                onClick={() => cancelar(solicitacao.id)}
              >
                Cancelar pedido
              </Button>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
