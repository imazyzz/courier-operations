-- CreateEnum
CREATE TYPE "SituacaoEscala" AS ENUM ('TRABALHO', 'FOLGA');

-- CreateTable
CREATE TABLE "escala_dias" (
    "id" TEXT NOT NULL,
    "motoboyId" TEXT NOT NULL,
    "dataReferencia" DATE NOT NULL,
    "situacao" "SituacaoEscala" NOT NULL,
    "lojaId" TEXT,
    "definidoPorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "escala_dias_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "escala_dias_dataReferencia_idx" ON "escala_dias"("dataReferencia");

-- CreateIndex
CREATE UNIQUE INDEX "escala_dias_motoboyId_dataReferencia_key" ON "escala_dias"("motoboyId", "dataReferencia");

-- CreateIndex
CREATE INDEX "registros_de_entrega_motoboyId_dataReferencia_idx" ON "registros_de_entrega"("motoboyId", "dataReferencia");

-- AddForeignKey
ALTER TABLE "escala_dias" ADD CONSTRAINT "escala_dias_motoboyId_fkey" FOREIGN KEY ("motoboyId") REFERENCES "motoboys"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "escala_dias" ADD CONSTRAINT "escala_dias_lojaId_fkey" FOREIGN KEY ("lojaId") REFERENCES "lojas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "escala_dias" ADD CONSTRAINT "escala_dias_definidoPorId_fkey" FOREIGN KEY ("definidoPorId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- TRABALHO exige loja; FOLGA nunca tem loja (spec 0010).
ALTER TABLE "escala_dias" ADD CONSTRAINT "escala_dias_loja_por_situacao_check"
  CHECK (("situacao" = 'TRABALHO' AND "lojaId" IS NOT NULL) OR ("situacao" = 'FOLGA' AND "lojaId" IS NULL));
