---
title: "009 — Orçamento por categoria"
labels: [ready-for-agent, spec]
priority: later
depends_on: [001, 007]
status: published
issue: 15
---

## Problem Statement

O dashboard é retrospectivo. Ele responde “para onde foi o dinheiro”, mas não “posso gastar agora?”. A pessoa precisa abrir a lista, somar mentalmente as despesas da categoria e comparar com uma meta que só existe na cabeça dela. Sem orçamento, o app informa, mas não ajuda a decidir.

## Solution

Permitir definir um limite mensal por categoria de despesa e acompanhar o consumo ao longo do mês:

- Limite por categoria, com vigência a partir de um mês (mudanças não reescrevem o passado).
- Progresso no dashboard e na análise por categoria: gasto, limite, restante, percentual.
- Alertas visuais e textuais em 80% e 100% do limite.
- Estado vazio com CTA para definir o primeiro orçamento.
- Apenas despesas realizadas entram no consumo; previstos ficam separados.

## User Stories

1. Como pessoa que quer controlar gastos, quero definir um limite mensal para uma categoria, para saber quanto posso gastar.
2. Como pessoa que quer controlar gastos, quero ver o limite e o gasto atual lado a lado, para acompanhar o mês.
3. Como pessoa que quer controlar gastos, quero ver quanto ainda resta, para decidir uma compra.
4. Como pessoa que quer controlar gastos, quero uma barra de progresso por categoria, para ler a situação de relance.
5. Como pessoa que quer controlar gastos, quero um alerta em 80%, para desacelerar antes de estourar.
6. Como pessoa que quer controlar gastos, quero um alerta em 100%, para saber que ultrapassei.
7. Como pessoa que quer controlar gastos, quero ver o total orçado e o total gasto, para ter uma visão geral.
8. Como pessoa que quer controlar gastos, quero definir limites só para categorias de despesa, para não misturar receita.
9. Como pessoa que quer controlar gastos, quero alterar um limite a partir do próximo mês, para não distorcer meses passados.
10. Como pessoa que quer controlar gastos, quero remover um orçamento, para parar de acompanhar uma categoria.
11. Como pessoa que quer controlar gastos, quero que o consumo use apenas lançamentos realizados, para não considerar contas futuras como gastas.
12. Como pessoa que quer controlar gastos, quero ver os previstos separados, para saber o que ainda pode consumir o limite.
13. Como pessoa que quer controlar gastos, quero que transferências não consumam orçamento, para não penalizar movimentação entre contas.
14. Como pessoa que quer controlar gastos, quero um card de orçamento no dashboard, para não abrir outra tela.
15. Como pessoa que quer controlar gastos, quero ver as categorias mais próximas do limite primeiro, para priorizar atenção.
16. Como pessoa que quer controlar gastos, quero um estado vazio que explique o benefício, para decidir se quero usar.
17. Como pessoa que usa leitor de tela, quero que o progresso e os alertas sejam anunciados, para não depender de cor.
18. Como pessoa que usa o app em outro mês, quero que o orçamento acompanhe o mês selecionado, para comparar meses.
19. Como pessoa que muda um limite no meio do mês, quero entender se a mudança vale para o mês atual ou para o próximo, para não me surpreender.
20. Como pessoa que usa o app, quero que o orçamento não bloqueie lançamentos, para registrar a realidade mesmo acima do limite.

## Implementation Decisions

- **Seam principal**: uma função pura de progresso de orçamento que recebe limite, gasto realizado, gasto previsto e mês e devolve restante, percentual, estado (`ok`, `atencao`, `estourado`) e texto acessível. Dashboard, análise por categoria e alertas consomem o mesmo cálculo.
- **Schema**: tabela de limites por categoria com `user_id`, `category_id`, `amount_cents`, `starts_on` (primeiro dia do mês de vigência) e `archived_at`. Único por `(user_id, category_id, starts_on)`. O limite vigente de um mês é o registro mais recente com `starts_on <= mês`. Alterar um limite cria um novo registro a partir do mês escolhido; não faz update destrutivo no histórico.
- **RLS**: mesmas políticas por `user_id` das demais tabelas. Categoria precisa pertencer ao usuário e ser do tipo despesa.
- **Consumo**: soma das despesas realizadas da categoria no mês, no recorte da spec 001. Transferências ficam fora. Previstos são somados à parte e exibidos como “ainda pode consumir”.
- **UI**: uma seção “Orçamento” na análise por categoria, com edição inline ou modal; no dashboard, um card com total orçado, total gasto e as três categorias mais próximas do limite. Barras usam tokens semânticos; alerta não depende só de cor.
- **Alertas**: 80% e 100% são limiares de domínio, testáveis. Não enviam e-mail nesta spec; são visuais/textuais no app.
- **Mês**: o orçamento acompanha o período selecionado quando ele for um mês. Para intervalos longos, o card mostra o mês corrente ou fica oculto; a regra deve ser explícita.
- **Sem bloqueio**: ultrapassar o limite nunca impede um lançamento. O app registra a realidade e sinaliza.
- **Seed**: não criar orçamentos padrão; o estado vazio é parte do produto.
- Depende da spec 001 para o recorte realizado/previsto e da spec 007 para os padrões visuais de progresso e comparação.

## Testing Decisions

- Bons testes verificam o cálculo de progresso: gasto abaixo, exatamente no limite, acima, limite zero, sem limite e com previstos.
- Testar a escolha do limite vigente: sem registro, registro no mês, registro anterior, registro futuro, múltiplos registros e mudança no meio do mês.
- Testar os limiares de 80% e 100% nas bordas.
- Testar que transferências e receitas não entram no consumo.
- Testar o texto acessível: “Gasto de R$ X de R$ Y; restam R$ Z” e “Limite ultrapassado em R$ W”.
- Prior art: funções puras de `summaries`/`analytics`. O cálculo de orçamento é mais uma função pura com testes de borda.
- Verificação manual: definir orçamento, lançar despesa, conferir dashboard e análise; mudar o limite e confirmar que meses anteriores não mudam; conferir leitura por teclado e leitor de tela.

## Out of Scope

- Orçamento compartilhado ou familiar.
- Rollover de saldo entre meses.
- Orçamento por conta em vez de categoria.
- Alertas por e-mail/push.
- Metas de receita ou de patrimônio.
- Sugestão automática de limite.

## Further Notes

- O valor desta spec está em transformar o dashboard de “relatório” em “decisão”. Sem o recorte realizado/previsto da spec 001, o orçamento repetiria o problema de somar o que ainda não aconteceu.
- Guardar o histórico de limites por vigência evita reescrever meses passados quando a pessoa muda de ideia; é o mesmo princípio de não apagar histórico das contas.
- O card deve sobreviver ao caso “sem orçamento”: um CTA claro, não um espaço vazio.
