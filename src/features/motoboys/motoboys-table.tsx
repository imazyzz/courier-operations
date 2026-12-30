"use client";

import { Card } from "@/components/ui/card";
import Link from "next/link";
import { useTransition } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { setMotoboyStatus } from "./actions";
import { MotoboyFormDialog, type CidadeOption } from "./motoboy-form-dialog";

export type MotoboyRow = {
  id: string;
  nome: string;
  cidadeId: string;
  cidadeNome: string;
  status: "ATIVO" | "INATIVO";
  email: string;
  lojaIds: string[];
};

export function MotoboysTable({
  motoboys,
  cidades,
}: {
  motoboys: MotoboyRow[];
  cidades: CidadeOption[];
}) {
  const [isPending, startTransition] = useTransition();

  function toggle(motoboy: MotoboyRow) {
    const novoStatus = motoboy.status === "ATIVO" ? "INATIVO" : "ATIVO";

    startTransition(async () => {
      const result = await setMotoboyStatus(motoboy.id, novoStatus);

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      toast.success(novoStatus === "ATIVO" ? "Motoboy ativado." : "Motoboy desativado.");
    });
  }

  if (motoboys.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhum motoboy cadastrado ainda.</p>;
  }

  return (
    <Card className="px-2 py-1">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Motoboy</TableHead>
            <TableHead>Cidade</TableHead>
            <TableHead>Lojas</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {motoboys.map((motoboy) => (
            <TableRow key={motoboy.id}>
              <TableCell>
                <div className="flex flex-col">
                  <span>{motoboy.nome}</span>
                  <span className="text-sm text-muted-foreground">{motoboy.email}</span>
                </div>
              </TableCell>
              <TableCell>{motoboy.cidadeNome}</TableCell>
              <TableCell>{motoboy.lojaIds.length}</TableCell>
              <TableCell>
                <Badge variant={motoboy.status === "ATIVO" ? "success" : "outline"}>
                  {motoboy.status === "ATIVO" ? "Ativo" : "Inativo"}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  <Link
                    href={`/admin/motoboys/${motoboy.id}`}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    Histórico
                  </Link>
                  <MotoboyFormDialog
                    mode="edit"
                    cidades={cidades}
                    motoboy={{
                      id: motoboy.id,
                      nome: motoboy.nome,
                      cidadeId: motoboy.cidadeId,
                      email: motoboy.email,
                      lojaIds: motoboy.lojaIds,
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isPending}
                    onClick={() => toggle(motoboy)}
                  >
                    {motoboy.status === "ATIVO" ? "Desativar" : "Ativar"}
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
