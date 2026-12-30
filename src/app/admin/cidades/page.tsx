import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";

import { CidadeFormDialog } from "@/features/cidades/cidade-form-dialog";

export default async function CidadesPage() {
  const cidades = await prisma.cidade.findMany({
    orderBy: { nome: "asc" },
    select: {
      id: true,
      nome: true,
      lojas: { select: { id: true } },
      locaisDeEntrega: { select: { id: true, ativo: true } },
    },
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Cidades</h1>
          <p className="text-sm text-muted-foreground">
            Cadastre cidades, lojas e locais de entrega para liberar o registro de entregas.
          </p>
        </div>
        <CidadeFormDialog />
      </div>

      {cidades.length === 0 ? (
        <Card>
          <CardContent className="text-sm text-muted-foreground">
            Nenhuma cidade cadastrada ainda.
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-2">
          {cidades.map((cidade) => {
            const locaisAtivos = cidade.locaisDeEntrega.filter((local) => local.ativo).length;
            const pronta = locaisAtivos > 0;

            return (
              <Link key={cidade.id} href={`/admin/cidades/${cidade.id}`}>
                <Card className="transition-colors hover:bg-muted/50">
                  <CardHeader className="flex-row items-center justify-between gap-4">
                    <div className="flex flex-col gap-1">
                      <CardTitle>{cidade.nome}</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        {cidade.lojas.length}{" "}
                        {cidade.lojas.length === 1 ? "loja cadastrada" : "lojas cadastradas"} ·{" "}
                        {locaisAtivos}{" "}
                        {locaisAtivos === 1 ? "local de entrega ativo" : "locais de entrega ativos"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={pronta ? "success" : "warning"}>
                        {pronta ? "Pronta para entregas" : "Sem local de entrega ativo"}
                      </Badge>
                      <ChevronRightIcon className="size-4 text-muted-foreground" />
                    </div>
                  </CardHeader>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
