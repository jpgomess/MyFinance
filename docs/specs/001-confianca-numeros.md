---
title: "001 — Confiança nos números: datas realizadas vs. previstas"
labels: [ready-for-agent, spec]
priority: now
depends_on: []
status: concluída
issue: 7
---

## Problem Statement

A pessoa vê o mesmo saldo com dois valores diferentes: o dashboard mostra R$ 19.920,37 em “Saldo acumulado” e a tela de Contas soma R$ 23.661,13. A diferença é exatamente o resultado de dezembro, porque uma tela corta os lançamentos em “hoje” e a outra soma lançamentos futuros.

O mesmo problema contamina as análises: com 24 lançamentos futuros em dezembro e nenhum realizado até 03/12, o gráfico “Gasto por dia da semana” mostra gastos que ainda não aconteceram, “Gasto médio por dia” divide o mês inteiro por 3 dias e “Maior dia de gasto” mostra R$ 0,00. O gráfico diário fica vazio sem dizer que está vazio, exibindo um eixo inteiro em R$ 0.

Para um app de finanças, essa contradição destrói a confiança. A pessoa não sabe qual número acreditar e passa a conferir tudo manualmente.

## Solution

Uma única regra de data, aplicada em todas as telas:

- **Realizado**: lançamentos com data menor ou igual a hoje (fuso `America/Sao_Paulo`).
- **Previsto**: lançamentos com data posterior a hoje.

Todo saldo, total, gráfico e insight diz explicitamente se é realizado ou previsto. A tela de Contas mostra “Saldo hoje” e, quando existirem lançamentos futuros, uma linha separada de “Previsto”. O dashboard usa dados realizados para o resumo do período e mostra os previstos à parte, com selo “Previsto” na lista. Os gráficos de padrões usam o mesmo corte. O gráfico diário ganha estado vazio próprio.

O resultado esperado: qualquer número exibido em duas telas concorda, e a pessoa entende em uma linha o que é dinheiro que já aconteceu e o que é dinheiro esperado.

## User Stories

1. Como pessoa que gerencia finanças, quero ver o mesmo saldo no dashboard e em Contas, para confiar nos números sem conferir manualmente.
2. Como pessoa que gerencia finanças, quero que “Saldo hoje” exclua lançamentos futuros em todas as telas, para saber quanto realmente tenho agora.
3. Como pessoa que gerencia finanças, quero ver “Previsto” separado de “Saldo hoje”, para planejar sem confundir previsão com realidade.
4. Como pessoa que gerencia finanças, quero um selo “Previsto” nos lançamentos futuros, para reconhecê-los na lista.
5. Como pessoa que gerencia finanças, quero que o dashboard avise quando o período inclui lançamentos previstos, para entender por que o total do mês difere do saldo de hoje.
6. Como pessoa que gerencia finanças, quero que “Gasto por dia da semana” considere apenas o intervalo e apenas lançamentos realizados, para não ver barras de dias que ainda não aconteceram.
7. Como pessoa que gerencia finanças, quero que “Gasto médio por dia” divida apenas despesas realizadas pelos dias já decorridos, para ter uma média honesta.
8. Como pessoa que gerencia finanças, quero que “Maior dia de gasto” use o mesmo conjunto de dados dos outros cards, para não ver R$ 0,00 ao lado de uma média positiva.
9. Como pessoa que gerencia finanças, quero que o gráfico diário mostre “Sem despesas até hoje” quando não houver despesa realizada, para não interpretar um eixo zerado como dado real.
10. Como pessoa que gerencia finanças, quero que “Dias sem gasto” conte apenas dias já decorridos, para não penalizar dias futuros.
11. Como pessoa que gerencia finanças, quero que os insights usem a mesma base dos cards, para não receber uma leitura que contradiz o número ao lado.
12. Como pessoa que gerencia finanças, quero que o resumo de um período passado não mencione previsão, para não criar ruído onde não existe.
13. Como pessoa que gerencia finanças, quero que um período inteiramente futuro mostre “Período ainda não começou” em vez de gráficos vazios, para entender o que está vendo.
14. Como pessoa que gerencia finanças, quero que a tela de Contas informe quantos lançamentos previstos existem, para saber por que o saldo projetado difere do saldo hoje.
15. Como pessoa que gerencia finanças, quero que a comparação com o período anterior use a mesma regra de realizado/previsto, para comparar maçãs com maçãs.
16. Como pessoa que gerencia finanças, quero que a documentação do produto defina “saldo hoje” e “previsto”, para que futuras telas não repitam a divergência.
17. Como pessoa que gerencia finanças, quero que a lista de lançamentos deixe claro o que é futuro, para não editar um lançamento previsto pensando que já aconteceu.
18. Como pessoa que gerencia finanças, quero que o drill-down de um número leve à lista com o mesmo recorte de datas, para conferir exatamente o que compõe o valor.

## Implementation Decisions

- **Semântica única**: `realizado` é `date <= hoje`; `previsto` é `date > hoje`. A comparação é por data civil (sem hora), no fuso `America/Sao_Paulo`, reutilizando o helper de “hoje” já existente. Hoje é injetado como parâmetro nas funções puras para permitir teste.
- **Seam principal**: um módulo de domínio de período que recebe lançamentos, intervalo e “hoje” e devolve um resumo único com totais realizados, totais previstos, série diária, série mensal e indicadores de padrões. Dashboard, Contas e insights consomem esse mesmo resumo em vez de recalcularem cada um com um recorte próprio. É a menor superfície que garante paridade entre telas.
- O resumo expõe, no mínimo: receitas/despesas/resultado realizados, receitas/despesas/resultado previstos, contagem de lançamentos realizados e previstos, e um indicador `hasProjected`.
- O card “Saldo acumulado” passa a se chamar “Saldo hoje” e usa todos os lançamentos realizados, não apenas os do período. Quando houver previstos, um segundo valor rotulado “Previsto para <data>” aparece no mesmo card ou em card vizinho, nunca somado ao saldo hoje.
- A tela de Contas passa a usar o mesmo recorte realizado. A coluna “Saldo atual” vira “Saldo hoje”; uma coluna “Previsto” só aparece quando houver lançamentos futuros, e o rodapé da tabela mostra o patrimônio líquido realizado.
- O resumo do período no dashboard é calculado sobre o recorte realizado quando o intervalo termina depois de hoje. Os previstos ficam em um bloco separado, com rótulo e link para a lista filtrada.
- `buildWeekdayBreakdown` filtra internamente os lançamentos pelo intervalo recebido, além de receber apenas o conjunto realizado. A correção é defensiva: nenhum chamador consegue reintroduzir datas fora do intervalo.
- “Gasto médio por dia”, “Dias sem gasto” e “Maior dia de gasto” usam a série diária realizada. A média divide despesas realizadas pelo número de dias decorridos, nunca pelo mês inteiro.
- O estado vazio do gráfico diário é decidido pelo total da série realizada, não pelo total do período. Se o intervalo começar no futuro, a mensagem é “Período ainda não começou”; se já começou e não houve despesa, “Sem despesas até hoje”.
- A lista de lançamentos recebe um selo textual “Previsto” para `date > hoje`. O selo é acessível (não depende só de cor) e aparece também no detalhe/edição.
- A função de comparação de períodos recebe o recorte realizado dos dois lados. O período anterior é sempre passado, então não muda de comportamento; o período atual é que passa a ser cortado em hoje.
- Os textos de produto passam a usar “Saldo hoje”, “Previsto” e “Realizado” de forma consistente. A distinção entra no glossário do produto e nas decisões do backlog.
- Nenhuma migration é necessária. A mudança é de leitura e de semântica.

## Testing Decisions

- Bons testes verificam comportamento externo: dado um conjunto de lançamentos e um “hoje”, os totais realizados/previstos e as séries batem com o esperado, sem depender de detalhes internos de implementação.
- Testar no seam do módulo de período, com casos de borda: lançamento em hoje (conta como realizado), amanhã (previsto), virada de mês, intervalo passado, intervalo futuro e intervalo que começa antes e termina depois de hoje.
- Testar a invariante “realizado + previsto = total do intervalo” para receitas, despesas e resultado.
- Testar `buildWeekdayBreakdown` com lançamentos fora do intervalo e confirmar que são ignorados; testar também que a média usa as ocorrências corretas.
- Testar a série diária vazia e a série com apenas previstos, garantindo o estado vazio correto.
- Testar paridade dashboard/Contas no nível de domínio: o mesmo conjunto de lançamentos e o mesmo “hoje” produzem o mesmo saldo realizado, independentemente da tela.
- Prior art: os testes de `analytics`, `balances`, `dates` e `summaries` já usam Vitest com funções puras e datas fixas. Seguir o mesmo estilo, com `today` explícito em vez de relógio global.
- Verificação manual: com a conta de demonstração, comparar “Saldo hoje” do dashboard com o total de Contas e conferir que os gráficos de padrões não mostram barras de datas futuras.

## Out of Scope

- Detecção de recorrências e projeções automáticas.
- Orçamento por categoria.
- Fuso horário configurável por usuário.
- Mudança no armazenamento de dinheiro ou no schema.
- Reclassificar lançamentos futuros como “agendados” com status próprio; nesta spec eles continuam sendo lançamentos normais com data futura.

## Further Notes

- A causa raiz está em cada tela decidir seu próprio recorte. A correção estrutural é o resumo único; corrigir apenas os sintomas (gráfico, média, empty state) deixaria a divergência voltar na próxima tela nova.
- O caso da conta de demonstração é reproduzível: qualquer lançamento com data futura cria a divergência. A spec deve ser validada com esse cenário, não só com dados passados.
- A decisão “saldo do dashboard é o resultado do mês” registrada no backlog continua válida para o card “Resultado”; o que muda é a existência de um “Saldo hoje” separado e rotulado.
