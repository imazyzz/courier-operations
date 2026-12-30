"use client";

import { Minus, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";

import { passoQuantidade, QUANTIDADE_MAX, QUANTIDADE_MIN } from "./quantidade";

export function QuantidadeStepper({
  id,
  value,
  onChange,
  invalid,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-border p-1.5">
      <Button
        type="button"
        variant="secondary"
        size="icon-lg"
        className="rounded-xl"
        aria-label="Diminuir quantidade"
        disabled={Number(value) <= QUANTIDADE_MIN}
        onClick={() => onChange(passoQuantidade(value, -1))}
      >
        <Minus aria-hidden="true" />
      </Button>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={QUANTIDADE_MIN}
        max={QUANTIDADE_MAX}
        value={value}
        aria-invalid={invalid}
        // Texto cru: dá para apagar e digitar "25"; o schema valida no envio.
        onChange={(event) => onChange(event.target.value.replace(/\D/g, ""))}
        className="w-16 [appearance:textfield] bg-transparent text-center text-2xl font-semibold tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring/50 rounded-md [&::-webkit-inner-spin-button]:appearance-none"
      />
      <Button
        type="button"
        size="icon-lg"
        className="rounded-xl bg-accent text-accent-foreground hover:bg-accent/85"
        aria-label="Aumentar quantidade"
        disabled={Number(value) >= QUANTIDADE_MAX}
        onClick={() => onChange(passoQuantidade(value, 1))}
      >
        <Plus aria-hidden="true" />
      </Button>
    </div>
  );
}
