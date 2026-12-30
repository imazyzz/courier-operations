"use client";

import { ptBR } from "date-fns/locale";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Calendar } from "@/components/ui/calendar";
import { dataReferenciaParaInput } from "@/features/faturamento/filtros";
import { cn } from "@/lib/utils";

import { mesReferenciaParaInput } from "./filtros";

/**
 * `react-day-picker` lê ano/mês/dia com getters LOCAIS do navegador. As
 * datas de referência do app são meia noite UTC representando um dia de
 * São Paulo (`data-referencia.ts`); passadas direto, um navegador com fuso
 * diferente de UTC leria o dia errado. Converte para um `Date` "local" com
 * os mesmos campos de ano/mês/dia, e de volta, no mesmo padrão já usado
 * para a conversão de fuso do lado do servidor.
 */
function referenciaParaDataLocal(data: Date): Date {
  return new Date(data.getUTCFullYear(), data.getUTCMonth(), data.getUTCDate());
}

function dataLocalParaReferencia(data: Date): Date {
  return new Date(Date.UTC(data.getFullYear(), data.getMonth(), data.getDate()));
}

export function HistoricoCalendario({
  basePath,
  mesReferencia,
  diaSelecionado,
  hoje,
  diasComEntregas,
}: {
  basePath: string;
  mesReferencia: Date;
  diaSelecionado: Date;
  hoje: Date;
  diasComEntregas: string[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function navegar(proximo: { data?: Date; mes?: Date }) {
    const data = proximo.data ?? diaSelecionado;
    const mes = proximo.mes ?? mesReferencia;
    const params = new URLSearchParams({
      data: dataReferenciaParaInput(data),
      mes: mesReferenciaParaInput(mes),
    });

    startTransition(() => {
      router.push(`${basePath}?${params.toString()}`);
    });
  }

  return (
    <Calendar
      mode="single"
      locale={ptBR}
      month={referenciaParaDataLocal(mesReferencia)}
      selected={referenciaParaDataLocal(diaSelecionado)}
      disabled={{ after: referenciaParaDataLocal(hoje) }}
      modifiers={{
        comEntregas: diasComEntregas.map((dia) =>
          referenciaParaDataLocal(new Date(`${dia}T00:00:00.000Z`)),
        ),
      }}
      modifiersClassNames={{
        comEntregas:
          "after:absolute after:bottom-1 after:left-1/2 after:size-1 after:-translate-x-1/2 after:rounded-full after:bg-primary",
      }}
      onMonthChange={(mes) => navegar({ mes: dataLocalParaReferencia(mes) })}
      onSelect={(dia) => {
        if (!dia) return;
        const referencia = dataLocalParaReferencia(dia);
        navegar({ data: referencia, mes: referencia });
      }}
      className={cn("mx-auto", isPending && "opacity-70")}
    />
  );
}
