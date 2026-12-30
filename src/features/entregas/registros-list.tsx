"use client";

import { useState, useTransition } from "react";
import { PencilIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

import { atualizarQuantidadeRegistro, excluirRegistro } from "./actions";

export type RegistroRow = {
  id: string;
  lojaNome: string;
  localNome: string;
  quantidade: number;
  valorUnitario: string;
  valorTotal: string;
};

const formatoMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function RegistrosList({ registros }: { registros: RegistroRow[] }) {
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [quantidadeEditada, setQuantidadeEditada] = useState("");
  const [apagandoId, setApagandoId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function iniciarEdicao(registro: RegistroRow) {
    setEditandoId(registro.id);
    setQuantidadeEditada(String(registro.quantidade));
  }

  function cancelarEdicao() {
    setEditandoId(null);
    setQuantidadeEditada("");
  }

  function salvarEdicao(registroId: string) {
    startTransition(async () => {
      const result = await atualizarQuantidadeRegistro({
        registroId,
        quantidade: quantidadeEditada,
      });

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      toast.success("Quantidade atualizada.");
      cancelarEdicao();
    });
  }

  function confirmarExclusao() {
    const registroId = apagandoId;
    if (!registroId) return;

    startTransition(async () => {
      const result = await excluirRegistro(registroId);
      setApagandoId(null);

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      toast.success("Registro apagado.");
    });
  }

  if (registros.length === 0) {
    return (
      <Card>
        <CardContent className="text-sm text-muted-foreground">
          Nenhuma entrega registrada hoje ainda.
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        {registros.map((registro) => {
          const emEdicao = editandoId === registro.id;

          return (
            <Card key={registro.id} size="sm">
              <CardContent className="flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col">
                    <span className="font-medium">{registro.lojaNome}</span>
                    <span className="text-sm text-muted-foreground">{registro.localNome}</span>
                  </div>
                  <span className="font-medium">
                    {formatoMoeda.format(Number(registro.valorTotal))}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  {emEdicao ? (
                    <div className="flex flex-1 items-center gap-2">
                      <Input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={200}
                        autoFocus
                        value={quantidadeEditada}
                        onChange={(event) => setQuantidadeEditada(event.target.value)}
                        aria-label={`Quantidade para ${registro.lojaNome} · ${registro.localNome}`}
                        className="w-20"
                      />
                      <Button
                        type="button"
                        size="sm"
                        disabled={isPending}
                        onClick={() => salvarEdicao(registro.id)}
                      >
                        Salvar
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isPending}
                        onClick={cancelarEdicao}
                      >
                        Cancelar
                      </Button>
                    </div>
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      {registro.quantidade} × {formatoMoeda.format(Number(registro.valorUnitario))}
                    </span>
                  )}

                  {!emEdicao && (
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        aria-label="Editar quantidade"
                        disabled={isPending}
                        onClick={() => iniciarEdicao(registro)}
                      >
                        <PencilIcon aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        aria-label="Apagar registro"
                        disabled={isPending}
                        onClick={() => setApagandoId(registro.id)}
                      >
                        <Trash2Icon aria-hidden="true" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={apagandoId !== null} onOpenChange={(open) => !open && setApagandoId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apagar registro?</DialogTitle>
            <DialogDescription>
              Essa ação não pode ser desfeita. O valor do dia recalcula assim que o registro sai da
              lista.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setApagandoId(null)}>
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isPending}
              onClick={confirmarExclusao}
            >
              Apagar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
