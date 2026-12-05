# Backlog — MyFinance MVP

Kanban simples. Cada item deve ser implementado, testado e commitado antes de passar ao próximo.

Legenda: `[ ]` todo · `[~]` em andamento · `[x]` concluído

## Decisões tomadas

| Data       | Decisão                                                                     | Motivo                                                                                                                               |
| ---------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-11-26 | Categorias padrão criadas por trigger no banco ao inserir em `auth.users`   | Garante que todo usuário nasce com o mesmo conjunto, mesmo se o cadastro ocorrer fora do app.                                        |
| 2026-11-26 | Cartão de crédito é uma conta simples (`credit_card`)                       | Compra vira despesa na data da compra; pagamento da fatura é transferência e não entra nos totais. Fatura fica para uma fase futura. |
| 2026-11-26 | Saldo da conta é calculado, com saldo inicial opcional em centavos          | Evita divergência; `accounts.initial_balance_cents` é a única fonte persistida.                                                      |
| 2026-11-26 | Transferência é uma única linha em `transactions` com `transfer_account_id` | Mantém o histórico simples e permite excluir receita/despesa dos totais de forma inequívoca.                                         |
| 2026-11-26 | Exclusão de conta/categoria com lançamentos é bloqueada (FK `restrict`)     | Evita perda silenciosa de histórico financeiro.                                                                                      |
| 2026-11-26 | Categorias têm tipo (`income`/`expense`); transferências não têm categoria  | Impede categoria de despesa em receita e mantém agregações corretas.                                                                 |
| 2026-11-26 | Next.js 16 com `cacheComponents` desativado nesta fase                      | O app é 100% autenticado/dinâmico; evita complexidade de Suspense em todas as leituras de sessão. Reavaliar depois.                  |
| 2026-11-26 | Renovação de sessão em `src/proxy.ts`                                       | Next.js 16 renomeou Middleware para Proxy; mantém o padrão oficial do Supabase SSR.                                                  |
| 2026-11-26 | Saldo inicial pode ser negativo                                             | Cobre cartão de crédito e cheque especial sem tratar como caso especial.                                                             |
| 2026-11-26 | Datas de "hoje" e do mês atual usam o fuso `America/Sao_Paulo`              | Evita que o dashboard vire o mês algumas horas antes/depois no servidor UTC.                                                         |
| 2026-11-26 | Lista mostra os 200 lançamentos mais recentes; cálculos paginam tudo        | Mantém a tela rápida sem truncar saldos e totais do dashboard (páginas de 1.000 via PostgREST).                                      |
| 2026-11-26 | Tipo da categoria protegido por trigger quando há lançamentos               | Garante a regra também fora da aplicação e preserva a consistência das agregações.                                                   |
| 2026-11-26 | shadcn/ui no estilo `base-nova`, baseado em Base UI                         | Estilo padrão atual do gerador; componentes em `src/components/ui`.                                                                  |
| 2026-11-26 | Redefinição de senha fora do MVP                                            | O escopo pede cadastro, login e logout; pode entrar em um próximo ciclo.                                                             |
| 2026-11-26 | "Saldo" do dashboard é o resultado do mês (receitas − despesas)             | Segue o escopo do resumo mensal; o saldo acumulado por conta fica na tela de Contas.                                                 |
| 2026-11-28 | OFX como formato inicial de importação de extratos                          | Padronizado, tipado e com `FITID` para deduplicação idempotente; CSV fica como fallback futuro.                                      |
| 2026-11-28 | Deduplicação por `(user_id, account_id, external_id)`                       | Evita reimportar a mesma transação; lançamentos manuais permanecem com `external_id` nulo.                                           |
| 2026-11-28 | Importação por conta, com revisão antes de gravar                           | Na revisão o usuário preenche apenas a categoria (ou ignora linhas); data/valor/descrição vêm do extrato.                            |
| 2026-11-28 | MVP importa débitos e créditos; transferências ficam fora                   | Transferências no extrato serão tratadas em uma etapa posterior.                                                                     |
| 2026-11-29 | Dashboard em abas (`Visão geral`, `Categorias`, `Padrões`) via URL          | Mantém cada análise focada, preserva período/conta e permite link direto para uma seção.                                             |
| 2026-11-29 | Comparação com mês-calendário anterior para meses inteiros                  | Intuitivo no caso comum; intervalos personalizados usam janela de mesma duração para comparação justa.                               |
| 2026-11-29 | Insights determinísticos com limiares explícitos                            | Interpretação sem caixa-preta: mesmas regras para todos e link para conferir os lançamentos que sustentam o texto.                   |
| 2026-11-29 | Leitura enxuta `listTransactionsForAnalytics`                               | Reduz o payload das análises e mantém a listagem completa separada do dashboard.                                                     |
| 2026-12-03 | Saldo hoje exclui lançamentos futuros em todas as telas                     | Dashboard e Contas passam a concordar; previstos aparecem separados e rotulados.                                                     |
| 2026-12-03 | Dashboard, insights e padrões usam somente lançamentos realizados           | Médias, gráficos e comparações refletem o que já aconteceu; previstos ficam em bloco próprio.                                        |
| 2026-12-03 | Período inteiramente futuro mostra "Período ainda não começou"              | Evita que gráficos zerados sejam interpretados como dados reais.                                                                     |
| 2026-12-05 | Arquivar substitui excluir em contas/categorias com histórico               | Preserva saldos e relatórios; exclusão definitiva fica restrita a entidades sem lançamentos (ADR-0001).                              |
| 2026-12-05 | Mover + arquivar e mesclar + arquivar rodam em RPC atômica                  | Evita estado parcial se mover lançamentos falhar depois de arquivar, ou vice-versa.                                                  |
| 2026-12-05 | Paleta curada de categorias, sem violeta                                    | O violeta fica reservado ao saldo acumulado; cores nomeadas mantêm leitura consistente nos temas claro e escuro.                     |

## Status da sessão (2026-11-27)

MVP implementado e validado contra o projeto Supabase real `MyFinance`
(`vsqjjgusgsefereucktx`, us-east-2). Testes de domínio, lint, typecheck e build
verdes; fluxo de auth e RLS exercitados no navegador.

- [x] Migration aplicada no projeto remoto (`npx supabase db push --remote --yes`).
- [x] RLS testado com dois usuários distintos (app + PostgREST com o JWT de cada um).
- [x] Fluxo cadastro → login → logout executado (confirmação de e-mail desativada no projeto de teste).
- [x] URLs de redirect configuradas em Authentication → URL Configuration.
- [x] Tipos regenerados a partir do banco (`npx supabase gen types typescript --remote`).
- [ ] Reativar "Confirm email" em Authentication → Sign In / Providers antes de publicar.

Resultados do teste de isolamento (usuário 2 tentando acessar dados do usuário 1):

| Operação                                 | Resultado                                        |
| ---------------------------------------- | ------------------------------------------------ |
| `select` em `accounts`/`transactions`    | 200 com lista vazia (RLS filtra)                 |
| `select` por id de registro do usuário 1 | 200 com lista vazia                              |
| `update` por id de registro do usuário 1 | 200 com lista vazia; nenhuma linha alterada      |
| `insert` com `user_id` do usuário 1      | 403 `new row violates row-level security policy` |
| `/transactions/{id}/edit` do usuário 1   | 404 na aplicação                                 |

Cada usuário recebeu 13 categorias padrão; `accounts` e `transactions` contêm
apenas linhas com o `user_id` do respectivo dono.

## Status da sessão (2026-11-28)

Importação de extratos OFX implementada e validada end-to-end contra o extrato
real do Banco do Brasil (46 transações, Windows-1252, SGML 1.02). Migration
`20261128120000_transaction_external_id` aplicada no projeto remoto; tipos
regenerados. Pipeline verde: format, lint, typecheck, 67 testes e build.

- [x] Parser OFX com testes (12 casos) e fixture anonimizada.
- [x] Deduplicação idempotente validada: reimportar o mesmo arquivo mostra
      46 linhas como já importadas e não cria duplicatas.
- [x] Fluxo completo exercitado no navegador: upload → prévia → categorização →
      gravação → banner de sucesso → lista com marca "Importado".

## Status da sessão (2026-11-29)

Melhorias de UX na importação e navegação (branch `feat/import-review-bulk-select`, PR #2):

- [x] Botão de selecionar/desselecionar todas as linhas na tabela de revisão.
- [x] Seleção por arrasto (click-and-drag) com limiar de movimento.
- [x] Input de arquivo estilizado (botão "Escolher arquivo" + "Nenhum arquivo escolhido").
- [x] Remoção do aviso de "nenhuma linha selecionada".
- [x] Alinhamento do cabeçalho "Importar" com os demais.
- [x] Botão "Cancelar" da importação leva para `/transactions/new`.
- [x] Remoção do botão "Voltar" na página de importação.
- [x] Entrada de importação movida para a página "Novo lançamento".
- [x] Botões do dashboard voltam a levar para `/transactions/new`.

Pipeline verde: format, lint, typecheck, 76 testes, build.

## Status da sessão (2026-11-29) — Análises do dashboard

Dashboard reorganizado em três abas, com comparação ao período anterior,
detalhamento por categoria, padrões de gasto e insights determinísticos. Sem
migration: tudo é calculado a partir dos lançamentos existentes.

- [x] Presets de período (mês atual, 3, 6, 12 meses e ano) e filtro por conta.
- [x] Cards com total, média por mês e variação vs. período anterior.
- [x] Taxa de poupança e resultado do período.
- [x] Card "Saldo acumulado" (total das contas) com variação no período.
- [x] Evolução mensal e série diária para períodos de até 62 dias.
- [x] Análise por categoria com participação, ticket médio, nº de lançamentos e variação.
- [x] Receitas e despesas analisadas separadamente.
- [x] Padrões: gasto médio diário, dias sem gasto, maior dia e dia da semana.
- [x] Maiores despesas com link para o lançamento.
- [x] Insights de concentração, variação, poupança, maior despesa e dia da semana.
- [x] Drill-down de números para `/transactions` com filtros equivalentes.
- [x] Funções puras em `lib/domain/analytics.ts` com testes.

## Fundação

### F1. Scaffold e ferramentas

- [x] Projeto Next.js (App Router, `src/`, TypeScript strict) criado.
- [x] Tailwind CSS e shadcn/ui configurados.
- [x] ESLint + Prettier configurados e scripts `lint`, `format`, `format:check`.
- [x] Vitest configurado com script `test` e `test:watch`.
- [x] `.gitignore` ignora `.env*.local` e artefatos de build.
- **Aceite:** `npm run lint`, `npm run typecheck`, `npm run test` e `npm run build` executam sem erros (build com variáveis de ambiente de exemplo).

### F2. Estrutura, documentação e ambiente

- [x] Grupos de rota `(auth)` e `(app)` definidos.
- [x] Pastas `domain`, `repositories`, `validation`, `supabase` documentadas.
- [x] `README.md` com estrutura, setup, variáveis e comandos.
- [x] `.env.example` com nomes das variáveis, sem valores.
- **Aceite:** uma pessoa consegue configurar o projeto seguindo apenas o README.

### F3. Supabase CLI, schema e RLS

- [x] Supabase CLI configurado (`supabase/config.toml`).
- [x] Migration inicial versionada com `accounts`, `categories`, `transactions`.
- [x] Valores monetários como `bigint` em centavos; nenhum `float` para dinheiro.
- [x] `user_id` em todas as tabelas, FKs compostas garantindo dono de conta/categoria.
- [x] `created_at`/`updated_at` + trigger de `updated_at`.
- [x] Índices em `user_id` e `date`.
- [x] RLS habilitado com políticas de select/insert/update/delete por `auth.uid()`.
- [x] Trigger de categorias padrão no cadastro de usuário.
- [x] Tipos TypeScript do banco gerados com `supabase gen types` em `src/lib/supabase/database.types.ts`.
- **Aceite:** migrations aplicam em projeto Supabase limpo e RLS impede leitura/escrita de dados de outro usuário.

### F4. Clientes Supabase e sessão

- [x] Cliente browser (anon key) e cliente server (cookies).
- [x] Renovação de sessão em `src/proxy.ts` (Next 16 substitui middleware).
- [x] Rotas públicas e privadas separadas; `/auth/callback` troca código por sessão.
- **Aceite:** sessão persiste entre requisições; logout limpa cookies; rota privada sem sessão redireciona para `/login`.

## Autenticação

### A1. Cadastro

- [x] Formulário `/register` com e-mail, senha e confirmação.
- [x] Validação Zod no cliente (feedback) e na Server Action.
- [x] Mensagem de erro amigável em pt-BR; sucesso com confirmação de e-mail orienta login.
- **Aceite:** cadastro válido cria usuário e categorias padrão; senhas divergentes/curtas e e-mail inválido são rejeitados.

### A2. Login e logout

- [x] Formulário `/login` com e-mail e senha + erros amigáveis.
- [x] Logout por Server Action no cabeçalho do app.
- **Aceite:** credenciais válidas entram no dashboard; inválidas exibem erro; logout retorna ao login.

### A3. Proteção de rotas

- [x] Layout privado verifica usuário no servidor e redireciona para `/login`.
- [x] Proxy faz verificação otimista sem ser a única barreira.
- **Aceite:** acesso direto a `/dashboard` sem sessão redireciona; Server Actions revalidam a sessão.

## Domínio e dados

### D1. Dinheiro e datas

- [x] Utilitários puros para converter entrada BRL em centavos e formatar centavos em BRL (`Intl`, pt-BR).
- [x] Utilitários puros de data (ISO ↔ pt-BR, intervalo do mês) com date-fns.
- [x] Testes cobrindo formatos `1.234,56`, `1234,56`, `0,01`, inválidos e valores negativos.
- **Aceite:** nenhuma conversão usa float para armazenar; testes passam.

### D2. Regras de transferência e saldo

- [x] Função pura de saldo por conta (saldo inicial + receitas − despesas ± transferências).
- [x] Regra: transferência exige contas distintas, não tem categoria e não conta como receita/despesa.
- [x] Testes com receita, despesa, transferência de entrada/saída e conta sem lançamentos.
- **Aceite:** transferências não alteram totais de receita/despesa e movimentam as duas contas corretamente.

### D3. Agregações do dashboard

- [x] Função pura de resumo do período (receitas, despesas, saldo, despesas por categoria).
- [x] Testes com períodos vazios, transferências e múltiplas categorias.
- **Aceite:** totais batem com os lançamentos e transferências são ignoradas.

### D4. Schemas e repositórios

- [x] Schemas Zod para conta, categoria, lançamento e filtros.
- [x] Repositórios server-only para as três entidades, sempre filtrados por `user_id`.
- **Aceite:** nenhum componente acessa o Supabase diretamente; entradas inválidas falham com mensagens claras.

## Contas

### C1. Listagem de contas

- [x] Lista com nome, tipo, saldo inicial e saldo calculado.
- [x] Ícone por tipo de conta e link para o detalhe da conta.
- [x] Patrimônio líquido realizado no topo, separado do previsto.
- [x] Seção separada de contas arquivadas, com reativação.
- [x] Estado vazio orienta criar a primeira conta.
- **Aceite:** saldo exibido respeita lançamentos e transferências; usuário só vê suas contas; arquivadas ficam fora do patrimônio e dos seletores.

### C2. Criar/editar conta

- [x] Formulário de criação e edição com nome, tipo e saldo inicial.
- [x] Validação Zod em ambos os lados; mensagens em pt-BR.
- **Aceite:** cria e edita; valores inválidos não persistem; saldo inicial em centavos.

### C3. Excluir conta

- [x] Arquivar preserva lançamentos e remove a conta das listas e seletores.
- [x] Exclusão definitiva permitida apenas sem lançamentos; erro explicativo caso contrário.
- [x] Mover lançamentos para outra conta antes de arquivar, com validação de destino e transferências.
- **Aceite:** conta vazia pode ser removida; conta com histórico é arquivada, nunca apagada.

### C3b. Detalhe da conta

- [x] Saldo hoje, previsto, evolução mensal e participação no patrimônio.
- [x] Lançamentos da conta com link para a lista filtrada.
- [x] Fatura atual do cartão (despesas realizadas no mês) separada do saldo.
- **Aceite:** números do detalhe conferem com Contas e com a lista filtrada.

## Categorias

### C4. Listagem e criação

- [x] Categorias agrupadas por tipo, com cor.
- [x] Formulário de criação com nome, tipo e paleta curada de cores.
- [x] Lista mostra uso, total realizado e participação por categoria.
- [x] Selo “Padrão” aparece apenas no formulário de edição.
- **Aceite:** categorias padrão aparecem no primeiro acesso; não permite nome duplicado do mesmo tipo; nenhuma cor da paleta usa violeta.

### C5. Edição, mesclagem e arquivamento

- [x] Edição de nome/cor; tipo imutável se houver lançamentos.
- [x] Arquivar preserva lançamentos e remove a categoria das listas e seletores.
- [x] Mesclar move os lançamentos para outra categoria do mesmo tipo e arquiva a origem.
- [x] Exclusão definitiva bloqueada quando houver lançamentos.
- **Aceite:** alterações refletem na lista e nos lançamentos; exclusão insegura é bloqueada; seção de arquivadas permite reativar.

## Lançamentos

### T1. Cadastro de lançamento

- [x] Formulário com data, valor, descrição, tipo, conta, categoria e (se transferência) conta de destino.
- [x] Regras de transferência aplicadas na UI e no servidor.
- **Aceite:** receita/despesa aceitam categoria compatível; transferência exige destino diferente e ignora categoria.

### T2. Lista e filtros

- [x] Lista com data, descrição, tipo, conta, categoria e valor.
- [x] Filtros por período, conta e categoria via query string.
- [x] Paginação simples ou limite documentado.
- **Aceite:** filtros combinam corretamente; transferências aparecem com sinal neutro.

### T3. Edição e exclusão

- [x] Edição de todos os campos com validação.
- [x] Exclusão com confirmação e retorno à lista.
- **Aceite:** edição/exclusão afetam saldos e dashboard; dados de outro usuário são inacessíveis.

## Importação

### I1. Importação de extrato OFX

- [x] Migration com `external_id`, índice único `(user_id, account_id, external_id)` e check de tamanho.
- [x] Parser OFX server-side tolerante a SGML 1.x e XML 2.x, Windows-1252/UTF-8, conversão para centavos e datas em `America/Sao_Paulo`.
- [x] Tela de upload + prévia com seleção de categoria por linha e opção de ignorar.
- [x] Gravação em lote com deduplicação idempotente (upsert com `ignoreDuplicates`).
- [x] Testes com fixture anonimizada (parser e validação do payload).
- [x] Aviso de transferências deixadas de fora e linhas ignoradas por dados inválidos.
- [x] Botão de selecionar/desselecionar todas as linhas na tabela de revisão.
- [x] Seleção por arrasto (click-and-drag) na tabela de revisão.
- [x] Input de arquivo estilizado (botão "Escolher arquivo" + texto de status).
- [x] Botão "Cancelar" da importação retorna para a página de novo lançamento.
- [x] Entrada de importação movida para a página "Novo lançamento" (botões do dashboard levam ao novo lançamento).
- **Aceite:** importar o mesmo extrato duas vezes não duplica lançamentos; reimportação mostra as linhas como já importadas.
- **Pendente:** CSV como formato alternativo; transferências no extrato; classificação automática por descrição.

## Dashboard

### H1. Resumo do mês atual

- [x] Cards de receitas, despesas e saldo do mês.
- [x] Gráfico de despesas por categoria (Recharts), com estado vazio.
- [x] Dados calculados por funções puras testadas.
- **Aceite:** valores do mês atual conferem; transferências não entram; gráfico lista categorias com despesa.

### H2. Análises comparativas do período

- [x] Presets de período (mês atual, 3, 6, 12 meses e ano) e filtro por conta.
- [x] Cards com total, média por mês e variação vs. período anterior.
- [x] Taxa de poupança e resultado do período.
- [x] Card "Saldo acumulado" (total das contas) com variação no período.
- [x] Evolução mensal (receitas, despesas e resultado) e série diária em períodos curtos.
- [x] Análise por categoria com participação, ticket médio, nº de lançamentos e variação.
- [x] Receitas e despesas analisadas separadamente.
- [x] Padrões: gasto médio diário, dias sem gasto, maior dia e dia da semana.
- [x] Maiores despesas com link para o lançamento.
- [x] Insights automáticos de concentração, variação, poupança, maior despesa e dia da semana.
- [x] Drill-down de números para `/transactions` com filtros equivalentes.
- [x] Funções puras em `lib/domain/analytics.ts` com testes.
- **Aceite:** números conferem com a lista filtrada; transferências ficam fora; pipeline verde.
- **Pendente:** detecção de recorrências/assinaturas (saldo acumulado implementado).

## Qualidade e entrega

### Q1. Fechamento

- [x] `README.md` final com estrutura e decisões.
- [x] `BACKLOG.md` atualizado.
- [x] `npm run lint`, `typecheck`, `test`, `build` verdes.
- [x] Commits Conventional Commits por item.
- [x] Importação de extratos OFX implementada (receitas e despesas); transferências no extrato e classificação automática ficam para uma próxima versão.
- **Aceite:** pipeline local verde e repositório limpo.
