import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EscalaDoDia } from "@/features/escala/escala-do-dia";
import { funcionariosDaLojaNoDia, motoboysDaLojaNoDia } from "@/features/escala/funcionarios";
import {
  dataDeInputParaReferencia,
  dataReferenciaParaInput,
  type SearchParamsCru,
} from "@/features/faturamento/filtros";
import {
  dataReferenciaDeHoje,
  diasDaSemana,
  inicioDaSemana,
  somarDias,
} from "@/lib/data-referencia";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { cn } from "@/lib/utils";

// `dataReferencia` é meia-noite UTC do dia de São Paulo: formata em UTC.
const formatoDia = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
  weekday: "long",
  day: "2-digit",
  month: "2-digit",
});
const formatoCurto = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
  day: "2-digit",
  month: "2-digit",
});

type LinhaPropria = {
  situacao: "TRABALHO" | "FOLGA";
  loja: { nome: string; cidade: { nome: string } } | null;
};

function descricaoDoDia(linha: LinhaPropria | undefined): string {
  if (!linha) return "Escala não lançada";
  if (linha.situacao === "FOLGA") return "Folga";
  return linha.loja ? `Trabalho em ${linha.loja.nome} (${linha.loja.cidade.nome})` : "Trabalho";
}

export default async function FuncionarioHomePage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsCru>;
}) {
  const user = await requireRole("FUNCIONARIO");
  const { dia: diaParam } = await searchParams;
  const hoje = dataReferenciaDeHoje();
  const dia = (typeof diaParam === "string" && dataDeInputParaReferencia(diaParam)) || hoje;
  const segunda = inicioDaSemana(dia);
  const dias = diasDaSemana(segunda);

  const [eu, minhasLinhas] = await Promise.all([
    prisma.funcionario.findUniqueOrThrow({
      where: { id: user.funcionario.id },
      select: { nome: true, lojaId: true, loja: { select: { nome: true } } },
    }),
    prisma.escalaFuncionarioDia.findMany({
      where: {
        funcionarioId: user.funcionario.id,
        dataReferencia: { gte: segunda, lt: somarDias(segunda, 7) },
      },
      select: {
        dataReferencia: true,
        situacao: true,
        lojaId: true,
        loja: { select: { nome: true, cidade: { select: { nome: true } } } },
      },
    }),
  ]);
  const minhaLinha = new Map(minhasLinhas.map((linha) => [linha.dataReferencia.getTime(), linha]));

  // A equipe do dia é a da loja onde eu estou nele (a base, ou a outra unidade).
  const linhaDoDia = minhaLinha.get(dia.getTime());
  const lojaDoDiaId = linhaDoDia?.lojaId ?? eu.lojaId;
  const lojaDoDiaNome = linhaDoDia?.loja?.nome ?? eu.loja.nome;

  const [funcionarios, motoboys] = await Promise.all([
    prisma.funcionario.findMany({
      where: {
        ativo: true,
        OR: [
          { lojaId: lojaDoDiaId },
          { escalas: { some: { dataReferencia: dia, lojaId: lojaDoDiaId } } },
        ],
      },
      select: {
        id: true,
        nome: true,
        lojaId: true,
        loja: { select: { nome: true } },
        escalas: { where: { dataReferencia: dia }, select: { situacao: true, lojaId: true } },
      },
    }),
    prisma.motoboy.findMany({
      where: {
        status: "ATIVO",
        OR: [
          { lojas: { some: { lojaId: lojaDoDiaId } } },
          { escalas: { some: { dataReferencia: dia, lojaId: lojaDoDiaId } } },
        ],
      },
      select: {
        id: true,
        nome: true,
        lojas: { select: { lojaId: true } },
        escalas: { where: { dataReferencia: dia }, select: { situacao: true, lojaId: true } },
      },
    }),
  ]);

  const equipeDeFuncionarios = funcionariosDaLojaNoDia(
    lojaDoDiaId,
    funcionarios.map((f) => ({ id: f.id, nome: f.nome, lojaId: f.lojaId, lojaNome: f.loja.nome })),
    funcionarios.flatMap((f) => f.escalas.map((linha) => ({ funcionarioId: f.id, ...linha }))),
  );
  const equipeDeMotoboys = motoboysDaLojaNoDia(
    lojaDoDiaId,
    motoboys.map((m) => ({ id: m.id, nome: m.nome, lojaIds: m.lojas.map((l) => l.lojaId) })),
    motoboys.flatMap((m) => m.escalas.map((linha) => ({ motoboyId: m.id, ...linha }))),
  );

  const linkDoDia = (data: Date) => `/funcionario?dia=${dataReferenciaParaInput(data)}`;

  return (
    <div className="flex flex-col gap-5">
      <section
        aria-label="Seu dia"
        className="-mx-4 -mt-4 bg-primary px-5 pt-4 pb-5 text-primary-foreground"
      >
        <h1 className="text-sm font-medium text-primary-foreground/80">Olá, {eu.nome}</h1>
        <p className="mt-1 text-2xl font-bold tracking-tight">
          {descricaoDoDia(minhaLinha.get(hoje.getTime()))} hoje
        </p>
        <p className="mt-1 text-sm text-primary-foreground/80">Sua loja: {eu.loja.nome}</p>
      </section>

      <section aria-labelledby="titulo-semana" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <Link
            href={linkDoDia(somarDias(segunda, -7))}
            className={buttonVariants({ variant: "outline", size: "icon" })}
            aria-label="Semana anterior"
          >
            <ChevronLeft aria-hidden="true" />
          </Link>
          <h2 id="titulo-semana" className="text-base font-semibold">
            Semana de {formatoCurto.format(segunda)} a {formatoCurto.format(dias[6] ?? segunda)}
          </h2>
          <Link
            href={linkDoDia(somarDias(segunda, 7))}
            className={buttonVariants({ variant: "outline", size: "icon" })}
            aria-label="Próxima semana"
          >
            <ChevronRight aria-hidden="true" />
          </Link>
        </div>

        <ul className="flex flex-col gap-2">
          {dias.map((d) => {
            const linha = minhaLinha.get(d.getTime());
            const selecionado = d.getTime() === dia.getTime();
            return (
              <li key={d.getTime()}>
                <Link
                  href={linkDoDia(d)}
                  aria-current={selecionado ? "date" : undefined}
                  className={cn(
                    "flex min-h-12 items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    selecionado ? "border-primary bg-accent/20" : "border-border bg-background",
                  )}
                >
                  <span className="font-medium first-letter:uppercase">
                    {formatoDia.format(d)}
                    {d.getTime() === hoje.getTime() && " (hoje)"}
                  </span>
                  <span
                    className={cn(
                      "text-right",
                      linha?.situacao === "FOLGA" ? "font-semibold" : "text-muted-foreground",
                    )}
                  >
                    {descricaoDoDia(linha)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <Card size="sm">
        <CardHeader>
          <CardTitle>
            Equipe da {lojaDoDiaNome} ·{" "}
            <span className="first-letter:uppercase">{formatoDia.format(dia)}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">Funcionários</h3>
            <EscalaDoDia escala={equipeDeFuncionarios} mostrarSemEscala={false} />
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">Motoboys</h3>
            <EscalaDoDia escala={equipeDeMotoboys} mostrarSemEscala={false} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
