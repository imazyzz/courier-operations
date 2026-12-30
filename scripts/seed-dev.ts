import "dotenv/config";

import { auth } from "@/lib/auth";
import { dataReferenciaDeHoje, diasDaSemana, inicioDaSemana } from "@/lib/data-referencia";
import { prisma } from "@/lib/prisma";

// Dados fictícios para desenvolvimento/verificação manual. Idempotente: rodar
// de novo não duplica nada. Recusa qualquer banco que não seja local.
const SENHA_DEV = process.env.DEV_SEED_PASSWORD ?? "";
if (SENHA_DEV.length < 12) throw new Error("Set DEV_SEED_PASSWORD (12+ characters)");
const DIA_MS = 24 * 60 * 60 * 1000;

function exigirBancoLocal() {
  const url = process.env.DATABASE_URL ?? "";
  const host = (() => {
    try {
      return new URL(url).hostname;
    } catch {
      return "";
    }
  })();
  if (host !== "127.0.0.1" && host !== "localhost") {
    throw new Error("seed-dev só roda contra um Postgres local (127.0.0.1/localhost).");
  }
}

async function garantirUsuario(
  email: string,
  name: string,
  role: "ADMIN" | "MOTOBOY" | "FUNCIONARIO",
  vinculo: { motoboyId?: string; funcionarioId?: string } = {},
) {
  let user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    // `createUser` (plugin admin) em vez de `signUpEmail`: o cadastro público grava o
    // role padrão do plugin ("user"), que não existe no enum `Role`.
    const created = await auth.api.createUser({
      body: { email, password: SENHA_DEV, name, role, data: { emailVerified: true } },
    });
    user = await prisma.user.findUniqueOrThrow({ where: { id: created.user.id } });
  }
  await prisma.user.update({
    where: { id: user.id },
    data: {
      role,
      motoboyId: vinculo.motoboyId ?? null,
      funcionarioId: vinculo.funcionarioId ?? null,
      emailVerified: true,
    },
  });
  return user;
}

async function main() {
  exigirBancoLocal();

  const cidade = await prisma.cidade.upsert({
    where: { nome: "Cidade Teste" },
    update: {},
    create: { nome: "Cidade Teste" },
  });

  const nomesLojas = ["Courier Centro", "Courier Sul", "Mercado Bom Preço", "Farmácia Vida"];
  const lojas = await Promise.all(
    nomesLojas.map((nome) =>
      prisma.loja.upsert({
        where: { cidadeId_nome: { cidadeId: cidade.id, nome } },
        update: {},
        create: { nome, cidadeId: cidade.id },
      }),
    ),
  );

  const locaisDef = [
    { nome: "Bairro Centro", valor: "5.00" },
    { nome: "Bairro Jardim", valor: "7.00" },
    { nome: "Zona Rural", valor: "12.00" },
  ];
  const locais: { id: string; valor: { toString(): string } }[] = [];
  for (const def of locaisDef) {
    const existente = await prisma.localDeEntrega.findFirst({
      where: { cidadeId: cidade.id, nome: def.nome },
    });
    locais.push(
      existente ?? (await prisma.localDeEntrega.create({ data: { ...def, cidadeId: cidade.id } })),
    );
  }

  async function garantirMotoboy(nome: string, status: "ATIVO" | "INATIVO") {
    const existente = await prisma.motoboy.findFirst({ where: { nome, cidadeId: cidade.id } });
    return (
      existente ?? (await prisma.motoboy.create({ data: { nome, cidadeId: cidade.id, status } }))
    );
  }

  const joao = await garantirMotoboy("João Teste", "ATIVO");
  const pedro = await garantirMotoboy("Pedro Teste", "ATIVO");
  const rafael = await garantirMotoboy("Rafael Inativo", "INATIVO");

  const admin = await garantirUsuario("admin@courier.test", "Admin Teste", "ADMIN");
  await garantirUsuario("motoboy@courier.test", joao.nome, "MOTOBOY", { motoboyId: joao.id });
  await garantirUsuario("pedro@courier.test", pedro.nome, "MOTOBOY", { motoboyId: pedro.id });
  await garantirUsuario("inativo@courier.test", rafael.nome, "MOTOBOY", { motoboyId: rafael.id });

  // Outra cidade com uma loja e um local: testa o empréstimo do dia (spec 0011).
  const vizinha = await prisma.cidade.upsert({
    where: { nome: "Cidade Vizinha" },
    update: {},
    create: { nome: "Cidade Vizinha" },
  });
  await prisma.loja.upsert({
    where: { cidadeId_nome: { cidadeId: vizinha.id, nome: "Courier Vizinha" } },
    update: {},
    create: { nome: "Courier Vizinha", cidadeId: vizinha.id },
  });
  if (!(await prisma.localDeEntrega.findFirst({ where: { cidadeId: vizinha.id } }))) {
    await prisma.localDeEntrega.create({
      data: { nome: "Centro Vizinho", valor: "9.00", cidadeId: vizinha.id },
    });
  }

  // Funcionários da loja Courier Centro (spec 0012).
  async function garantirFuncionario(nome: string) {
    const existente = await prisma.funcionario.findFirst({ where: { nome } });
    return existente ?? (await prisma.funcionario.create({ data: { nome, lojaId: lojas[0].id } }));
  }
  const ana = await garantirFuncionario("Ana Funcionária");
  const bia = await garantirFuncionario("Bia Funcionária");
  // Bia é a responsável pela escala (spec 0013).
  await prisma.funcionario.update({ where: { id: bia.id }, data: { podeEditarEscala: true } });
  await garantirUsuario("ana@courier.test", ana.nome, "FUNCIONARIO", { funcionarioId: ana.id });
  await garantirUsuario("bia@courier.test", bia.nome, "FUNCIONARIO", { funcionarioId: bia.id });

  await prisma.motoboyLoja.createMany({
    data: [
      ...lojas.map((loja) => ({ motoboyId: joao.id, lojaId: loja.id })),
      { motoboyId: pedro.id, lojaId: lojas[0].id },
    ],
    skipDuplicates: true,
  });

  // Escala da semana atual (spec 0010): uma folga por motoboy; Pedro folga
  // hoje, João três dias depois. Upsert mantém idempotente.
  const hojeEscala = dataReferenciaDeHoje();
  const dias = diasDaSemana(inicioDaSemana(hojeEscala));
  const indiceHoje = dias.findIndex((dia) => dia.getTime() === hojeEscala.getTime());
  const planos = [
    { motoboyId: pedro.id, folga: indiceHoje, lojaIds: [lojas[0].id] },
    { motoboyId: joao.id, folga: (indiceHoje + 3) % 7, lojaIds: lojas.map((loja) => loja.id) },
  ];
  for (const plano of planos) {
    for (const [i, dataReferencia] of dias.entries()) {
      const escala =
        i === plano.folga
          ? { situacao: "FOLGA" as const, lojaId: null }
          : { situacao: "TRABALHO" as const, lojaId: plano.lojaIds[i % plano.lojaIds.length] };
      await prisma.escalaDia.upsert({
        where: { motoboyId_dataReferencia: { motoboyId: plano.motoboyId, dataReferencia } },
        update: { ...escala, definidoPorId: admin.id },
        create: { ...escala, motoboyId: plano.motoboyId, dataReferencia, definidoPorId: admin.id },
      });
    }
  }

  // Ana folga hoje; Bia trabalha todos os dias. Upsert mantém idempotente.
  for (const funcionario of [ana, bia]) {
    for (const dataReferencia of dias) {
      const situacao =
        funcionario.id === ana.id && dataReferencia.getTime() === hojeEscala.getTime()
          ? ("FOLGA" as const)
          : ("TRABALHO" as const);
      await prisma.escalaFuncionarioDia.upsert({
        where: {
          funcionarioId_dataReferencia: { funcionarioId: funcionario.id, dataReferencia },
        },
        update: { situacao, lojaId: null, definidoPorId: admin.id },
        create: {
          funcionarioId: funcionario.id,
          dataReferencia,
          situacao,
          definidoPorId: admin.id,
        },
      });
    }
  }

  if ((await prisma.registroDeEntrega.count({ where: { motoboyId: joao.id } })) === 0) {
    const hoje = dataReferenciaDeHoje();
    const registros = Array.from({ length: 20 }, (_, i) => {
      const local = locais[i % locais.length];
      const quantidade = (i % 4) + 1;
      const valor = Number(local.valor.toString());
      return {
        motoboyId: joao.id,
        lojaId: lojas[i % lojas.length].id,
        localEntregaId: local.id,
        quantidade,
        valorUnitarioAplicado: valor.toFixed(2),
        valorTotalAplicado: (valor * quantidade).toFixed(2),
        dataReferencia: new Date(hoje.getTime() - (i % 14) * DIA_MS),
      };
    });
    await prisma.registroDeEntrega.createMany({ data: registros });

    const antigos = await prisma.registroDeEntrega.findMany({
      where: { motoboyId: joao.id, dataReferencia: { lt: hoje } },
      take: 2,
      orderBy: { dataReferencia: "asc" },
    });
    await prisma.solicitacaoDeAlteracao.createMany({
      data: [
        {
          motoboyId: joao.id,
          tipo: "CORRECAO_QUANTIDADE",
          registroId: antigos[0].id,
          quantidadeNova: antigos[0].quantidade + 1,
          dataReferenciaAlvo: antigos[0].dataReferencia,
          motivo: "Esqueci uma entrega nesse dia.",
        },
        {
          motoboyId: joao.id,
          tipo: "EXCLUSAO",
          registroId: antigos[1].id,
          dataReferenciaAlvo: antigos[1].dataReferencia,
          motivo: "Registrei em duplicidade.",
        },
      ],
    });
  }

  console.log(
    `Seed de dev pronto. Logins: admin@courier.test, motoboy@courier.test, pedro@courier.test, inativo@courier.test, ana@courier.test, bia@courier.test`,
  );
}

main()
  .catch((error) => {
    console.error("Falha no seed de dev:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
