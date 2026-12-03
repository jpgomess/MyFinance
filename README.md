# MyFinance

Aplicativo web de finanças pessoais para o Brasil. Registra receitas, despesas e
transferências, organiza lançamentos por categoria e conta, e oferece um dashboard
com análises comparativas do período: evolução mensal, variação por categoria,
padrões de gasto e insights automáticos.

> **Escopo atual:** autenticação por e-mail/senha, CRUD de contas, categorias e
> lançamentos, filtros, dashboard do mês e importação de extratos OFX (receitas
> e despesas). Transferências no extrato, classificação automática, notas
> fiscais, assinatura e compartilhamento estão fora desta fase.

## Stack

- Next.js 16 (App Router, TypeScript strict) + React 19
- Supabase (PostgreSQL, Auth e Row Level Security)
- Tailwind CSS 4 + shadcn/ui (Base UI)
- Recharts
- Zod
- date-fns e `Intl` (pt-BR)
- Vitest
- ESLint + Prettier

Dependências auxiliares: as exigidas pelo shadcn/ui (Base UI, `cn`,
`class-variance-authority`, `lucide-react`, `tw-animate-css`), `server-only`
(guarda para impedir importação de módulos de servidor no cliente) e ferramentas
de desenvolvimento (Prettier, Vitest e CLI do Supabase).

## Requisitos

- Node.js 22+ (recomendado o LTS atual)
- Conta no Supabase (ou Docker para rodar o Supabase local)
- Supabase CLI (instalado como dependência de desenvolvimento)

## Configuração

### 1. Dependências

```bash
npm install
```

### 2. Variáveis de ambiente

Copie `.env.example` para `.env.local` e preencha:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=SUA_CHAVE_ANON_OU_PUBLISHABLE
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

`NEXT_PUBLIC_SITE_URL` é opcional em desenvolvimento; se vazio, o app usa o host
da requisição no link de confirmação de e-mail. Use somente a chave **anon /
publishable**. A **service role key** nunca é usada neste projeto e não deve ser
colocada em variáveis `NEXT_PUBLIC_*`.

Arquivos `.env*.local` são ignorados pelo Git. O `.env.example` contém apenas os
nomes das variáveis.

### 3. Banco de dados

As migrations ficam em `supabase/migrations/` e são versionadas pelo Supabase CLI.

**Projeto remoto:**

```bash
npx supabase login
npx supabase link --project-ref SEU_PROJECT_REF
npx supabase db push --remote
```

No CLI v3, `db push` sem `--remote` aponta para a stack local (`127.0.0.1:54322`).
Em execução não interativa (CI/agente), acrescente `--yes` para confirmar a
aplicação no projeto remoto.

**Supabase local (requer Docker):**

```bash
npx supabase start
npx supabase db reset
```

O `supabase start` imprime a URL local e a anon key; use esses valores no
`.env.local`. A configuração do CLI está em `supabase/config.jsonc`.

Os tipos em `src/lib/supabase/database.types.ts` são gerados a partir do projeto
vinculado. Depois de aplicar uma migration, regenere-os:

```bash
npx supabase gen types typescript --remote > src/lib/supabase/database.types.ts
```

### 4. Auth no painel do Supabase

Em **Authentication → Providers**, mantenha o provedor **Email** habilitado.
Em **Authentication → URL Configuration**:

- **Site URL:** `http://localhost:3000`
- **Redirect URLs:** `http://localhost:3000/auth/callback` (e a URL de produção)

Se a confirmação de e-mail estiver habilitada (padrão), o usuário recebe um link
que passa por `/auth/callback` e cria a sessão. Para testar sem e-mail, é possível
desabilitar a confirmação no painel — nesse caso o cadastro já entra no dashboard.
Neste projeto de teste, **Confirm email** está desativado em
**Authentication → Sign In / Providers**; reative antes de publicar.

### 5. Rodar

```bash
npm run dev
```

Abra `http://localhost:3000`. O primeiro cadastro ganha automaticamente as
categorias padrão (via trigger no banco).

## Scripts

| Script                 | O que faz                    |
| ---------------------- | ---------------------------- |
| `npm run dev`          | Servidor de desenvolvimento  |
| `npm run build`        | Build de produção            |
| `npm run start`        | Servidor de produção         |
| `npm run lint`         | ESLint                       |
| `npm run typecheck`    | TypeScript sem emitir        |
| `npm run test`         | Vitest (execução única)      |
| `npm run test:watch`   | Vitest em modo watch         |
| `npm run format`       | Prettier com escrita         |
| `npm run format:check` | Prettier somente verificação |

## Documentação

- `PRODUCT.md` — usuário, propósito, princípios e restrições do produto.
- `DESIGN.md` — tema visual, tokens, tipografia e regras de layout.
- `BACKLOG.md` — decisões e status das sessões de implementação.
- `docs/audits/` — auditorias de produto e interface, com evidências e medições.
- `docs/specs/` — specs derivadas das auditorias, com prioridade, dependências e critérios de teste.
- `docs/adr/` — decisões arquiteturais (quando existirem).
- `docs/agents/` — convenções de issue tracker e domínio para agentes.

## Estrutura

```text
.
├── BACKLOG.md                  # Kanban do MVP, critérios e decisões
├── README.md
├── components.json             # Configuração do shadcn/ui
├── supabase/
│   ├── config.jsonc            # Configuração do Supabase CLI
│   └── migrations/
│       └── *_initial_schema.sql
└── src/
    ├── proxy.ts                # Renovação de sessão (Next 16 substitui middleware)
    ├── app/
    │   ├── (auth)/             # Área pública: login e cadastro
    │   │   ├── actions.ts      # Server Actions de auth
    │   │   ├── layout.tsx
    │   │   ├── login/
    │   │   └── register/
    │   ├── (app)/              # Área privada
    │   │   ├── layout.tsx      # Exige sessão, shell e logout
    │   │   ├── dashboard/      # Análises do período, por abas
    │   │   ├── accounts/
    │   │   ├── categories/
    │   │   └── transactions/
    │   ├── auth/callback/      # Troca código de confirmação por sessão
    │   ├── layout.tsx
    │   └── page.tsx
    ├── components/
    │   ├── ui/                 # Componentes shadcn/ui
    │   ├── app-nav.tsx
    │   ├── cash-flow-chart.tsx # Evolução mensal (Recharts)
    │   ├── category-breakdown-table.tsx
    │   ├── daily-expense-chart.tsx
    │   ├── dashboard-tabs.tsx
    │   ├── expense-chart.tsx   # Pizza de despesas (Recharts)
    │   ├── insight-list.tsx
    │   ├── weekday-chart.tsx
    │   └── ...
    └── lib/
        ├── domain/             # Regras puras + testes (sem React/Supabase)
        │   ├── money.ts
        │   ├── dates.ts
        │   ├── balances.ts
        │   ├── summaries.ts
        │   ├── analytics.ts    # Séries, categorias, comparações e insights
        │   ├── transaction-rules.ts
        │   └── *.test.ts
        ├── repositories/       # Acesso ao banco (server-only)
        ├── validation/         # Schemas Zod de entrada
        ├── supabase/           # Clientes, tipos do banco e sessão
        ├── links.ts            # URLs de drill-down para /transactions
        ├── format.ts           # Percentuais em pt-BR
        ├── auth.ts             # getCurrentUser / requireUser
        ├── action-state.ts     # Estado padrão de Server Actions
        └── utils.ts
```

### Camadas

- **`lib/domain`**: funções puras e testáveis. Não importam React nem Supabase.
  Concentram conversão de dinheiro, datas, saldo, agregações e regras de
  transferência.
- **`lib/repositories`**: única camada que fala com o Supabase. Todas as funções
  recebem `userId` e reforçam o filtro, além do RLS.
- **`lib/validation`**: schemas Zod usados nas Server Actions (e nos formulários,
  pela importação dos mesmos tipos).
- **`app/.../actions.ts`**: Server Actions validam entrada, revalidam a sessão,
  chamam repositórios e tratam erros de banco.
- **Páginas**: Server Components por padrão. Client Components apenas para
  formulários, navegação ativa e gráfico.

## Modelo de dados

Valores monetários são **inteiros em centavos** (`bigint`), nunca `float`.

| Tabela         | Campos principais                                                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `accounts`     | `user_id`, `name`, `type`, `initial_balance_cents`                                                                                    |
| `categories`   | `user_id`, `name`, `type` (`income`/`expense`), `color`, `is_default`                                                                 |
| `transactions` | `user_id`, `account_id`, `transfer_account_id`, `category_id`, `type`, `amount_cents`, `description`, `date`, `source`, `external_id` |

Regras relevantes:

- Receita/despesa exige categoria compatível com o tipo e não tem conta de
  destino.
- Transferência é **uma linha** com `account_id` (origem) e
  `transfer_account_id` (destino), sem categoria e com contas diferentes.
- Transferências não entram em receitas, despesas nem no gráfico.
- Saldo da conta é calculado: saldo inicial + receitas − despesas + transferências
  recebidas − transferências enviadas.
- Excluir conta ou categoria com lançamentos é bloqueado por FK (`restrict`).
- O campo `source` (`manual`/`import`) distingue lançamentos digitados de
  lançamentos importados.
- O campo `external_id` (FITID do OFX) garante idempotência na importação:
  a mesma transação não é cadastrada duas vezes para a mesma conta.

Categorias padrão criadas no primeiro acesso: Salário, Freelance, Investimentos,
Outras receitas, Alimentação, Moradia, Transporte, Saúde, Educação, Lazer,
Compras, Contas e serviços e Outras despesas.

## Segurança

- RLS habilitado em `accounts`, `categories` e `transactions`.
- Políticas de `select`, `insert`, `update` e `delete` restringem a
  `auth.uid() = user_id`.
- FKs compostas `(id, user_id)` impedem vincular lançamento a conta/categoria de
  outro usuário, mesmo em caso de erro na aplicação.
- O layout privado e cada Server Action revalidam a sessão no servidor; o proxy
  faz apenas verificação otimista.
- Somente a chave anon/publishable é exposta ao navegador.
- `.env*.local` está no `.gitignore`; não há segredo versionado.

## Testes e qualidade

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

Os testes cobrem conversão de moeda, datas, saldo com transferências, agregações
do dashboard, séries mensais/diárias, comparação entre períodos, análise por
categoria e dia da semana, insights, regras de transferência, parser OFX
(SGML 1.x e XML 2.x, Windows-1252/UTF-8) e validação do payload de importação.
A lista de lançamentos mostra os 200 mais recentes; saldos e dashboard paginam
todas as linhas do período em blocos de 1.000, com uma projeção enxuta para as
análises.

O dashboard tem três abas (`Visão geral`, `Categorias` e `Padrões`) controladas
pela URL. Presets de período e filtro de conta preservam a aba; todo número
relevante leva à lista de lançamentos já filtrada. As comparações usam o
mês-calendário anterior para intervalos de meses inteiros e uma janela de mesma
duração nos demais casos. O card de saldo acumulado mostra o total das contas
hoje e a variação no período.

## Preparado para a próxima fase

- Importação de extratos OFX disponível em `/transactions/import` (receitas e
  despesas; transferências do extrato ficam para uma próxima versão).
- CSV como formato alternativo e classificação automática por descrição são
  próximos passos naturais.
- `transactions.source` e `transactions.external_id` sustentam deduplicação
  idempotente.
- Detecção heurística de gastos recorrentes/assinaturas é extensão natural
  das análises atuais.
- Se o volume de lançamentos crescer, as agregações podem migrar para uma RPC
  no Postgres sem mudar as funções puras de `lib/domain`.

## Decisões

As decisões de produto e modelagem estão registradas em [`BACKLOG.md`](./BACKLOG.md),
incluindo categorias padrão por trigger, cartão como conta simples, saldo
calculado com saldo inicial e transferência em linha única.
