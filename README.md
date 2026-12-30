# Courier operations

A dispatcher reconciles scheduled shifts with recorded deliveries and checks amounts due. The application uses Next.js, TypeScript, Prisma and PostgreSQL. This review copy uses fictional records.

## Run locally

1. Copy .env.example to .env. Set POSTGRES_PASSWORD and use it in DATABASE_URL and DATABASE_URL_UNPOOLED for the courier database and user on 127.0.0.1:54329. Use new local values for BETTER_AUTH_SECRET and DEV_SEED_PASSWORD (12+ characters). Set BETTER_AUTH_URL to the local app origin.
2. Run pnpm install, pnpm db:up, pnpm db:migrate and pnpm db:seed-dev.
3. Run pnpm dev. Use the seeded admin account admin@courier.test and the password you configured.
4. Run pnpm test for unit tests and pnpm check for the complete project checks.

## How the dashboard works

The schedule and delivery records share a courier ID and business date. A scheduled day with no deliveries becomes a discrepancy only once the day ends. A delivery on a scheduled day off immediately needs review. The dashboard shows these exceptions separately from ordinary shifts.

Read src/features/escala/escala.ts and its tests for the classification rules. Always use a disposable database for seed data.
