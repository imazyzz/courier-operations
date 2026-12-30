import { redirect } from "next/navigation";

import { PaginaEscala } from "@/features/escala/pagina-escala";
import type { SearchParamsCru } from "@/features/faturamento/filtros";
import { requireRole } from "@/lib/session";

/** Responsável pela escala (spec 0013): a mesma tela do admin, dentro da área do funcionário. */
export default async function EditarEscalaPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsCru>;
}) {
  const user = await requireRole("FUNCIONARIO");
  if (!user.funcionario.podeEditarEscala) {
    redirect("/funcionario");
  }

  return <PaginaEscala basePath="/funcionario/escala" searchParams={await searchParams} />;
}
