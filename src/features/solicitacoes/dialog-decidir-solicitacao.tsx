"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import { FormularioDecisao } from "./formulario-decisao";

export function DialogDecidirSolicitacao({
  solicitacaoId,
  acao,
}: {
  solicitacaoId: string;
  acao: "aprovar" | "rejeitar";
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant={acao === "aprovar" ? "default" : "outline"}
        size="sm"
        onClick={() => setOpen(true)}
      >
        {acao === "aprovar" ? "Aprovar" : "Rejeitar"}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {acao === "aprovar" ? "Aprovar solicitação" : "Rejeitar solicitação"}
            </DialogTitle>
          </DialogHeader>
          <FormularioDecisao
            solicitacaoId={solicitacaoId}
            acao={acao}
            onDecidido={() => setOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
