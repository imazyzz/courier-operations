import "dotenv/config";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function main() {
  const email = process.env.ADMIN_SEED_EMAIL;
  const password = process.env.ADMIN_SEED_PASSWORD;
  const name = process.env.ADMIN_SEED_NAME;

  if (!email || !password || !name) {
    console.error(
      "Defina ADMIN_SEED_EMAIL, ADMIN_SEED_PASSWORD e ADMIN_SEED_NAME no .env antes de rodar este script.",
    );
    process.exitCode = 1;
    return;
  }

  const existingAdmin = await prisma.user.findFirst({
    where: { role: "ADMIN", email },
  });

  if (existingAdmin) {
    console.error(`Já existe um admin com o e-mail ${email}.`);
    process.exitCode = 1;
    return;
  }

  // `createUser` (plugin admin) grava o role certo; o cadastro público
  // (`signUpEmail`) está desligado e gravaria o role padrão "user".
  await auth.api.createUser({
    body: { email, password, name, role: "ADMIN", data: { emailVerified: true } },
  });

  console.log(`Admin ${email} criado com sucesso.`);
}

main()
  .catch((error) => {
    console.error("Falha ao criar o admin inicial:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
