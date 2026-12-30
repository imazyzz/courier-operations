import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    // Não usa `env()`: ele falha no `postinstall` (`prisma generate`) sem banco,
    // e `generate` não conecta. Comandos `prisma db`/`migrate` ainda exigem a URL.
    url: process.env.DATABASE_URL,
  },
});
