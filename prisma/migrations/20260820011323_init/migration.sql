-- CreateEnum
CREATE TYPE "StatusMotoboy" AS ENUM ('ATIVO', 'INATIVO');

-- CreateTable
CREATE TABLE "cidades" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cidades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lojas" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "cidadeId" TEXT NOT NULL,
    "ativa" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lojas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "locais_de_entrega" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "cidadeId" TEXT NOT NULL,
    "valor" DECIMAL(10,2) NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "locais_de_entrega_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "motoboys" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "cidadeId" TEXT NOT NULL,
    "status" "StatusMotoboy" NOT NULL DEFAULT 'ATIVO',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "motoboys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "motoboy_loja" (
    "motoboyId" TEXT NOT NULL,
    "lojaId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "motoboy_loja_pkey" PRIMARY KEY ("motoboyId","lojaId")
);

-- CreateTable
CREATE TABLE "registros_de_entrega" (
    "id" TEXT NOT NULL,
    "motoboyId" TEXT NOT NULL,
    "lojaId" TEXT NOT NULL,
    "localEntregaId" TEXT NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "valorUnitarioAplicado" DECIMAL(10,2) NOT NULL,
    "valorTotalAplicado" DECIMAL(10,2) NOT NULL,
    "dataReferencia" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "registros_de_entrega_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "cidades_nome_key" ON "cidades"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "lojas_cidadeId_nome_key" ON "lojas"("cidadeId", "nome");

-- AddForeignKey
ALTER TABLE "lojas" ADD CONSTRAINT "lojas_cidadeId_fkey" FOREIGN KEY ("cidadeId") REFERENCES "cidades"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "locais_de_entrega" ADD CONSTRAINT "locais_de_entrega_cidadeId_fkey" FOREIGN KEY ("cidadeId") REFERENCES "cidades"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motoboys" ADD CONSTRAINT "motoboys_cidadeId_fkey" FOREIGN KEY ("cidadeId") REFERENCES "cidades"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motoboy_loja" ADD CONSTRAINT "motoboy_loja_motoboyId_fkey" FOREIGN KEY ("motoboyId") REFERENCES "motoboys"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "motoboy_loja" ADD CONSTRAINT "motoboy_loja_lojaId_fkey" FOREIGN KEY ("lojaId") REFERENCES "lojas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_de_entrega" ADD CONSTRAINT "registros_de_entrega_motoboyId_fkey" FOREIGN KEY ("motoboyId") REFERENCES "motoboys"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_de_entrega" ADD CONSTRAINT "registros_de_entrega_lojaId_fkey" FOREIGN KEY ("lojaId") REFERENCES "lojas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_de_entrega" ADD CONSTRAINT "registros_de_entrega_localEntregaId_fkey" FOREIGN KEY ("localEntregaId") REFERENCES "locais_de_entrega"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
