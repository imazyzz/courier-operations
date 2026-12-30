"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Label } from "@/components/ui/label";
import { PendingButton } from "@/components/ui/pending-button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { FOLGA } from "./schemas";

const NAO_DEFINIDO = "NAO_DEFINIDO";

type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

export type OpcaoDaGrade = { valor: string; rotulo: string };

/** Uma linha da grade: motoboy ou funcionário (spec 0012). */
export type PessoaDaGrade = {
  id: string;
  nome: string;
  /** Agrupa a grade: cidade do motoboy, loja do funcionário. */
  grupo: string;
  /** Opções principais, antes de "Folga": lojas do motoboy, ou "Trabalho" do funcionário. */
  opcoes: OpcaoDaGrade[];
  /** Exceções do dia, num grupo à parte (loja de outra cidade ou outra unidade, spec 0011). */
  outras: OpcaoDaGrade[];
};

export type DiaDaGrade = {
  /** `yyyy-mm-dd` */
  data: string;
  /** Ex.: "Seg 19" */
  rotulo: string;
  /** Ex.: "segunda-feira, 19/10" */
  rotuloCompleto: string;
};

type Props = {
  semana: string;
  dias: DiaDaGrade[];
  hoje: string;
  pessoas: PessoaDaGrade[];
  /** Título do grupo de `outras` no select. */
  rotuloOutras: string;
  /** Escolha gravada por dia e pessoa (valor de uma opção ou "FOLGA"); ausente = não definido. */
  escala: Record<string, Record<string, string>>;
  salvar: (input: {
    data: string;
    itens: { id: string; escolha: string | null }[];
  }) => Promise<ActionResult>;
  copiar: (input: { semana: string }) => Promise<ActionResult<{ copiadas: number }>>;
};

function agruparPorGrupo(pessoas: PessoaDaGrade[]): [string, PessoaDaGrade[]][] {
  const grupos = new Map<string, PessoaDaGrade[]>();
  for (const pessoa of pessoas) {
    grupos.set(pessoa.grupo, [...(grupos.get(pessoa.grupo) ?? []), pessoa]);
  }
  return [...grupos].sort(([a], [b]) => a.localeCompare(b, "pt-BR"));
}

export function GradeEscala({
  semana,
  dias,
  hoje,
  pessoas,
  rotuloOutras,
  escala,
  salvar: salvarAction,
  copiar: copiarAction,
}: Props) {
  // Só as alterações ainda não salvas; o resto vem do servidor (atualiza após revalidatePath).
  const [edicoes, setEdicoes] = useState<Record<string, Record<string, string>>>({});
  const [salvando, startSalvar] = useTransition();
  const [copiando, startCopiar] = useTransition();

  const grupos = agruparPorGrupo(pessoas);
  const variosGrupos = grupos.length > 1;
  const diaInicial = dias.some((dia) => dia.data === hoje) ? hoje : dias[0]?.data;

  const escolhaDe = (data: string, id: string) =>
    edicoes[data]?.[id] ?? escala[data]?.[id] ?? NAO_DEFINIDO;

  function alterar(data: string, id: string, valor: string) {
    setEdicoes((atual) => ({ ...atual, [data]: { ...atual[data], [id]: valor } }));
  }

  function salvar(data: string) {
    // Só as pessoas alteradas: não reenvia loja que ficou inválida nem sobrescreve o que outro admin salvou.
    const itens = Object.entries(edicoes[data] ?? {}).map(([id, escolha]) => ({
      id,
      escolha: escolha === NAO_DEFINIDO ? null : escolha,
    }));
    if (itens.length === 0) {
      toast.info("Nenhuma alteração neste dia.");
      return;
    }
    startSalvar(async () => {
      const result = await salvarAction({ data, itens });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setEdicoes((atual) => ({ ...atual, [data]: {} }));
      toast.success("Escala do dia salva.");
    });
  }

  function copiar() {
    startCopiar(async () => {
      const result = await copiarAction({ semana });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      const { copiadas } = result.data;
      toast.success(
        copiadas === 0
          ? "Nada para copiar: os dias já estão lançados ou a semana anterior está vazia."
          : `${copiadas} ${copiadas === 1 ? "lançamento copiado" : "lançamentos copiados"}.`,
      );
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <PendingButton
          variant="outline"
          pending={copiando}
          pendingLabel="Copiando..."
          onClick={copiar}
        >
          Copiar semana anterior
        </PendingButton>
      </div>

      <Tabs defaultValue={diaInicial}>
        <TabsList className="w-full overflow-x-auto" aria-label="Dias da semana">
          {dias.map((dia) => (
            <TabsTrigger key={dia.data} value={dia.data}>
              {dia.rotulo}
              <span className="sr-only">, {dia.rotuloCompleto}</span>
            </TabsTrigger>
          ))}
        </TabsList>

        {dias.map((dia) => {
          const escolhas = pessoas.map((pessoa) => escolhaDe(dia.data, pessoa.id));
          const folgas = escolhas.filter((escolha) => escolha === FOLGA).length;
          const semEscala = escolhas.filter((escolha) => escolha === NAO_DEFINIDO).length;
          const trabalhando = escolhas.length - folgas - semEscala;

          return (
            <TabsContent key={dia.data} value={dia.data} className="flex flex-col gap-4 pt-2">
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {trabalhando} trabalhando · {folgas} folga · {semEscala} sem escala
              </p>

              {grupos.map(([grupo, pessoasDoGrupo]) => (
                <section key={grupo} className="flex flex-col gap-3">
                  {variosGrupos && <h2 className="font-semibold">{grupo}</h2>}
                  {pessoasDoGrupo.map((pessoa) => {
                    const id = `escala-${dia.data}-${pessoa.id}`;
                    const itens: Record<string, string> = {
                      [NAO_DEFINIDO]: "Não definido",
                      [FOLGA]: "Folga",
                      ...Object.fromEntries(
                        [...pessoa.opcoes, ...pessoa.outras].map((opcao) => [
                          opcao.valor,
                          opcao.rotulo,
                        ]),
                      ),
                    };
                    return (
                      <div
                        key={pessoa.id}
                        className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <Label htmlFor={id}>{pessoa.nome}</Label>
                        <Select
                          items={itens}
                          value={escolhaDe(dia.data, pessoa.id)}
                          onValueChange={(valor) =>
                            alterar(dia.data, pessoa.id, valor ?? NAO_DEFINIDO)
                          }
                        >
                          <SelectTrigger id={id} className="w-full sm:w-64">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {pessoa.opcoes.map((opcao) => (
                              <SelectItem key={opcao.valor} value={opcao.valor}>
                                {opcao.rotulo}
                              </SelectItem>
                            ))}
                            <SelectItem value={FOLGA}>Folga</SelectItem>
                            <SelectItem value={NAO_DEFINIDO}>Não definido</SelectItem>
                            {pessoa.outras.length > 0 && (
                              <>
                                <SelectSeparator />
                                <SelectGroup>
                                  <SelectLabel>{rotuloOutras}</SelectLabel>
                                  {pessoa.outras.map((opcao) => (
                                    <SelectItem key={opcao.valor} value={opcao.valor}>
                                      {opcao.rotulo}
                                    </SelectItem>
                                  ))}
                                </SelectGroup>
                              </>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                    );
                  })}
                </section>
              ))}

              <div>
                <PendingButton
                  pending={salvando}
                  pendingLabel="Salvando..."
                  onClick={() => salvar(dia.data)}
                >
                  Salvar dia
                </PendingButton>
              </div>
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}
