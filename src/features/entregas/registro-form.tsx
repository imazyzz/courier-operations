"use client";

import { useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

import { RegistroSheet, type LocalEntregaOption, type LojaOption } from "./registro-sheet";

export type { LocalEntregaOption, LojaOption };

const LOJAS_VISIVEIS = 3;

function iniciais(nome: string) {
  return nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase())
    .join("");
}

/** "Cardápio de lojas": toque numa loja abre a folha de registro (spec 0009). */
export function RegistroForm({
  lojas,
  locais,
  deFolga = false,
}: {
  lojas: LojaOption[];
  locais: LocalEntregaOption[];
  /** Só avisa: motoboy de folga ainda registra normalmente (spec 0010, AC-9). */
  deFolga?: boolean;
}) {
  const [lojaAberta, setLojaAberta] = useState<LojaOption | null>(null);
  const [verTodas, setVerTodas] = useState(false);

  const excede = lojas.length > LOJAS_VISIVEIS + 1;
  const visiveis = excede && !verTodas ? lojas.slice(0, LOJAS_VISIVEIS) : lojas;

  return (
    <section aria-labelledby="titulo-lojas">
      <h2 id="titulo-lojas" className="mb-3 text-base font-semibold">
        Onde você entregou?
      </h2>
      {deFolga && (
        <Alert variant="warning" className="mb-3">
          <AlertDescription>
            Você está de folga hoje. Registre só se trocou de folga.
          </AlertDescription>
        </Alert>
      )}
      <ul className="grid grid-cols-2 gap-3">
        {visiveis.map((loja) => (
          <li key={loja.id}>
            <button
              type="button"
              onClick={() => setLojaAberta(loja)}
              className="flex min-h-24 w-full flex-col justify-between gap-3 rounded-2xl border border-border bg-background p-3.5 text-left shadow-card transition-colors outline-none hover:border-accent focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px"
            >
              <span
                aria-hidden="true"
                className="flex size-9 items-center justify-center rounded-xl bg-muted text-sm font-bold text-primary"
              >
                {iniciais(loja.nome)}
              </span>
              <span className="text-sm leading-tight font-semibold">{loja.nome}</span>
            </button>
          </li>
        ))}
        {excede && !verTodas && (
          <li>
            <button
              type="button"
              onClick={() => setVerTodas(true)}
              className={cn(
                "flex min-h-24 w-full flex-col items-start justify-between gap-3 rounded-2xl border border-dashed border-border p-3.5 text-left outline-none hover:border-accent focus-visible:ring-3 focus-visible:ring-ring/50",
              )}
            >
              <span
                aria-hidden="true"
                className="flex size-9 items-center justify-center rounded-xl bg-muted text-sm font-bold text-primary"
              >
                +{lojas.length - LOJAS_VISIVEIS}
              </span>
              <span className="text-sm font-semibold">Ver todas as lojas</span>
            </button>
          </li>
        )}
      </ul>

      <RegistroSheet
        loja={lojaAberta}
        locais={locais.filter((local) => local.cidadeId === lojaAberta?.cidadeId)}
        onClose={() => setLojaAberta(null)}
      />
    </section>
  );
}
