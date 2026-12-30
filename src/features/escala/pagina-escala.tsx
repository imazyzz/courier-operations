import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  dataReferenciaDeHoje,
  diasDaSemana,
  inicioDaSemana,
  somarDias,
} from "@/lib/data-referencia";
import { cn } from "@/lib/utils";
import {
  dataDeInputParaReferencia,
  dataReferenciaParaInput,
  formatoData,
  type SearchParamsCru,
} from "@/features/faturamento/filtros";

import {
  copiarSemanaAnterior,
  copiarSemanaAnteriorDeFuncionarios,
  salvarEscalaDeFuncionariosDoDia,
  salvarEscalaDoDia,
} from "./actions";
import {
  buscarLojasAtivasComCidade,
  gradeDeFuncionarios,
  gradeDeMotoboys,
} from "./grade-consultas";
import { GradeEscala } from "./grade-escala";

const DIAS_CURTOS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const formatoDiaCompleto = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
  weekday: "long",
  day: "2-digit",
  month: "2-digit",
});

type Quem = "motoboys" | "funcionarios";

/**
 * Tela de lançar a escala da semana (spec 0010), com abas de motoboys e
 * funcionários (spec 0012). `basePath` é a rota que a usa.
 */
export async function PaginaEscala({
  basePath,
  searchParams,
}: {
  basePath: string;
  searchParams: SearchParamsCru;
}) {
  const { semana: semanaParam, quem: quemParam } = searchParams;
  const quem: Quem = quemParam === "funcionarios" ? "funcionarios" : "motoboys";
  const informada = typeof semanaParam === "string" ? dataDeInputParaReferencia(semanaParam) : null;
  const segunda = inicioDaSemana(informada ?? dataReferenciaDeHoje());
  const dias = diasDaSemana(segunda);

  const lojasAtivas = await buscarLojasAtivasComCidade();
  const { pessoas, escala } =
    quem === "motoboys"
      ? await gradeDeMotoboys(segunda, lojasAtivas)
      : await gradeDeFuncionarios(segunda, lojasAtivas);

  const link = (params: { semana?: Date; quem?: Quem }) => {
    const query = new URLSearchParams({
      semana: dataReferenciaParaInput(params.semana ?? segunda),
      ...((params.quem ?? quem) === "funcionarios" ? { quem: "funcionarios" } : {}),
    });
    return `${basePath}?${query.toString()}`;
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Escala</h1>
        <p className="text-sm text-muted-foreground">
          {quem === "motoboys"
            ? "Lance, para cada dia, em qual loja cada motoboy trabalha ou se está de folga."
            : "Lance, para cada dia, quem trabalha e quem está de folga em cada loja."}
        </p>
      </div>

      <nav aria-label="Quem escalar" className="flex w-fit rounded-xl bg-muted p-1">
        {(
          [
            ["motoboys", "Motoboys"],
            ["funcionarios", "Funcionários"],
          ] as const
        ).map(([valor, rotulo]) => (
          <Link
            key={valor}
            href={link({ quem: valor })}
            aria-current={quem === valor ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center rounded-lg px-3.5 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              quem === valor
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {rotulo}
          </Link>
        ))}
      </nav>

      <nav aria-label="Navegar entre semanas" className="flex items-center justify-between gap-2">
        <Link
          href={link({ semana: somarDias(segunda, -7) })}
          className={buttonVariants({ variant: "outline" })}
          aria-label="Semana anterior"
        >
          <ChevronLeft aria-hidden="true" />
          Anterior
        </Link>
        <p className="text-sm font-medium">
          {formatoData.format(segunda)} a {formatoData.format(dias[6] ?? segunda)}
        </p>
        <Link
          href={link({ semana: somarDias(segunda, 7) })}
          className={buttonVariants({ variant: "outline" })}
          aria-label="Próxima semana"
        >
          Próxima
          <ChevronRight aria-hidden="true" />
        </Link>
      </nav>

      {pessoas.length === 0 ? (
        <Card>
          <CardContent className="text-sm text-muted-foreground">
            {quem === "motoboys"
              ? "Nenhum motoboy ativo para escalar."
              : "Nenhum funcionário ativo para escalar."}
          </CardContent>
        </Card>
      ) : (
        <GradeEscala
          key={quem}
          semana={dataReferenciaParaInput(segunda)}
          hoje={dataReferenciaParaInput(dataReferenciaDeHoje())}
          dias={dias.map((dia) => ({
            data: dataReferenciaParaInput(dia),
            rotulo: `${DIAS_CURTOS[dia.getUTCDay()]} ${dia.getUTCDate()}`,
            rotuloCompleto: formatoDiaCompleto.format(dia),
          }))}
          pessoas={pessoas}
          rotuloOutras={quem === "motoboys" ? "Outras cidades" : "Outra unidade"}
          escala={escala}
          salvar={quem === "motoboys" ? salvarEscalaDoDia : salvarEscalaDeFuncionariosDoDia}
          copiar={quem === "motoboys" ? copiarSemanaAnterior : copiarSemanaAnteriorDeFuncionarios}
        />
      )}
    </div>
  );
}
