---
title: "012 — Performance e escala do dashboard"
labels: [ready-for-agent, spec]
priority: later
depends_on: [001, 004]
status: published
issue: 18
---

## Problem Statement

O dashboard e a tela de Contas carregam todos os lançamentos do usuário a cada visita para calcular saldos e agregados. A lista completa é paginada em blocos de 1.000, mas o cálculo continua no servidor Node: com alguns anos de histórico, cada abertura de dashboard transfere e processa todo o extrato. O Recharts, que é o maior peso de JavaScript da aplicação, é carregado mesmo quando os gráficos estão abaixo da dobra.

Hoje o volume de teste é pequeno e o problema não aparece. Ele aparece exatamente quando o produto começa a valer a pena: quanto mais tempo a pessoa usa, mais lento fica.

## Solution

- Mover saldos e agregações para o Postgres (funções/views), mantendo o contrato do domínio.
- Adicionar índices para os recortes usados pelas telas.
- Carregar gráficos sob demanda, com skeleton, abaixo da dobra.
- Adicionar estados de carregamento por seção em vez de bloquear a página inteira.
- Medir com um dataset grande antes e depois, com meta explícita.

## User Stories

1. Como pessoa com anos de histórico, quero abrir o dashboard rápido, para não esperar o extrato inteiro carregar.
2. Como pessoa com muitas contas, quero ver os saldos sem lentidão, para consultar o app no dia a dia.
3. Como pessoa com muitos lançamentos, quero que a lista continue paginada, para não baixar tudo de uma vez.
4. Como pessoa que usa o app no celular, quero que os gráficos não bloqueiem a primeira tela, para ver os KPIs antes.
5. Como pessoa que usa o app em conexão lenta, quero um skeleton no lugar do gráfico, para saber que está carregando.
6. Como pessoa que usa o app, quero que os números continuem iguais aos de antes da otimização, para confiar na mudança.
7. Como pessoa que usa o app, quero que os filtros e o drill-down continuem funcionando, para não perder funcionalidade.
8. Como pessoa que usa o app, quero que a tela de Contas calcule o patrimônio sem varrer tudo no servidor, para abrir rápido.
9. Como pessoa que usa o app, quero que a análise por categoria responda rápido em períodos longos, para comparar meses.
10. Como pessoa que usa o app, quero que a busca continue responsiva com histórico grande, para achar um lançamento.
11. Como pessoa que usa o app, quero que a primeira visita depois de um lançamento mostre o número atualizado, para não ver dado velho.
12. Como pessoa que usa o app, quero que a otimização não introduza divergência entre dashboard e Contas, para manter a confiança.
13. Como pessoa que desenvolve, quero um teste de contrato entre o cálculo no banco e o cálculo em memória, para detectar divergência cedo.
14. Como pessoa que desenvolve, quero um dataset de benchmark reproduzível, para medir ganho real.
15. Como pessoa que desenvolve, quero índices justificados por consultas reais, para não criar custo de escrita sem motivo.
16. Como pessoa que desenvolve, quero que a migração seja reversível e aplicável sem downtime, para não arriscar produção.
17. Como pessoa que usa leitor de tela, quero que o carregamento preguiçoso não esconda conteúdo para tecnologias assistivas, para navegar normalmente.
18. Como pessoa que usa o app, quero que erros de agregação tenham mensagem clara e não derrubem a página inteira, para continuar usando o restante.

## Implementation Decisions

- **Seam principal**: a camada de repositório mantém o mesmo contrato de dados e passa a chamar funções de agregação no Postgres. As funções puras de domínio continuam sendo a implementação de referência para testes de contrato. Nenhuma tela conhece SQL.
- **Funções no banco**: começar pelas agregações que mais pesam — saldo por conta, resumo do período (receitas/despesas/resultado realizados e previstos) e despesas por categoria. Séries diária/mensal e padrões podem continuar em memória até o benchmark mostrar necessidade.
- **Contrato**: cada função de banco recebe `user_id`, intervalo e “hoje” (ou o recorte já resolvido) e devolve os mesmos tipos que o domínio. A comparação é feita por testes de contrato com um dataset fixo.
- **Índices**: revisar os índices existentes e adicionar os que cobrem `(user_id, date)`, `(user_id, account_id, date)` e `(user_id, category_id, date)` conforme as consultas reais. Criar com `CONCURRENTLY` quando aplicável. Não adicionar índice especulativo.
- **Gráficos**: importar os componentes de gráfico dinamicamente, com `ssr` conforme a necessidade, e renderizar um skeleton com dimensões reservadas para evitar layout shift. O conteúdo continua presente para leitores de tela quando carregado; o skeleton tem rótulo “Carregando gráfico”.
- **Carregamento**: usar Suspense/`loading` por seção, mantendo os KPIs visíveis enquanto as análises carregam. A página não deve esperar o gráfico para pintar o primeiro número.
- **Atualização**: após criar/editar/excluir, revalidar apenas as rotas afetadas. Evitar cache entre usuários; qualquer cache é por usuário e invalidado em escrita.
- **Benchmark**: criar um dataset reproduzível (ex.: 5–10 anos, 20–50 mil lançamentos) e medir tempo de resposta do dashboard, Contas e análise por categoria antes/depois, com meta de primeira renderização útil abaixo de 1 s no ambiente local e sem regressão de memória.
- **Rollback**: a migração de funções é aditiva; a aplicação pode voltar ao cálculo em memória por configuração interna durante a transição.
- Depende da spec 001 (semântica de datas) e da spec 004 (estrutura do dashboard). A spec 007 já prevê o carregamento preguiçoso dos gráficos; esta spec fecha a parte de dados.

## Testing Decisions

- Bons testes verificam que a resposta do banco é igual à do domínio para o mesmo dataset, incluindo bordas de data, transferências, lançamentos previstos e períodos vazios.
- Testar contrato de saldo por conta, resumo do período e despesas por categoria com dados fixos; qualquer divergência falha o teste.
- Testar que o recorte “realizado até hoje” é aplicado no banco e não depende do relógio da aplicação.
- Testar que a paginação e os filtros continuam retornando os mesmos resultados.
- Benchmark: script reproduzível que popula o banco local e mede as rotas; registrar números no PR/spec.
- Prior art: testes de `balances`, `summaries` e `analytics`. Os testes de contrato reutilizam os mesmos fixtures e expectativas.
- Verificação manual: com o dataset grande, abrir dashboard e Contas, conferir que os números batem com a versão anterior, que o gráfico não bloqueia a primeira tela e que não há layout shift.

## Out of Scope

- Cache distribuído (Redis) ou CDN de dados.
- Materialized views com refresh agendado, a menos que o benchmark exija.
- Reescrita do frontend ou troca de biblioteca de gráficos.
- Banco de dados diferente do Supabase/Postgres.
- Otimização de escrita/importação em lote além dos índices.

## Further Notes

- A otimização só é segura se o contrato for testado. Mover cálculo para SQL sem testes de paridade é a forma mais fácil de reintroduzir a divergência de saldos da spec 001.
- O ganho perceptível no celular vem tanto de não baixar dados quanto de não baixar JavaScript de gráfico. As duas frentes devem ser medidas separadamente.
- Não otimizar por intuição: o dataset de benchmark e os números antes/depois fazem parte da entrega.
