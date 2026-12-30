"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { CidadeOption } from "@/features/motoboys/motoboy-form-dialog";

import { setFuncionarioAtivo } from "./actions";
import { FuncionarioFormDialog } from "./funcionario-form-dialog";

export type FuncionarioRow = {
  id: string;
  nome: string;
  lojaId: string;
  lojaNome: string;
  cidadeNome: string;
  email: string;
  ativo: boolean;
  podeEditarEscala: boolean;
};

export function FuncionariosTable({
  funcionarios,
  cidades,
}: {
  funcionarios: FuncionarioRow[];
  cidades: CidadeOption[];
}) {
  const [isPending, startTransition] = useTransition();

  function toggle(funcionario: FuncionarioRow) {
    const ativar = !funcionario.ativo;
    // Inativar derruba as sessões do funcionário, então pede confirmação.
    if (!ativar && !window.confirm(`Inativar ${funcionario.nome}? O acesso ao app é cortado.`)) {
      return;
    }

    startTransition(async () => {
      const result = await setFuncionarioAtivo(funcionario.id, ativar);

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      toast.success(ativar ? "Funcionário ativado." : "Funcionário inativado.");
    });
  }

  if (funcionarios.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhum funcionário cadastrado ainda.</p>;
  }

  return (
    <Card className="px-2 py-1">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nome</TableHead>
            <TableHead>Loja</TableHead>
            <TableHead>E-mail</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {funcionarios.map((funcionario) => (
            <TableRow key={funcionario.id}>
              <TableCell>
                <div className="flex flex-wrap items-center gap-2">
                  {funcionario.nome}
                  {funcionario.podeEditarEscala && <Badge variant="outline">Escala</Badge>}
                </div>
              </TableCell>
              <TableCell>
                <div className="flex flex-col">
                  <span>{funcionario.lojaNome}</span>
                  <span className="text-sm text-muted-foreground">{funcionario.cidadeNome}</span>
                </div>
              </TableCell>
              <TableCell>{funcionario.email}</TableCell>
              <TableCell>
                <Badge variant={funcionario.ativo ? "success" : "outline"}>
                  {funcionario.ativo ? "Ativo" : "Inativo"}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  <FuncionarioFormDialog
                    mode="edit"
                    cidades={cidades}
                    funcionario={{
                      id: funcionario.id,
                      nome: funcionario.nome,
                      lojaId: funcionario.lojaId,
                      email: funcionario.email,
                      podeEditarEscala: funcionario.podeEditarEscala,
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isPending}
                    onClick={() => toggle(funcionario)}
                  >
                    {funcionario.ativo ? "Inativar" : "Ativar"}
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
