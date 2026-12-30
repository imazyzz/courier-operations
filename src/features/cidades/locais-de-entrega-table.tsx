"use client";

import { Card } from "@/components/ui/card";
import { useTransition } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { setLocalDeEntregaAtivo } from "./actions";

export type LocalDeEntregaRow = { id: string; nome: string; valor: string; ativo: boolean };

const formatoMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function LocaisDeEntregaTable({ locais }: { locais: LocalDeEntregaRow[] }) {
  const [isPending, startTransition] = useTransition();

  function toggle(local: LocalDeEntregaRow) {
    startTransition(async () => {
      const result = await setLocalDeEntregaAtivo(local.id, !local.ativo);

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      toast.success(local.ativo ? "Local de entrega desativado." : "Local de entrega ativado.");
    });
  }

  if (locais.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhum local de entrega cadastrado nesta cidade. Cadastre ao menos um local ativo antes que
        motoboys possam registrar entregas nesta cidade.
      </p>
    );
  }

  return (
    <Card className="px-2 py-1">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Local de entrega</TableHead>
            <TableHead>Comissão</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Ação</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {locais.map((local) => (
            <TableRow key={local.id}>
              <TableCell>{local.nome}</TableCell>
              <TableCell>{formatoMoeda.format(Number(local.valor))}</TableCell>
              <TableCell>
                <Badge variant={local.ativo ? "success" : "outline"}>
                  {local.ativo ? "Ativo" : "Inativo"}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isPending}
                  onClick={() => toggle(local)}
                >
                  {local.ativo ? "Desativar" : "Ativar"}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
