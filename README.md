<h1 align="center">Courier Operations</h1>

<p align="center">
  O painel cruza a escala dos motoboys com as entregas e calcula o faturamento por período.
</p>

<p align="center">
  <a href="#demo">Ver a demonstração</a> ·
  <a href="#local">Rodar localmente</a> ·
  <a href="#testes">Testar as regras</a>
</p>

![Painel com 52 entregas, R$ 403,00 no mês e três divergências na escala de Pedro](docs/readme/painel.png)

**Pedro fez duas entregas no dia de folga.** O painel mostra os R$ 14,00 no ranking e sinaliza a divergência em **Escala × Entregas**. Ao clicar no nome de Pedro, a equipe abre o histórico do período para conferir o que aconteceu. Todas as capturas usam dados fictícios.

<a id="demo"></a>

## Da escala ao fechamento

### 1. A equipe marca a folga

Em 30 de dezembro, a equipe escala João para o Mercado Bom Preço e marca a folga de Pedro. Neste exemplo, Pedro troca a folga e sai para entregar antes que a equipe atualize a escala.

![Escala de quarta-feira, dia 30, com João trabalhando e Pedro de folga](docs/readme/escala.png)

### 2. Pedro registra duas entregas pelo celular

Pedro escolhe a loja **Courier Centro** e o destino **Bairro Jardim**. O aplicativo avisa que a escala ainda indica folga e permite registrar o trabalho.

<p align="center">
  <img src="docs/readme/registro.png" width="40%" alt="Pedro seleciona Bairro Jardim a R$ 7,00 e aumenta a quantidade para duas entregas">
  <img src="docs/readme/resumo.png" width="40%" alt="Resumo do dia com duas entregas, R$ 14,00 e o aviso de folga">
</p>

<p align="center"><em>O botão mostra o total antes da confirmação. Depois, o registro aparece em Entregas de hoje.</em></p>

### 3. A administração confere o valor

Em **Entregas**, o filtro por Pedro mostra como o sistema chegou ao total. O registro guarda a tarifa vigente no lançamento. Se alguém corrigir a quantidade, o sistema recalcula o total com essa mesma tarifa.

| Motoboy     | Loja           | Destino       | Quantidade |  Tarifa |        Total |
| ----------- | -------------- | ------------- | ---------: | ------: | -----------: |
| Pedro Teste | Courier Centro | Bairro Jardim |          2 | R$ 7,00 | **R$ 14,00** |

## O que cada perfil faz

| Perfil        | Ações                                                                                               |
| ------------- | --------------------------------------------------------------------------------------------------- |
| Motoboy       | Registra entregas, consulta o histórico e acompanha solicitações de alteração.                      |
| Funcionário   | Consulta a escala da equipe e pode editá-la quando tem permissão.                                   |
| Administrador | Gerencia cidades, lojas e equipe, revisa solicitações e confere entregas e faturamento por período. |

## Por que o painel mostra dois tipos de divergência?

Uma entrega durante a folga gera um alerta **na hora**. Já a ausência de entregas em um dia de trabalho só vira divergência **depois que o dia termina**. O sistema cruza os registros pelo identificador do motoboy e pela data de referência no [fuso de São Paulo](src/lib/data-referencia.ts).

```mermaid
flowchart TD
    A[Escala e entregas do mesmo motoboy no dia] --> B{Houve entrega?}
    B -->|Sim| C{Estava de folga?}
    C -->|Sim| D[Trabalhou na folga]
    C -->|Não| E[Trabalhou]
    B -->|Não| F{Estava escalado?}
    F -->|Sim| G{O dia terminou?}
    G -->|Sim| H[Escalado sem entrega]
    G -->|Não| I[Escalado]
    F -->|Não| J[Folga ou sem escala]
    style D fill:#fff3df,stroke:#b45309,color:#78350f
    style H fill:#fff3df,stroke:#b45309,color:#78350f
```

Os dois estados em destaque aparecem no painel. A equipe pode conferir a [regra de classificação](src/features/escala/escala.ts) e os [casos de teste](src/features/escala/escala.test.ts).

## Arquitetura

O **Next.js** renderiza o painel administrativo e a interface móvel em **React e TypeScript**. O **Better Auth** identifica o usuário. Ao [registrar uma entrega](src/features/entregas/actions.ts), o servidor verifica o vínculo com a loja, busca a tarifa do destino e grava os valores no **PostgreSQL** via **Prisma**.

<a id="local"></a>

## Rodar localmente

Use Node.js 24, pnpm e Docker com Compose. Reserve um banco local descartável para os dados de demonstração. Execute os comandos na raiz do projeto.

### 1. Configure o ambiente

Copie [`.env.example`](.env.example) para `.env` e preencha os campos abaixo. Substitua os valores entre sinais de menor e maior por valores locais. Use uma senha alfanumérica para o PostgreSQL e gere o segredo do Better Auth com `openssl rand -hex 32`.

```dotenv
POSTGRES_PASSWORD=<senha_do_banco>
DATABASE_URL=postgresql://courier:<senha_do_banco>@127.0.0.1:54329/courier
DATABASE_URL_UNPOOLED=postgresql://courier:<senha_do_banco>@127.0.0.1:54329/courier
BETTER_AUTH_SECRET=<segredo_gerado>
BETTER_AUTH_URL=http://localhost:3000
DEV_SEED_PASSWORD=<senha_local_de_pelo_menos_12_caracteres>
```

Defina `LOG_LEVEL=info` ou remova a linha vazia de `LOG_LEVEL` para usar o padrão.

### 2. Prepare os dados e inicie o aplicativo

```bash
pnpm install
pnpm db:up
pnpm db:migrate
pnpm db:seed-dev
pnpm dev
```

O [script de demonstração](scripts/seed-dev.ts) prepara a escala da semana e os registros fictícios. Ele aceita apenas bancos em `localhost` ou `127.0.0.1`.

### 3. Reproduza a divergência

1. Abra [o login local](http://localhost:3000/login) em duas sessões de navegador. Use a senha definida em `DEV_SEED_PASSWORD` para as duas contas.
2. Entre com `admin@courier.test` e confira a folga de Pedro em **Escala** na data de hoje.
3. Na outra sessão, entre com `pedro@courier.test`. Toque em **Courier Centro**, selecione **Bairro Jardim**, ajuste a quantidade para **2** e toque em **Registrar**.
4. Atualize o **Painel** da administração e selecione **Hoje**. Procure **trabalhou na folga** ao lado do nome de Pedro. Em **Entregas**, filtre pelo motoboy para conferir os R$ 14,00.

As capturas mostram o filtro mensal. O total do mês depende da data em que você carregou os dados de exemplo.

<a id="testes"></a>

## Verificações

- `pnpm test` executa os testes unitários, incluindo a classificação de folgas, dias em andamento e dias encerrados.
- `pnpm check` executa lint, verificação de tipos, testes, regras do projeto e build.
