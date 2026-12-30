import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { APIError } from "better-auth/api";

import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { ac, authRoles } from "@/lib/auth-permissions";
import { cabecalhosDeIp } from "@/lib/auth-ip";

const CREDENCIAIS_INVALIDAS = "E-mail ou senha incorretos.";

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    // Sem cadastro público: contas nascem pelo admin (createUser) ou pelo seed-admin.
    disableSignUp: true,
    // Vale ao criar/trocar senha; contas com senha antiga mais curta seguem entrando.
    minPasswordLength: 6,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 dias (AC-10)
  },
  advanced: {
    ipAddress: {
      ipAddressHeaders: cabecalhosDeIp(process.env.NODE_ENV),
      // IPv6: um cliente costuma controlar o /64 inteiro; agrupa por sub-rede.
      ipv6Subnet: 64,
    },
  },
  rateLimit: {
    enabled: true,
    // Contador no Postgres (tabela `rate_limit`): compartilhado entre as
    // instâncias serverless, ao contrário da memória de cada uma.
    storage: "database",
    customRules: {
      "/sign-in/email": { window: 60, max: 5 }, // AC-9
    },
  },
  user: {
    additionalFields: {
      // Nenhum valor de input nem default: toda conta nasce sem role e o
      // script/tela que a cria (seed-admin, futura gestão de motoboys) faz a
      // escrita de aplicação (prisma.user.update) logo em seguida. Evita um
      // default arbitrário para um campo que decide o papel do usuário.
      role: {
        type: ["ADMIN", "MOTOBOY", "FUNCIONARIO"],
        required: false,
        input: false,
      },
      motoboyId: {
        type: "string",
        required: false,
        input: false,
      },
      funcionarioId: {
        type: "string",
        required: false,
        input: false,
      },
    },
  },
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { role: true, motoboyId: true, funcionarioId: true },
          });

          if (user?.role === "MOTOBOY") {
            const motoboy = user.motoboyId
              ? await prisma.motoboy.findUnique({
                  where: { id: user.motoboyId },
                  select: { status: true },
                })
              : null;

            if (!motoboy || motoboy.status === "INATIVO") {
              // AC-7: motoboy inativo nunca estabelece sessão nova, mesmo com credenciais corretas.
              throw new APIError("FORBIDDEN", { message: CREDENCIAIS_INVALIDAS });
            }
          }

          if (user?.role === "FUNCIONARIO") {
            const funcionario = user.funcionarioId
              ? await prisma.funcionario.findUnique({
                  where: { id: user.funcionarioId },
                  select: { ativo: true },
                })
              : null;

            // Mesma regra do motoboy: funcionário inativo não entra (spec 0012).
            if (!funcionario?.ativo) {
              throw new APIError("FORBIDDEN", { message: CREDENCIAIS_INVALIDAS });
            }
          }

          return { data: session };
        },
      },
    },
  },
  plugins: [
    // Gestão de motoboys (spec 0005): cria/edita a conta de login de um
    // motoboy e troca sua senha com o hasher oficial do Better Auth, sem
    // reimplementar hashing por fora. `ac`/`roles` usam os papéis "ADMIN"/
    // "MOTOBOY" do próprio projeto (ver src/lib/auth-permissions.ts) — a
    // checagem de permissão do plugin compara o `role` da sessão com as
    // chaves desse objeto, não com `adminRoles`. Sem `defaultRole`: toda
    // chamada a `auth.api.createUser` desta feature informa `role`
    // explicitamente, então o padrão do plugin (`"user"`) nunca é escrito no
    // enum `Role` (que não tem esse valor).
    admin({ ac, roles: authRoles, adminRoles: ["ADMIN"] }),
    nextCookies(),
  ],
});
