-- AlterEnum
ALTER TYPE "Role" ADD VALUE 'FUNCIONARIO';

-- AlterTable
ALTER TABLE "user" ADD COLUMN     "funcionarioId" TEXT;

-- CreateTable
CREATE TABLE "funcionarios" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "lojaId" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "funcionarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "escala_funcionario_dias" (
    "id" TEXT NOT NULL,
    "funcionarioId" TEXT NOT NULL,
    "dataReferencia" DATE NOT NULL,
    "situacao" "SituacaoEscala" NOT NULL,
    "lojaId" TEXT,
    "definidoPorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "escala_funcionario_dias_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "funcionarios_lojaId_idx" ON "funcionarios"("lojaId");

-- CreateIndex
CREATE INDEX "escala_funcionario_dias_dataReferencia_idx" ON "escala_funcionario_dias"("dataReferencia");

-- CreateIndex
CREATE UNIQUE INDEX "escala_funcionario_dias_funcionarioId_dataReferencia_key" ON "escala_funcionario_dias"("funcionarioId", "dataReferencia");

-- CreateIndex
CREATE UNIQUE INDEX "user_funcionarioId_key" ON "user"("funcionarioId");

-- AddForeignKey
ALTER TABLE "funcionarios" ADD CONSTRAINT "funcionarios_lojaId_fkey" FOREIGN KEY ("lojaId") REFERENCES "lojas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "escala_funcionario_dias" ADD CONSTRAINT "escala_funcionario_dias_funcionarioId_fkey" FOREIGN KEY ("funcionarioId") REFERENCES "funcionarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "escala_funcionario_dias" ADD CONSTRAINT "escala_funcionario_dias_lojaId_fkey" FOREIGN KEY ("lojaId") REFERENCES "lojas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "escala_funcionario_dias" ADD CONSTRAINT "escala_funcionario_dias_definidoPorId_fkey" FOREIGN KEY ("definidoPorId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user" ADD CONSTRAINT "user_funcionarioId_fkey" FOREIGN KEY ("funcionarioId") REFERENCES "funcionarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- FOLGA nunca tem loja; TRABALHO tem loja só em outra unidade (spec 0012).
ALTER TABLE "escala_funcionario_dias" ADD CONSTRAINT "escala_funcionario_dias_loja_por_situacao_check"
  CHECK ("situacao" = 'TRABALHO' OR "lojaId" IS NULL);
