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

import { setLojaAtiva } from "./actions";

export type LojaRow = { id: string; nome: string; ativa: boolean };

export function LojasTable({ lojas }: { lojas: LojaRow[] }) {
  const [isPending, startTransition] = useTransition();

  function toggle(loja: LojaRow) {
    startTransition(async () => {
      const result = await setLojaAtiva(loja.id, !loja.ativa);

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      toast.success(loja.ativa ? "Loja desativada." : "Loja ativada.");
    });
  }

  if (lojas.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhuma loja cadastrada nesta cidade.</p>;
  }

  return (
    <Card className="px-2 py-1">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Loja</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Ação</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {lojas.map((loja) => (
            <TableRow key={loja.id}>
              <TableCell>{loja.nome}</TableCell>
              <TableCell>
                <Badge variant={loja.ativa ? "success" : "outline"}>
                  {loja.ativa ? "Ativa" : "Inativa"}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isPending}
                  onClick={() => toggle(loja)}
                >
                  {loja.ativa ? "Desativar" : "Ativar"}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
