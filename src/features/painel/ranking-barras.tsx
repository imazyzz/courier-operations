import Link from "next/link";

import { formatoMoeda } from "@/features/faturamento/filtros";

export type LinhaRanking = {
  motoboyId: string;
  nome: string;
  cidadeNome: string;
  quantidade: number;
  valorTotal: number;
};

export function RankingBarras({
  linhas,
  periodoQuery,
}: {
  linhas: LinhaRanking[];
  periodoQuery: string;
}) {
  const maximo = Math.max(1, ...linhas.map((linha) => linha.quantidade));

  return (
    <ol className="flex flex-col gap-1">
      {linhas.map((linha) => (
        <li key={linha.motoboyId}>
          <Link
            href={`/admin/entregas?motoboyId=${linha.motoboyId}&${periodoQuery}`}
            className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 rounded-xl px-2 py-2 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{linha.nome}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {linha.cidadeNome}
              </span>
            </span>
            <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-muted">
              <span
                className="block h-full rounded-full bg-primary"
                style={{ width: `${(linha.quantidade / maximo) * 100}%` }}
              />
            </span>
            <span className="text-right">
              <span className="block text-sm font-semibold tabular-nums">
                {linha.quantidade} {linha.quantidade === 1 ? "entrega" : "entregas"}
              </span>
              <span className="block text-xs text-muted-foreground tabular-nums">
                {formatoMoeda.format(linha.valorTotal)}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
