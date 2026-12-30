import type { EscalaDoDiaAgrupada } from "./escala";

type Props = {
  escala: EscalaDoDiaAgrupada;
  /** Falso na visão do motoboy: "sem escala" é pendência do admin, não informação da equipe. */
  mostrarSemEscala?: boolean;
};

/** Lista "quem trabalha onde / quem está de folga" de um dia (spec 0010). */
export function EscalaDoDia({ escala, mostrarSemEscala = true }: Props) {
  const { trabalhando, folga, semEscala } = escala;

  if (trabalhando.length === 0 && folga.length === 0) {
    return <p className="text-sm text-muted-foreground">Escala do dia ainda não lançada.</p>;
  }

  return (
    <dl className="flex flex-col gap-3 text-sm">
      {trabalhando.length > 0 && (
        <div>
          <dt className="font-medium">Trabalhando ({trabalhando.length})</dt>
          <dd>
            <ul className="mt-1 flex flex-col gap-0.5">
              {trabalhando.map((item) => (
                <li key={item.motoboyId}>
                  {item.nome}{" "}
                  {item.lojaNome && (
                    <span className="text-muted-foreground">· {item.lojaNome}</span>
                  )}
                </li>
              ))}
            </ul>
          </dd>
        </div>
      )}
      {folga.length > 0 && (
        <div>
          <dt className="font-medium">De folga ({folga.length})</dt>
          <dd className="mt-1">{folga.map((m) => m.nome).join(", ")}</dd>
        </div>
      )}
      {mostrarSemEscala && semEscala.length > 0 && (
        <div>
          <dt className="font-medium text-muted-foreground">Sem escala ({semEscala.length})</dt>
          <dd className="mt-1 text-muted-foreground">{semEscala.map((m) => m.nome).join(", ")}</dd>
        </div>
      )}
    </dl>
  );
}
