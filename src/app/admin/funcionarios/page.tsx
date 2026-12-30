import { Card, CardContent } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";

import { FuncionarioFormDialog } from "@/features/funcionarios/funcionario-form-dialog";
import { FuncionariosTable } from "@/features/funcionarios/funcionarios-table";

export default async function FuncionariosPage() {
  const [funcionarios, cidades] = await Promise.all([
    prisma.funcionario.findMany({
      orderBy: { nome: "asc" },
      select: {
        id: true,
        nome: true,
        ativo: true,
        lojaId: true,
        podeEditarEscala: true,
        loja: { select: { nome: true, cidade: { select: { nome: true } } } },
        usuario: { select: { email: true } },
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
  ]);

  const rows = funcionarios.map((funcionario) => ({
    id: funcionario.id,
    nome: funcionario.nome,
    ativo: funcionario.ativo,
    lojaId: funcionario.lojaId,
    lojaNome: funcionario.loja.nome,
    cidadeNome: funcionario.loja.cidade.nome,
    email: funcionario.usuario?.email ?? "",
    podeEditarEscala: funcionario.podeEditarEscala,
  }));

  const temLojas = cidades.some((cidade) => cidade.lojas.length > 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Funcionários</h1>
          <p className="text-sm text-muted-foreground">
            Cadastre funcionários das lojas. Eles entram para ver a escala de trabalho e folgas.
          </p>
        </div>
        {temLojas && <FuncionarioFormDialog mode="create" cidades={cidades} />}
      </div>

      {temLojas ? (
        <FuncionariosTable funcionarios={rows} cidades={cidades} />
      ) : (
        <Card>
          <CardContent className="text-sm text-muted-foreground">
            Cadastre uma loja antes de cadastrar funcionários.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
