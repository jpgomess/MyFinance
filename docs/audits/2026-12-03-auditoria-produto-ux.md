# Auditoria de produto e interface — MyFinance

**Data:** 2026-12-03
**Branch da análise:** `docs/auditoria-ux-2026-12`
**Escopo:** dashboard (3 abas), lançamentos, contas, categorias, novo lançamento, importação OFX, login e cadastro.
**Viewports:** 1440×900 (desktop) e 390×844 (mobile).
**Natureza:** auditoria somente leitura. Nenhum arquivo de produto foi alterado durante a análise.

## Como a análise foi feita

1. O app foi executado localmente com `npm run dev` (`http://localhost:3000`) contra o projeto Supabase de teste.
2. Uma conta de demonstração foi criada para sair dos estados vazios: 3 contas (Conta corrente, Cartão Nubank, Poupança) e 96 lançamentos entre setembro e dezembro de 2026. Dezembro tem 24 lançamentos, todos com data posterior a 03/12/2026.
3. Uma segunda conta, vazia, foi usada para revisar o primeiro acesso.
4. Telas foram inspecionadas visualmente e medidas via Chrome DevTools Protocol (alturas, larguras, scroll, alvos de toque).
5. O código das telas e do domínio foi lido para confirmar a causa dos problemas.
6. Lighthouse foi executado no dashboard (acessibilidade 100, boas práticas 100, SEO 80 por `robots.txt` inválido).

### Conta de demonstração

| Item   | Valor                                                                                                                             |
| ------ | --------------------------------------------------------------------------------------------------------------------------------- |
| E-mail | `auditoria.1796310825005@example.com`                                                                                             |
| Senha  | disponível apenas no arquivo local `C:\Users\JPG\AppData\Local\Temp\opencode\audit-user.json` (fora do repositório, de propósito) |
| userId | `4a5c2a77-cedb-43a1-920e-b8bd20cd8bae`                                                                                            |
| Dados  | 3 contas, 96 lançamentos, set/2026 a dez/2026                                                                                     |

A senha não é versionada por ser uma credencial, ainda que descartável. A conta é fictícia e pode ser removida do projeto Supabase de teste a qualquer momento.

A segunda conta (`novo.1796311241443@example.com`) tinha senha aleatória não salva e não é reutilizável; o estado de primeiro acesso pode ser reproduzido criando uma conta nova.

## 1. Para quem o produto precisa funcionar

O `PRODUCT.md` define bem o usuário, mas a interface ainda não organiza as telas em torno dos trabalhos reais dele:

| Trabalho do usuário                      | Onde acontece              | O que a tela precisa entregar                                         |
| ---------------------------------------- | -------------------------- | --------------------------------------------------------------------- |
| Registrar um gasto em segundos           | Celular, na hora da compra | Valor primeiro, poucos campos, teclado numérico, categoria em 1 toque |
| Saber quanto tenho e quanto posso gastar | Celular, consulta rápida   | Saldo e resultado visíveis sem rolar                                  |
| Fechar o mês e entender para onde foi    | Desktop, revisão mensal    | Comparação clara com o mês anterior, categorias, importação           |
| Conferir a fatura/importar o extrato     | Desktop ou celular         | Revisão assistida, sem categorizar 40 linhas uma a uma                |

Hoje o app atende bem o terceiro trabalho e ainda atrapalha o primeiro e o segundo.

## 2. O que já está bom

- Paleta calma e confiável (teal + slate), tipografia Geist e números tabulares; a leitura de valores é boa.
- Formatação pt-BR correta, datas e moeda consistentes, “transferências não entram nos totais” explícito.
- Componentes shadcn consistentes, estados vazios cuidados, erros de formulário com `aria-invalid` e `role="alert"`.
- Abas e filtros do dashboard controlados pela URL, com drill-down de todo número para a lista filtrada. Boa decisão de arquitetura.
- Lighthouse de acessibilidade 100 no dashboard; contraste e nomes acessíveis corretos no básico.
- Insights automáticos objetivos e curtos, sem inventar dados.

## 3. Problemas que mais custam hoje

### P0 — Confiança nos números

**1. O mesmo saldo aparece com dois valores diferentes.**

No dashboard, “Saldo acumulado” mostrava **R$ 19.920,37**. Em Contas, a soma dos saldos dava **R$ 23.661,13**. A diferença (R$ 3.740,76) é exatamente o resultado de dezembro, porque Contas soma lançamentos futuros e o dashboard corta em “hoje”. Para um app de finanças, isso destrói confiança. Defina uma regra única: “saldo hoje” exclui lançamentos futuros em todas as telas; se houver previsão, mostre “saldo projetado” separado e rotulado.

Evidência no código:

- `src/app/(app)/dashboard/page.tsx` filtra `allTransactions` por `transaction.date <= today` antes de `calculateAccountBalances`.
- `src/app/(app)/accounts/page.tsx` chama `listAllTransactions(user.id)` sem corte e soma tudo.

**2. O gráfico “Gasto por dia da semana” usa lançamentos fora do período.**

`buildWeekdayBreakdown` em `src/lib/domain/analytics.ts` conta as ocorrências de cada dia no intervalo `statsRange` (cortado em hoje), mas soma as transações de `periodTransactions` (o período inteiro, incluindo datas futuras). Com 0 despesas até 03/12, o gráfico mostrava barras em terça, quarta e quinta. Além disso, “Gasto médio por dia” divide o total do mês inteiro pelos 3 dias decorridos (R$ 1.989,47), enquanto “Maior dia de gasto” mostra R$ 0,00. Três números contraditórios na mesma aba.

**3. O gráfico diário vazio não tem estado vazio.**

Quando não há despesa no recorte realizado, aparece um eixo inteiro em “R$ 0” em vez de “Sem despesas até hoje”. O empty state é decidido por `summary.expenseCents` (mês inteiro, com futuros) enquanto a série é construída só até hoje. É o mesmo padrão de empty state que já existe nos outros cards; falta aplicar aqui.

**4. Excluir uma conta apaga todos os lançamentos dela.**

`deleteAccountAction` em `src/app/(app)/accounts/actions.ts` chama `deleteTransactionsByAccount` antes de excluir a conta. Isso contradiz o `PRODUCT.md` (“contas com lançamentos não podem ser excluídas”) e o `BACKLOG.md` (“protege contra perda silenciosa de histórico financeiro”). A confirmação até avisa, mas o caminho seguro é arquivar/desativar a conta, ou oferecer “mover lançamentos para outra conta” e exportar antes.

### P1 — Hierarquia e mobile

**5. No celular, o dinheiro fica fora da primeira tela.**

Medições em 390×844: header de 109 px, primeiro card de KPI começa em **819 px**. A pessoa abre o app e vê título, botão e o bloco de período; os valores só aparecem depois de rolar. O bloco “Período” ocupa 281 px e, em Lançamentos, o primeiro lançamento começa em **1.045 px**.

**6. A tabela de lançamentos tem 936 px de largura em uma tela de 326 px.**

O valor e as ações ficam a três rolagens horizontais de distância. Em mobile, a informação mais importante (valor) não pode depender de scroll lateral. Troque a tabela por linhas/cartões agrupados por dia.

**7. Alvos de toque abaixo do mínimo.**

Todos os botões medidos têm **28 ou 32 px** de altura; links da nav têm 36 px. Em um app mobile-first, o mínimo confortável é 44 px. Isso afeta “Novo lançamento”, filtros, editar, excluir e a navegação.

**8. A navegação mobile é uma faixa cortada.**

O header empilha marca + sair e uma segunda linha com a nav rolável; “Categorias” aparece cortada e não há indicação de que dá para arrastar. Para um app com 4 áreas fixas, a solução natural é uma barra inferior com ação central “+”.

### P2 — Consistência, acessibilidade e identidade

**9. Diálogos de edição não são diálogos de verdade.**

Os modais de conta, categoria e lançamento são `div role="dialog"` sem focus trap, sem fechar com Esc, sem retorno de foco e sem scroll lock.

**10. Falta navegação acessível.**

Não há skip link para o conteúdo; a nav tem 4 links antes do `main` em todas as telas. O estado ativo da navegação e dos presets de período é só visual, sem `aria-current`.

**11. O tema escuro é promessa, não produto.**

Os tokens existem e o `DESIGN.md` diz “Light and dark both supported”, mas não há alternância nem `prefers-color-scheme`. É código morto e uma inconsistência de produto.

**12. A paleta dos gráficos foge do sistema visual.**

`cash-flow-chart` usa `#6366f1` (indigo), `#f97316` (laranja), `#0f766e` e `#64748b`; `weekday-chart` usa `#2563eb` (azul). Violeta aparece nas categorias padrão (“Moradia” nasce `#8b5cf6`), enquanto o `DESIGN.md` reserva violeta para saldo acumulado. Há dois sistemas de cor concorrendo.

**13. Gráficos não têm leitura textual.**

Recharts renderiza SVG sem resumo acessível. Tooltip só no hover também não serve para teclado. Falta um `aria-label` com a leitura (“Despesas de dezembro: R$ 5.968,40; maior categoria: Moradia, 35,2%”) e uma tabela visualmente oculta com os mesmos dados.

**14. Comparações com base pequena viram ruído.**

“Saúde ↓ 13,4%” com um único lançamento não informa nada. Mostre o delta absoluto e só o percentual quando a base for relevante; troque “vs. anterior” por “vs. novembro”.

**15. O login não fecha o ciclo de confiança.**

Faltam “Esqueci minha senha”, visibilidade da senha, confirmação de e-mail e links de termos/privacidade/LGPD. O painel esquerdo usa fatos de engenharia (“valores em centavos”, “dados isolados por usuário”) em vez de mostrar o produto e um benefício por linha.

**16. O primeiro acesso é um beco sem saída.**

A pessoa cai em um dashboard com cinco zeros, filtros e gráficos vazios; o CTA leva a “Crie uma conta primeiro”. Falta um onboarding de 3 passos (criar conta → primeiro lançamento ou importar OFX → ver o painel).

**17. A identidade ainda é de template.**

Carteira Lucide em quadrado arredondado, teal padrão, cards iguais. Falta marca própria, um elemento assinatura e uma escala tipográfica que destaque os números.

**18. Detalhes de consistência.**

“Dashboard” é a única palavra em inglês na interface. A lista mostra `- R$ 201,68` com espaço; o padrão é `-R$ 201,68`. Não há toasts/`aria-live` para “lançamento salvo”. O `robots.txt` cai no login e o Lighthouse acusa SEO 0,8.

## 4. Recomendações por área

### 4.1 Primeira tela e hierarquia

Reorganize o dashboard em torno da pergunta “como estou?”:

- **Topo:** saldo hoje em destaque (com olho para ocultar), resultado do mês e receitas/despesas em cards menores.
- **Período:** vire uma barra compacta — “Mês atual · 3m · 6m · 12m” + conta em um seletor. Datas personalizadas ficam em um popover “Personalizado”. Hoje o card de período tem 194 px no desktop e 281 px no celular para uma ação usada uma vez por mês.
- **Abaixo:** evolução, categorias e insights. No desktop, um layout de 2 colunas (conteúdo + trilha lateral com insights e últimos lançamentos) aproveita melhor os 1152 px e reduz a rolagem.
- **Ordem dos KPIs:** “Saldo acumulado” é o número mais importante e está em último. Suba-o; “Taxa de poupança” pode ser secundário e explicado em linguagem simples (“de cada R$ 100 que entraram, sobraram R$ 38,50”).

### 4.2 Mobile

- Barra inferior fixa: Início, Lançamentos, botão “+” central, Contas, Mais.
- KPIs em grade de 2 colunas já na primeira tela; o período vira chips horizontais compactos.
- Lançamentos em cartões: descrição + categoria à esquerda, valor à direita; data como cabeçalho de grupo com total do dia.
- Filtros em um botão “Filtros” que abre uma folha; mostrar chips dos filtros ativos e “Limpar tudo”.
- Resumo fixo acima da lista: entradas, saídas e saldo do recorte filtrado. Hoje só existe “96 lançamentos no total”, sem soma.
- Aumentar botões, inputs e links de navegação para 44 px no mobile, mantendo 32 px no desktop.

### 4.3 Lançamento rápido

O formulário atual está correto, mas é lento para o uso diário:

- **Valor primeiro**, com foco automático, teclado numérico e máscara que aceita `12,50`, `12.50` e `1250`.
- Tipo como segmento Despesa/Receita/Transferência (despesa já selecionada), não como primeiro select.
- Categoria como chips das 6 mais usadas + “Todas”; conta com o último valor usado como padrão.
- Descrição opcional com sugestões do histórico (“Mercado”, “Uber”, “Aluguel”) em vez de campo obrigatório vazio.
- “Salvar” e “Salvar e adicionar outro”; depois de salvar, voltar para a tela de origem (dashboard ou lista) com confirmação, em vez de sempre redirecionar para `/transactions`.
- Um atalho global “N” no desktop e um “+” fixo no mobile abrem o mesmo formulário em modal/folha.

### 4.4 Lançamentos e importação

- Padronizar o sinal: hoje a lista mostra `- R$ 201,68` com espaço; o padrão é `-R$ 201,68`.
- Linha inteira clicável para editar; editar/excluir em menu de contexto, não dois ícones minúsculos.
- Cabeçalho de tabela sticky e paginação com “Carregar mais” no mobile.
- No OFX: sugerir categoria por palavra-chave (“UBER” → Transporte), “aplicar a todos com a mesma descrição” e um resumo antes de confirmar. A revisão linha a linha é o maior atrito do fluxo mais valioso do produto.
- Link “Importar extrato” também na tela de Lançamentos; hoje ele só aparece dentro de “Novo lançamento”.

### 4.5 Contas e categorias

- **Contas:** mostrar o total (patrimônio líquido) no topo; ícone por tipo; clique na conta abre os lançamentos filtrados e a evolução do saldo. Hoje só existem editar/excluir, sem detalhe.
- **Cartão:** separar “fatura atual” de “saldo”, com data de fechamento/vencimento; o cartão é a conta mais consultada no dia a dia.
- **Categorias:** mostrar uso e total por categoria, permitir mesclar categorias e trocar a paleta padrão. “Moradia” nasce violeta (`#8b5cf6`), o que coloca violeta em todos os gráficos e foge do sistema teal/slate do `DESIGN.md`.
- Evitar o selo “Padrão” em toda linha; ele é ruído. Use-o só na edição.

### 4.6 Gráficos e leitura dos números

- **Donut + lista de barras é redundante e espalhado.** No desktop o donut fica pequeno no meio de um card de 560 px com muito vazio. Prefira uma lista ranqueada (categoria, valor, %, variação) ou um donut menor com legenda compacta e “Top 5 + Outros”.
- **Para “Mês atual”, “Evolução do período” com uma única barra não é evolução.** Mostre o acumulado do mês (linha diária) ou a comparação deste mês com o anterior.
- **Eixo secundário sem rótulo:** o “Saldo acumulado” usa o eixo da direita, que não tem título nem unidade. Rotule-o ou separe em outro gráfico.
- **Cores hardcoded:** `cash-flow-chart` usa `#6366f1`, `#f97316`, `#0f766e` e `#64748b`; `weekday-chart` usa `#2563eb`. Crie tokens de dados (`--money-in`, `--money-out`, `--money-neutral`) e uma paleta qualitativa única; reserve vermelho/verde para semântica e teal para a série principal.
- **Acessibilidade dos gráficos:** adicione um `aria-label` com a leitura e uma tabela visualmente oculta com os mesmos dados. Tooltip só no hover não serve para teclado.
- **Comparações com base pequena:** mostre o delta absoluto e só o percentual quando a base for relevante; troque “vs. anterior” por “vs. novembro”.
- **Taxa de poupança** é jargão. Use “Quanto sobrou” / “Sobrou do que entrou”, com explicação em uma linha.

### 4.7 Login, primeira experiência e confiança

- **Falta “Esqueci minha senha”**, visibilidade da senha e confirmação de e-mail. Para um app de finanças, recuperação de conta é obrigatória.
- **LGPD e privacidade:** não há links de termos, privacidade ou explicação sobre onde os dados ficam. Inclua no login/rodapé e uma página de privacidade; é parte da proposta “trust through transparency”.
- **Primeiro acesso:** crie um onboarding de 3 passos (criar conta → primeiro lançamento ou importar OFX → ver o painel), com checklist no dashboard vazio e criação de uma “Conta corrente” sugerida. Após o cadastro, autentique direto (a confirmação de e-mail está desativada neste projeto) em vez de mandar para o login.
- **Painel esquerdo do login:** mostre um recorte do dashboard com números de exemplo e um benefício por linha. “Seus dados ficam isolados por usuário” pode virar “Só você vê seus lançamentos”.

### 4.8 Sistema visual e marca

O app está bem executado, mas ainda lê como um template shadcn: carteira Lucide em quadrado arredondado, teal padrão, cards iguais. Para ganhar identidade sem exagero:

- Marca própria (wordmark + símbolo), não um ícone de biblioteca.
- Um elemento assinatura: o fluxo do dinheiro (contas → entradas/saídas) pode aparecer no login, no vazio e no cabeçalho do dashboard.
- Tipografia de números mais forte: KPIs em 30–32 px com Geist Sans tabular; valores secundários menores.
- Fundo levemente mais quente (papel) pode diferenciar do cinza-azulado genérico, mantendo o teal. Teste com cuidado para não perder a sobriedade.
- Escolha uma paleta de categorias segura para daltonismo e sem violeta; use cor + rótulo.
- **Dark mode:** ou entregue o tema (com botão em Configurações), ou remova a promessa do `DESIGN.md`.

### 4.9 Acessibilidade e consistência

- Skip link para o conteúdo.
- `aria-current="page"` na navegação e nos presets de período.
- Modais com Base UI/shadcn Dialog: focus trap, Esc, retorno de foco e scroll lock.
- Alvos de 44 px no mobile.
- `robots noindex` nas áreas privadas e auth.
- “Dashboard” → “Visão geral” ou “Painel” para manter o pt-BR.
- Toasts/`aria-live` para “lançamento salvo”, “conta atualizada”.

### 4.10 Evolução de produto (depois do redesenho)

- **Orçamento por categoria**: transforma o dashboard de retrospectivo em acionável (“posso gastar?”).
- **Detecção de recorrências/assinaturas** (já prevista no README) com próxima cobrança e alerta.
- **Exportação CSV/OFX e exclusão de conta** em Configurações, por portabilidade e LGPD.
- **Configurações**: perfil, tema, dados, privacidade, sessões.
- **Filtros salvos** (“meus gastos de alimentação”) e busca global.
- **Performance**: o dashboard e Contas carregam `listAllTransactions` a cada visita. Para anos de histórico, migre saldos e agregações para uma RPC/view no Postgres (o README já prevê isso) e carregue os gráficos com `dynamic import` — Recharts é o maior peso de JS e está abaixo da dobra.

## 5. Roadmap sugerido

| Prioridade | Entrega                                                                               | Impacto   | Esforço     |
| ---------- | ------------------------------------------------------------------------------------- | --------- | ----------- |
| Agora      | Corrigir semântica de datas futuras + bug do dia da semana + empty state do gráfico   | Confiança | Baixo       |
| Agora      | Saldo seguro em Contas (arquivar em vez de apagar histórico)                          | Confiança | Médio       |
| Agora      | Dashboard: período compacto e KPIs na primeira tela (mobile e desktop)                | Alto      | Médio       |
| Agora      | Barra inferior mobile + 44 px + tabela de lançamentos em cartões                      | Alto      | Médio       |
| Próximo    | Lançamento rápido (valor primeiro, chips, salvar e adicionar outro) + totais na lista | Alto      | Médio       |
| Próximo    | Recuperação de senha, privacidade/LGPD, onboarding de 3 passos                        | Alto      | Baixo/Médio |
| Próximo    | Gráficos: paleta única, lista ranqueada, eixo rotulado, resumo acessível              | Médio     | Médio       |
| Depois     | Conta detalhada, importação assistida, mesclar categorias                             | Médio     | Médio       |
| Depois     | Orçamento por categoria, recorrências, exportação, Configurações                      | Alto      | Alto        |

## 6. Quick wins para esta semana

1. Mover o bloco “Período” para uma barra compacta e subir os KPIs; no mobile, chips de período e saldo no topo.
2. Corrigir o filtro de datas do `buildWeekdayBreakdown` e adicionar empty state ao gráfico diário.
3. Padronizar “saldo hoje” nas duas telas e marcar lançamentos futuros com um selo “previsto”.
4. Trocar “Excluir conta” por “Arquivar conta” (ou exigir mover lançamentos) — nunca apagar histórico silenciosamente.
5. Adicionar “Esqueci minha senha”, “mostrar senha” e links de Privacidade/Termos no login.
6. Aumentar os alvos de toque para 44 px no mobile e colocar a nav em barra inferior.
7. Substituir o donut + lista por uma lista ranqueada e remover indigo/violeta dos gráficos.

## 7. Evidências e medições

| Medição                                   | Valor                                      |
| ----------------------------------------- | ------------------------------------------ |
| Largura da página em Lançamentos (390 px) | 390 px, sem overflow horizontal de página  |
| Tabela de lançamentos (390 px)            | `clientWidth` 326 px, `scrollWidth` 936 px |
| Altura dos botões no desktop              | 28 px e 32 px                              |
| Altura dos links da nav no mobile         | 36 px                                      |
| Topo do primeiro KPI no mobile            | 819 px (viewport 844 px)                   |
| Topo do primeiro lançamento no mobile     | 1.045 px                                   |
| Altura do card “Período” no desktop       | 194 px                                     |
| Topo do primeiro KPI no desktop           | 463 px                                     |
| Header no mobile                          | 109 px                                     |
| Lighthouse acessibilidade (dashboard)     | 100                                        |
| Lighthouse SEO (dashboard)                | 80 (`robots.txt` inválido)                 |

### Reprodução

```powershell
npm run dev
# abrir http://localhost:3000/login
# entrar com a conta de demonstração acima
```

Para reproduzir a divergência de saldo, basta criar qualquer lançamento com data futura e comparar “Saldo acumulado” no dashboard com a soma de “Saldo atual” em Contas.

## 8. Arquivos e código citados

| Arquivo                                             | Papel na auditoria                                                                   |
| --------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `src/app/(app)/dashboard/page.tsx`                  | KPIs, período, corte em “hoje”, séries e empty states                                |
| `src/lib/domain/analytics.ts`                       | `buildDailySeries`, `buildWeekdayBreakdown`, comparações e insights                  |
| `src/lib/domain/balances.ts`                        | Cálculo de saldo por conta                                                           |
| `src/app/(app)/accounts/page.tsx`                   | Saldo somando todos os lançamentos, sem corte em hoje                                |
| `src/app/(app)/accounts/actions.ts`                 | Exclusão de conta apaga lançamentos antes                                            |
| `src/lib/repositories/transactions.ts`              | `listAllTransactions`, `listTransactionsForAnalytics`, `deleteTransactionsByAccount` |
| `src/app/(app)/transactions/page.tsx`               | Tabela, filtros e ausência de totais                                                 |
| `src/app/(app)/transactions/transaction-form.tsx`   | Ordem dos campos e fluxo de entrada                                                  |
| `src/app/(app)/transactions/import/import-form.tsx` | Revisão linha a linha do OFX                                                         |
| `src/components/cash-flow-chart.tsx`                | Cores hardcoded e eixo secundário                                                    |
| `src/components/weekday-chart.tsx`                  | Cor hardcoded                                                                        |
| `src/components/daily-expense-chart.tsx`            | Gráfico diário sem estado vazio próprio                                              |
| `src/lib/domain/dates.ts`                           | `todayInBrazil`, presets e intervalos                                                |
| `PRODUCT.md`                                        | Usuário, princípios e restrição de exclusão                                          |
| `DESIGN.md`                                         | Tokens, tema claro/escuro e papéis de cor                                            |
| `BACKLOG.md`                                        | Decisões de produto que a implementação contraria                                    |

## 9. Specs derivadas

As recomendações foram convertidas em specs em [`docs/specs/`](../specs/README.md). Cada spec segue o template de problema → solução → histórias de usuário → decisões de implementação → decisões de teste → fora de escopo, e traz prioridade, dependências e status de publicação.

> Observação: o `gh` CLI não está instalado nesta máquina e não há `GH_TOKEN`, então as specs ficaram como arquivos versionados em vez de GitHub Issues. Quando o `gh` estiver disponível, cada arquivo de `docs/specs/` deve ser publicado como issue com o label `ready-for-agent`, conforme `docs/agents/issue-tracker.md`.
