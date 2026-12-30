<h1 align="center">Courier Operations</h1>

<p align="center">
  Compare scheduled shifts with recorded deliveries, spot discrepancies, and check how much each courier earned.
</p>

<p align="center">
  <a href="#demo">Walk through a delivery</a> ·
  <a href="#local">Run locally</a> ·
  <a href="#tests">Run the tests</a>
</p>

![Monthly dashboard showing 52 deliveries, R$403.00 in total charges, and three schedule discrepancies for Pedro](docs/readme/painel.png)

**Pedro made two deliveries on his scheduled day off.** The dashboard includes the R$14.00 in Pedro’s total and flags the shift under **Escala × Entregas** (schedule vs. deliveries). A dispatcher can select Pedro’s name to review his records for the period.

The screenshots show the app in Brazilian Portuguese with fictional data. The walkthrough keeps the labels you’ll see on screen.

<a id="demo"></a>

## From the shift schedule to the delivery total

### 1. Check the schedule

On December 30, João is assigned to Mercado Bom Preço and Pedro has the day off. In this example, Pedro swaps his day off and starts making deliveries before the dispatcher updates the schedule.

![December 30 schedule showing João assigned to a store and Pedro marked Folga, meaning day off](docs/readme/escala.png)

### 2. Record two deliveries on a phone

Pedro chooses **Courier Centro** as the store and **Bairro Jardim** as the destination. The app reminds him that he’s scheduled off. He can still record the deliveries after a shift swap.

<p align="center">
  <img src="docs/readme/registro.png" width="40%" alt="Pedro selects Bairro Jardim at R$7.00 per delivery and sets the quantity to two">
  <img src="docs/readme/resumo.png" width="40%" alt="Pedro’s daily summary shows two deliveries worth R$14.00 and a day-off reminder">
</p>

<p align="center"><em>The button shows the total before Pedro confirms. The entry then appears in his daily summary.</em></p>

### 3. Verify the amount

In **Entregas** (deliveries), the dispatcher filters by Pedro to see the calculation. Each entry stores the rate in effect when the courier recorded it. A quantity correction uses that original rate even if the destination’s price has since changed.

| Courier     | Store          | Destination   | Deliveries |   Rate |       Total |
| ----------- | -------------- | ------------- | ---------: | -----: | ----------: |
| Pedro Teste | Courier Centro | Bairro Jardim |          2 | R$7.00 | **R$14.00** |

## Roles and permissions

| Role          | What they can do                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------------- |
| Courier       | Record deliveries, review past entries, and track change requests.                                      |
| Staff member  | View the team schedule and edit it with permission.                                                     |
| Administrator | Manage cities, stores, and staff, review requests, and check delivery counts and amounts by date range. |

## When does the dashboard flag a shift?

A delivery on a day off triggers a flag **immediately**. A scheduled shift with no recorded deliveries triggers a flag **only after the day ends**. The app matches shifts and deliveries by courier ID and business date in the [São Paulo time zone](src/lib/data-referencia.ts).

```mermaid
flowchart TD
    A[One courier on one business date] --> B{Any deliveries?}
    B -->|Yes| C{Scheduled day off?}
    C -->|Yes| D[Worked on a day off]
    C -->|No| E[Worked]
    B -->|No| F{Scheduled to work?}
    F -->|Yes| G{Has the day ended?}
    G -->|Yes| H[Scheduled with no deliveries]
    G -->|No| I[Shift still open]
    F -->|No| J[Day off or no schedule]
    style D fill:#fff3df,stroke:#b45309,color:#78350f
    style H fill:#fff3df,stroke:#b45309,color:#78350f
```

The dashboard lists the two highlighted cases for review. See the [classification rules](src/features/escala/escala.ts) and their [unit tests](src/features/escala/escala.test.ts).

## Architecture

**Next.js** renders the admin dashboard and mobile interface using **React** and **TypeScript**. **Better Auth** manages sign-in and sessions. When a courier [records a delivery](src/features/entregas/actions.ts), the server checks whether they can deliver for the store, retrieves the destination rate, and saves the quantity, rate, and total in **PostgreSQL** through **Prisma**.

<a id="local"></a>

## Run locally

Use Node.js 24, pnpm, and Docker with Compose. Run the commands from the project root and use a disposable local database for the demo.

### 1. Configure the environment

Copy [`.env.example`](.env.example) to `.env`. Replace each placeholder below with a fresh local value. Use the same alphanumeric database password in all three places. Generate a Better Auth secret with `openssl rand -hex 32`.

```dotenv
POSTGRES_PASSWORD=<database_password>
DATABASE_URL=postgresql://courier:<database_password>@127.0.0.1:54329/courier
DATABASE_URL_UNPOOLED=postgresql://courier:<database_password>@127.0.0.1:54329/courier
BETTER_AUTH_SECRET=<generated_secret>
BETTER_AUTH_URL=http://localhost:3000
DEV_SEED_PASSWORD=<local_password_at_least_12_characters>
LOG_LEVEL=info
```

You can also remove the empty `LOG_LEVEL` line from the template to use the default.

### 2. Start the database, load demo data, and run the app

```bash
pnpm install
pnpm db:up
pnpm db:migrate
pnpm db:seed-dev
pnpm dev
```

The [development seed script](scripts/seed-dev.ts) creates fictional accounts, the current week’s schedule, and sample deliveries. It accepts only database connections to `localhost` or `127.0.0.1`.

### 3. Reproduce the day-off alert

1. Open the [local sign-in page](http://localhost:3000/login) in two separate browser sessions. Both demo accounts use the password you set in `DEV_SEED_PASSWORD`.
2. Sign in as `admin@courier.test`. Open **Escala** (schedule) and check that Pedro is marked **Folga** today.
3. In the other session, sign in as `pedro@courier.test`. Tap **Courier Centro**, select **Bairro Jardim**, set the quantity to **2**, and tap **Registrar** (record).
4. Refresh **Painel** (dashboard) in the admin session and select **Hoje** (today). Look for **trabalhou na folga** (worked on a day off) next to Pedro’s name. In **Entregas**, filter by Pedro to verify the R$14.00 total.

The screenshots use the monthly filter. Monthly totals depend on the date you loaded the sample data.

<a id="tests"></a>

## Checks

- `pnpm test` runs the unit tests, including the rules for days off, shifts in progress, and completed days.
- `pnpm check` runs linting, type checking, tests, project rules, and a production build.
