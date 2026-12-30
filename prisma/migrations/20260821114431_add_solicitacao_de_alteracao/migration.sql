-- CreateEnum
CREATE TYPE "TipoSolicitacao" AS ENUM ('CORRECAO_QUANTIDADE', 'CORRECAO_LOJA_LOCAL', 'EXCLUSAO', 'REGISTRO_ESQUECIDO');

-- CreateEnum
CREATE TYPE "StatusSolicitacao" AS ENUM ('PENDENTE', 'APROVADA', 'REJEITADA', 'CANCELADA');

-- CreateTable
CREATE TABLE "solicitacoes_de_alteracao" (
    "id" TEXT NOT NULL,
    "motoboyId" TEXT NOT NULL,
    "tipo" "TipoSolicitacao" NOT NULL,
    "registroId" TEXT,
    "quantidadeNova" INTEGER,
    "lojaNovaId" TEXT,
    "localEntregaNovoId" TEXT,
    "valorUnitarioProposto" DECIMAL(10,2),
    "dataReferenciaAlvo" DATE NOT NULL,
    "motivo" TEXT NOT NULL,
    "status" "StatusSolicitacao" NOT NULL DEFAULT 'PENDENTE',
    "respostaAdmin" TEXT,
    "decididoPorId" TEXT,
    "decididoEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "solicitacoes_de_alteracao_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "solicitacoes_de_alteracao" ADD CONSTRAINT "solicitacoes_de_alteracao_motoboyId_fkey" FOREIGN KEY ("motoboyId") REFERENCES "motoboys"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solicitacoes_de_alteracao" ADD CONSTRAINT "solicitacoes_de_alteracao_registroId_fkey" FOREIGN KEY ("registroId") REFERENCES "registros_de_entrega"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solicitacoes_de_alteracao" ADD CONSTRAINT "solicitacoes_de_alteracao_lojaNovaId_fkey" FOREIGN KEY ("lojaNovaId") REFERENCES "lojas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solicitacoes_de_alteracao" ADD CONSTRAINT "solicitacoes_de_alteracao_localEntregaNovoId_fkey" FOREIGN KEY ("localEntregaNovoId") REFERENCES "locais_de_entrega"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solicitacoes_de_alteracao" ADD CONSTRAINT "solicitacoes_de_alteracao_decididoPorId_fkey" FOREIGN KEY ("decididoPorId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
