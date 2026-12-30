"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import {
  FormularioCorrecaoLojaLocal,
  type LojaOption,
  type LocalEntregaOption,
} from "./formulario-correcao-loja-local";

export type { LojaOption, LocalEntregaOption };
import { FormularioCorrecaoQuantidade } from "./formulario-correcao-quantidade";
import { FormularioExclusao } from "./formulario-exclusao";

type Tipo = "CORRECAO_QUANTIDADE" | "CORRECAO_LOJA_LOCAL" | "EXCLUSAO";

const TITULOS: Record<Tipo, string> = {
  CORRECAO_QUANTIDADE: "Corrigir quantidade",
  CORRECAO_LOJA_LOCAL: "Corrigir loja ou local",
  EXCLUSAO: "Pedir exclusão",
};

export function DialogSolicitarAlteracao({
  registroId,
  lojas,
  locais,
}: {
  registroId: string;
  lojas: LojaOption[];
  locais: LocalEntregaOption[];
}) {
  const [open, setOpen] = useState(false);
  const [tipo, setTipo] = useState<Tipo | null>(null);

  function fechar() {
    setOpen(false);
    setTipo(null);
  }

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        Solicitar alteração
      </Button>
      <Dialog
        open={open}
        onOpenChange={(novoAberto) => {
          setOpen(novoAberto);
          if (!novoAberto) setTipo(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{tipo ? TITULOS[tipo] : "O que você quer alterar?"}</DialogTitle>
          </DialogHeader>

          {tipo === null && (
            <div className="flex flex-col gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setTipo("CORRECAO_QUANTIDADE")}
              >
                Corrigir quantidade
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setTipo("CORRECAO_LOJA_LOCAL")}
              >
                Corrigir loja ou local de entrega
              </Button>
              <Button type="button" variant="outline" onClick={() => setTipo("EXCLUSAO")}>
                Pedir exclusão do registro
              </Button>
            </div>
          )}

          {tipo === "CORRECAO_QUANTIDADE" && (
            <FormularioCorrecaoQuantidade registroId={registroId} onEnviado={fechar} />
          )}
          {tipo === "CORRECAO_LOJA_LOCAL" && (
            <FormularioCorrecaoLojaLocal
              registroId={registroId}
              lojas={lojas}
              locais={locais}
              onEnviado={fechar}
            />
          )}
          {tipo === "EXCLUSAO" && <FormularioExclusao registroId={registroId} onEnviado={fechar} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
