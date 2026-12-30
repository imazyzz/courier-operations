import { Card, CardContent } from "@/components/ui/card";
import { formatoMoeda } from "@/features/faturamento/filtros";
import {
  DialogSolicitarAlteracao,
  type LojaOption,
  type LocalEntregaOption,
} from "@/features/solicitacoes/dialog-solicitar-alteracao";

export type RegistroDoDia = {
  id: string;
  lojaNome: string;
  localNome: string;
  quantidade: number;
  valorUnitario: string;
  valorTotal: string;
};

export function RegistrosDoDia({
  registros,
  podeSolicitarAlteracao,
  lojas,
  locais,
}: {
  registros: RegistroDoDia[];
  podeSolicitarAlteracao: boolean;
  lojas: LojaOption[];
  locais: LocalEntregaOption[];
}) {
  if (registros.length === 0) {
    return (
      <Card>
        <CardContent className="text-sm text-muted-foreground">
          Nenhuma entrega registrada nesse dia.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {registros.map((registro) => (
        <Card key={registro.id} size="sm">
          <CardContent className="flex flex-col gap-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col">
                <span className="font-medium">{registro.lojaNome}</span>
                <span className="text-sm text-muted-foreground">{registro.localNome}</span>
                <span className="text-sm text-muted-foreground">
                  {registro.quantidade} × {formatoMoeda.format(Number(registro.valorUnitario))}
                </span>
              </div>
              <span className="font-medium">
                {formatoMoeda.format(Number(registro.valorTotal))}
              </span>
            </div>

            {podeSolicitarAlteracao && (
              <div className="flex justify-end">
                <DialogSolicitarAlteracao registroId={registro.id} lojas={lojas} locais={locais} />
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
