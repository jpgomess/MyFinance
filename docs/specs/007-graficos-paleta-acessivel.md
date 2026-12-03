---
title: "007 — Gráficos: paleta única e leitura acessível"
labels: [ready-for-agent, spec]
priority: next
depends_on: [001, 003]
status: published
issue: 13
---

## Problem Statement

Os gráficos não seguem o sistema visual e não são legíveis por todo mundo. O gráfico de fluxo de caixa usa indigo (`#6366f1`), laranja (`#f97316`), teal (`#0f766e`) e cinza (`#64748b`); o de dia da semana usa azul (`#2563eb`). As categorias padrão incluem violeta (`#8b5cf6`), que o `DESIGN.md` reserva para saldo acumulado. Há dois sistemas de cor concorrendo na mesma tela.

O donut de despesas e a lista de barras dizem a mesma coisa duas vezes e deixam muito espaço vazio no desktop. O eixo secundário de saldo acumulado não tem título nem unidade. Os gráficos são SVG sem resumo textual, e o tooltip só aparece no hover, o que exclui teclado e leitor de tela.

As comparações também enganam: “Saúde ↓ 13,4%” com um único lançamento é ruído, porque a base é pequena demais para um percentual significativo.

## Solution

- Lista ranqueada como formato principal de categorias (categoria, valor, participação, variação), com “Top 5 + Outros”; donut compacto opcional no desktop.
- Paleta de dados baseada em tokens, com papéis semânticos para entrada, saída e neutro, e uma paleta qualitativa única para categorias.
- Eixos rotulados, incluindo o secundário.
- Todo gráfico tem um resumo textual acessível e uma tabela visualmente oculta com os mesmos dados.
- Comparações mostram sempre o delta absoluto e só o percentual quando a base for relevante.
- Cores sempre acompanhadas de rótulo, nunca sozinhas.

## User Stories

1. Como pessoa que analisa gastos, quero uma lista ranqueada por categoria, para comparar valores sem decifrar um donut.
2. Como pessoa que analisa gastos, quero ver o valor, a participação e a variação de cada categoria, para entender o que mudou.
3. Como pessoa que analisa gastos, quero “Top 5 + Outros”, para não perder tempo com categorias irrelevantes.
4. Como pessoa que usa o desktop, quero um donut compacto opcional, para ter uma visão proporcional sem perder a lista.
5. Como pessoa que analisa gastos, quero que as cores dos gráficos sigam o sistema visual do app, para não parecer outro produto.
6. Como pessoa que analisa gastos, quero que entrada, saída e neutro tenham cores semânticas consistentes, para ler o fluxo de caixa de relance.
7. Como pessoa que analisa gastos, quero uma paleta de categorias segura para daltonismo, para distinguir séries sem depender de vermelho/verde.
8. Como pessoa que analisa gastos, quero que o eixo de saldo acumulado tenha título e unidade, para saber o que a linha representa.
9. Como pessoa que analisa gastos, quero que o eixo de valores tenha unidade, para não interpretar centavos como reais.
10. Como pessoa que usa leitor de tela, quero um resumo textual de cada gráfico, para ouvir a leitura principal sem ver o SVG.
11. Como pessoa que usa leitor de tela, quero uma tabela oculta com os mesmos dados do gráfico, para acessar os detalhes.
12. Como pessoa que navega por teclado, quero acessar os pontos do gráfico e o tooltip sem mouse, para explorar os dados.
13. Como pessoa que analisa variações, quero ver o delta absoluto sempre, para entender a mudança mesmo com base pequena.
14. Como pessoa que analisa variações, quero ver o percentual só quando a base for relevante, para não receber números enganosos.
15. Como pessoa que analisa variações, quero “vs. novembro” em vez de “vs. anterior”, para saber com o que estou comparando.
16. Como pessoa que analisa cores, quero que nenhuma informação dependa só de cor, para não perder dados por daltonismo.
17. Como pessoa que analisa o mês atual, quero uma evolução diária em vez de uma barra única, para ver o mês andando.
18. Como pessoa que analisa períodos longos, quero barras mensais, para comparar meses.
19. Como pessoa que usa o app, quero que os gráficos respeitem o tema claro e escuro, para manter contraste e legibilidade.
20. Como pessoa que usa o app, quero que os gráficos não carreguem JavaScript pesado antes da hora, para a primeira tela ser rápida.

## Implementation Decisions

- **Seam principal**: um descritor de gráfico puro que recebe os dados e devolve título, resumo textual, rótulos de eixo e linhas de tabela. Os componentes de gráfico renderizam o descritor; o resumo e a tabela acessível saem da mesma fonte, evitando divergência entre o que se vê e o que se ouve.
- **Tokens**: criar tokens de dados no tema (`--chart-1` a `--chart-5`, `--money-in`, `--money-out`, `--money-neutral`) com valores para claro e escuro. Nenhum componente de gráfico usa hexadecimal literal.
- **Papéis**: entrada/positivo usa o token de entrada; saída/negativo usa o token de saída; neutro usa o token neutro; a série principal usa o teal do sistema. A paleta qualitativa de categorias é separada da semântica de dinheiro.
- **Categorias**: a paleta de categorias vem da spec 002; esta spec consome os tokens. Cores continuam acompanhadas de nome/rótulo e padrão (não só cor) quando necessário.
- **Formato principal**: substituir o donut + lista de barras por uma lista ranqueada com no máximo cinco categorias e uma linha “Outros”. O donut vira um toggle no desktop, com legenda compacta; no mobile, a lista é o único formato.
- **Fluxo de caixa**: rotular o eixo esquerdo (“Valor”) e o direito (“Saldo acumulado”), com unidade em BRL. Para um mês, usar a série diária acumulada definida na spec 004; para vários meses, barras mensais.
- **Acessibilidade**: cada gráfico recebe `role="img"` com `aria-label` igual ao resumo do descritor e uma tabela visualmente oculta (não `display:none`) com os mesmos dados. Ativar a camada de acessibilidade do Recharts para foco por teclado e tooltip acessível; se não cobrir todos os pontos, fornecer uma lista navegável equivalente.
- **Comparações**: o helper de comparação passa a informar se a base é significativa. Regra inicial: percentual só quando o valor anterior for maior que zero e houver pelo menos três lançamentos no período anterior; caso contrário, mostrar apenas “+R$ X” ou “−R$ X” e um rótulo “base pequena”. O limiar é dado de domínio, testável.
- **Rótulos de comparação**: usar o nome do mês anterior quando o período for um mês; “período anterior” para intervalos longos.
- **Performance**: carregar os componentes de gráfico de forma preguiçosa abaixo da dobra, sem bloquear a primeira tela. Recharts continua sendo a biblioteca, mas deixa de entrar no bundle inicial de todas as rotas.
- Depende da spec 001 para os dados realizados/previstos e da spec 003 para tokens e tema.

## Testing Decisions

- Bons testes verificam o descritor: para um conjunto de dados, o resumo contém os totais e a maior categoria; as linhas da tabela batem com os pontos; os eixos têm rótulos.
- Testar o resumo com dados vazios, uma categoria, muitas categorias, valores negativos e “Outros”.
- Testar a regra de base pequena: base zero, base com um lançamento, base com três ou mais, valor anterior positivo e negativo.
- Testar que nenhum componente de gráfico contém cor hexadecimal literal (checagem simples de fonte ou lint de estilo).
- Testar contraste dos tokens nos dois temas, se houver ferramenta no projeto; caso contrário, verificação manual documentada.
- Prior art: funções puras de `analytics` com Vitest. O descritor é mais uma função pura, sem DOM.
- Verificação manual: navegar por teclado até o gráfico, ouvir o resumo com leitor de tela, conferir a tabela oculta, alternar tema e conferir contraste; comparar a leitura visual com a textual.

## Out of Scope

- Exportar gráficos como imagem.
- Novos tipos de gráfico além de linha, barra e lista ranqueada.
- Animações de entrada dos gráficos.
- Biblioteca de gráficos diferente de Recharts.
- Definição final da paleta de marca (spec 003).

## Further Notes

- O problema não é “o donut é feio”; é que dois formatos para o mesmo dado ocupam espaço e não acrescentam informação. A lista ranqueada responde “quanto e qual parte” melhor que o donut.
- A tabela oculta não é redundância: é a única forma de um leitor de tela acessar os valores com precisão. Deve ser gerada do mesmo descritor para não divergir.
- O eixo secundário sem rótulo é um caso clássico de gráfico que parece informar e não informa. Rotular é obrigatório; se o rótulo não couber, separar em dois gráficos.
