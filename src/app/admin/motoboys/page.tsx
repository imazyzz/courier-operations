import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { dataReferenciaDeHoje } from "@/lib/data-referencia";
import { prisma } from "@/lib/prisma";

import { buscarEscalaDoDia } from "@/features/escala/consultas";
import { EscalaDoDia } from "@/features/escala/escala-do-dia";

import { MotoboyFormDialog } from "@/features/motoboys/motoboy-form-dialog";
import { MotoboysTable } from "@/features/motoboys/motoboys-table";

export default async function MotoboysPage() {
  const [motoboys, cidades, escalaDeHoje] = await Promise.all([
    prisma.motoboy.findMany({
      orderBy: { nome: "asc" },
      select: {
        id: true,
        nome: true,
        status: true,
        cidadeId: true,
        cidade: { select: { nome: true } },
        usuario: { select: { email: true } },
        lojas: { select: { lojaId: true } },
      },
    }),
    prisma.cidade.findMany({
      orderBy: { nome: "asc" },
      select: {
        id: true,
        nome: true,
        lojas: { select: { id: true, nome: true, ativa: true }, orderBy: { nome: "asc" } },
      },
    }),
    buscarEscalaDoDia(dataReferenciaDeHoje()),
  ]);

  const rows = motoboys.map((motoboy) => ({
    id: motoboy.id,
    nome: motoboy.nome,
    status: motoboy.status,
    cidadeId: motoboy.cidadeId,
    cidadeNome: motoboy.cidade.nome,
    email: motoboy.usuario?.email ?? "",
    lojaIds: motoboy.lojas.map((loja) => loja.lojaId),
  }));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Motoboys</h1>
          <p className="text-sm text-muted-foreground">
            Cadastre motoboys, associe cada um a uma cidade e às lojas onde pode registrar entregas.
          </p>
        </div>
        {cidades.length > 0 && <MotoboyFormDialog mode="create" cidades={cidades} />}
      </div>

      <Card size="sm">
        <CardHeader>
          <CardTitle>Hoje</CardTitle>
          <CardAction>
            <Link
              href="/admin/escala"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Lançar escala
            </Link>
          </CardAction>
        </CardHeader>
        <CardContent>
          <EscalaDoDia escala={escalaDeHoje} />
        </CardContent>
      </Card>

      {cidades.length === 0 ? (
        <Card>
          <CardContent className="text-sm text-muted-foreground">
            Cadastre uma cidade antes de cadastrar motoboys.
          </CardContent>
        </Card>
      ) : (
        <MotoboysTable motoboys={rows} cidades={cidades} />
      )}
    </div>
  );
}
