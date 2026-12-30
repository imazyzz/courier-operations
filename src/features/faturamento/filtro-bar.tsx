"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { dataReferenciaParaInput } from "./filtros";

export type MotoboyOpcao = { id: string; nome: string };

export function FiltroBar({
  basePath,
  motoboys,
  motoboyId,
  de,
  ate,
}: {
  basePath: string;
  motoboys?: MotoboyOpcao[];
  motoboyId: string | undefined;
  de: Date;
  ate: Date;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function atualizar(proximo: Partial<{ motoboyId: string; de: string; ate: string }>) {
    const params = new URLSearchParams({
      motoboyId: proximo.motoboyId ?? motoboyId ?? "todos",
      de: proximo.de ?? dataReferenciaParaInput(de),
      ate: proximo.ate ?? dataReferenciaParaInput(ate),
    });

    startTransition(() => {
      router.push(`${basePath}?${params.toString()}`);
    });
  }

  return (
    <div className="flex flex-wrap items-end gap-3">
      {motoboys ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filtro-motoboy">Motoboy</Label>
          <Select
            value={motoboyId ?? "todos"}
            onValueChange={(valor) => atualizar({ motoboyId: valor as string })}
            disabled={isPending}
          >
            <SelectTrigger id="filtro-motoboy" className="w-48">
              <SelectValue placeholder="Todos os motoboys" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os motoboys</SelectItem>
              {motoboys.map((motoboy) => (
                <SelectItem key={motoboy.id} value={motoboy.id}>
                  {motoboy.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="filtro-de">De</Label>
        <Input
          id="filtro-de"
          type="date"
          className="w-40"
          value={dataReferenciaParaInput(de)}
          max={dataReferenciaParaInput(ate)}
          disabled={isPending}
          onChange={(event) => event.target.value && atualizar({ de: event.target.value })}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="filtro-ate">Até</Label>
        <Input
          id="filtro-ate"
          type="date"
          className="w-40"
          value={dataReferenciaParaInput(ate)}
          min={dataReferenciaParaInput(de)}
          disabled={isPending}
          onChange={(event) => event.target.value && atualizar({ ate: event.target.value })}
        />
      </div>
    </div>
  );
}
