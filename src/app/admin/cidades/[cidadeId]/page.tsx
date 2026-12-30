import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { prisma } from "@/lib/prisma";

import { LocalDeEntregaFormDialog } from "@/features/cidades/local-de-entrega-form-dialog";
import { LocaisDeEntregaTable } from "@/features/cidades/locais-de-entrega-table";
import { LojaFormDialog } from "@/features/cidades/loja-form-dialog";
import { LojasTable } from "@/features/cidades/lojas-table";

export default async function CidadeDetalhePage({
  params,
}: {
  params: Promise<{ cidadeId: string }>;
}) {
  const { cidadeId } = await params;

  const cidade = await prisma.cidade.findUnique({
    where: { id: cidadeId },
    select: {
      id: true,
      nome: true,
      lojas: { select: { id: true, nome: true, ativa: true }, orderBy: { nome: "asc" } },
      locaisDeEntrega: {
        select: { id: true, nome: true, valor: true, ativo: true },
        orderBy: { nome: "asc" },
      },
    },
  });

  if (!cidade) {
    notFound();
  }

  const lojas = cidade.lojas;
  const locais = cidade.locaisDeEntrega.map((local) => ({
    ...local,
    valor: local.valor.toString(),
  }));

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link
          href="/admin/cidades"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeftIcon className="size-4" />
          Cidades
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">{cidade.nome}</h1>
      </div>

      <Tabs defaultValue="lojas">
        <TabsList>
          <TabsTrigger value="lojas">Lojas</TabsTrigger>
          <TabsTrigger value="locais">Locais de entrega</TabsTrigger>
        </TabsList>

        <TabsContent value="lojas" className="flex flex-col gap-4">
          <div className="flex justify-end">
            <LojaFormDialog cidadeId={cidade.id} />
          </div>
          <LojasTable lojas={lojas} />
        </TabsContent>

        <TabsContent value="locais" className="flex flex-col gap-4">
          <div className="flex justify-end">
            <LocalDeEntregaFormDialog cidadeId={cidade.id} />
          </div>
          <LocaisDeEntregaTable locais={locais} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
