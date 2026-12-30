"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import {
  FormularioRegistroEsquecido,
  type LojaOption,
  type LocalEntregaOption,
} from "./formulario-registro-esquecido";

export function DialogRegistroEsquecido({
  lojas,
  locais,
}: {
  lojas: LojaOption[];
  locais: LocalEntregaOption[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        size="lg"
        className="w-full rounded-2xl bg-accent font-bold text-accent-foreground hover:bg-accent/85"
        onClick={() => setOpen(true)}
      >
        Avisar entrega esquecida
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Avisar entrega esquecida</DialogTitle>
          </DialogHeader>
          <FormularioRegistroEsquecido
            lojas={lojas}
            locais={locais}
            onEnviado={() => setOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
