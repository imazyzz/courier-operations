import { PaginaEscala } from "@/features/escala/pagina-escala";
import type { SearchParamsCru } from "@/features/faturamento/filtros";

export default async function EscalaPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsCru>;
}) {
  return <PaginaEscala basePath="/admin/escala" searchParams={await searchParams} />;
}
