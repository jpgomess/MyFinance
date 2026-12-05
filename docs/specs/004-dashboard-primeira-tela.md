---
title: "004 — Dashboard: primeira tela, período compacto e leitura dos KPIs"
labels: [ready-for-agent, spec]
priority: now
depends_on: [001, 003]
status: published
issue: 10
---

## Problem Statement

O dashboard gasta a primeira tela com o que menos importa. No desktop, o card “Período” ocupa 194 px e o primeiro KPI só começa em 463 px; no celular, o período ocupa 281 px e o primeiro KPI começa em 819 px de uma tela de 844 px. A pessoa abre o app para saber como está e não vê nenhum valor.

A ordem dos KPIs também está invertida: “Saldo acumulado”, o número mais importante, é o último de cinco cards iguais. “Taxa de poupança” é jargão e tem o mesmo peso de receitas e despesas. Em períodos de um mês, “Evolução do período” mostra uma única barra, o que não é evolução. O desktop usa uma coluna só e deixa 1152 px de largura subutilizados.

## Solution

Reorganizar o dashboard em torno da pergunta “como estou?”:

- Barra de período compacta: presets como chips, seletor de conta e datas personalizadas em um popover.
- KPIs acima da dobra, com “Saldo hoje” em destaque e opção de ocultar valores.
- “Receitas”, “Despesas”, “Resultado” e “Quanto sobrou” em hierarquia secundária.
- Desktop em duas colunas: conteúdo principal + trilha lateral com insights e últimos lançamentos.
- Mês atual com evolução diária acumulada; períodos longos com barras mensais.
- “Taxa de poupança” vira “Quanto sobrou”, explicado em linguagem simples.

## User Stories

1. Como pessoa que abre o app para saber como está, quero ver o saldo sem rolar, para responder à pergunta principal em segundos.
2. Como pessoa que abre o app no celular, quero os KPIs já na primeira tela, para não rolar antes de ver qualquer número.
3. Como pessoa que usa o desktop, quero aproveitar a largura com conteúdo e uma trilha lateral, para reduzir a rolagem.
4. Como pessoa que usa o app, quero “Saldo hoje” como primeiro KPI, para dar prioridade ao que mais importa.
5. Como pessoa que usa o app, quero ocultar os valores com um toque, para consultar o app em público.
6. Como pessoa que usa o app, quero que a preferência de ocultar valores persista, para não reativar a cada visita.
7. Como pessoa que usa o app, quero trocar o período com um toque nos presets, para navegar rápido entre mês, 3, 6 e 12 meses.
8. Como pessoa que usa o app, quero escolher a conta sem sair do dashboard, para analisar uma conta específica.
9. Como pessoa que usa o app, quero datas personalizadas em um popover, para não ocupar a primeira tela com quatro campos.
10. Como pessoa que usa o app, quero ver claramente qual período está ativo, para não interpretar números do período errado.
11. Como pessoa que usa o app, quero ver a comparação com o período anterior em linguagem natural, para entender a variação.
12. Como pessoa que usa o app, quero “Quanto sobrou” em vez de “Taxa de poupança”, para entender o número sem jargão.
13. Como pessoa que usa o app, quero uma explicação de uma linha (“de cada R$ 100 que entraram, sobraram R$ X”), para dar sentido ao percentual.
14. Como pessoa que usa o app, quero que o mês atual mostre a evolução diária acumulada, para ver como o mês está andando.
15. Como pessoa que usa o app, quero que períodos longos continuem mostrando barras mensais, para comparar meses.
16. Como pessoa que usa o app, quero ver os insights ao lado dos números que os sustentam, para conferir a leitura sem rolar.
17. Como pessoa que usa o app, quero ver os últimos lançamentos no dashboard, para reconhecer o que compõe o saldo.
18. Como pessoa que usa o app, quero que cada número continue clicável para a lista filtrada, para investigar o que quiser.
19. Como pessoa que usa o app, quero que o dashboard vazio mostre um caminho de próximos passos, para não encarar cinco zeros.
20. Como pessoa que usa o app no celular, quero chips de período compactos, para trocar o recorte sem abrir um formulário.
21. Como pessoa que usa o app, quero que “Previsto” apareça separado do “Saldo hoje”, para não confundir realizado com projeção.
22. Como pessoa que usa o app, quero que o card de período não domine a tela em nenhum viewport, para que o conteúdo seja o protagonista.

## Implementation Decisions

- **Seam principal**: um módulo de composição do dashboard que recebe o resumo do período (spec 001), os KPIs, as séries e as listas e devolve um modelo de apresentação ordenado, com rótulos, hints e links de drill-down. A página só renderiza esse modelo. A ordem dos KPIs e os textos passam a ser testáveis sem DOM.
- **Barra de período**: substituir o card por uma barra compacta com presets em chips, seletor de conta e botão “Personalizado” que abre um popover com “De”/“Até”. Manter os parâmetros de URL atuais (`from`, `to`, `accountId`, `view`) para preservar links e drill-down.
- **Preset ativo**: além do estilo, usar `aria-current="page"` (ou `aria-pressed`) para o preset ativo, conforme a spec 003.
- **Ordem e hierarquia**: “Saldo hoje” em card de destaque (largura maior no desktop, largura total no mobile); “Resultado”, “Receitas”, “Despesas” e “Quanto sobrou” em cards menores. “Receitas” e “Despesas” podem ficar em uma linha própria no mobile.
- **Ocultar valores**: botão de olho no card de saldo, com estado persistido em localStorage. Ocultar aplica-se a todos os valores monetários do dashboard, não só ao saldo. A ação tem rótulo acessível (“Ocultar valores”/“Mostrar valores”).
- **Desktop**: layout de duas colunas a partir de `lg`, com a coluna principal para KPIs, evolução e categorias, e a lateral para insights e últimos cinco lançamentos. Em telas menores, a lateral desce para o fim.
- **Evolução**: para intervalo de um mês, usar a série diária acumulada (resultado acumulado dia a dia) em vez de uma barra única. Para intervalos de vários meses, manter barras mensais de receitas, despesas e resultado. O eixo de saldo acumulado, quando existir, tem rótulo e unidade.
- **Quanto sobrou**: substituir o rótulo “Taxa de poupança” por “Quanto sobrou”; o valor continua percentual, com hint “De cada R$ 100 que entraram, sobraram R$ X”. Quando não houver receita, mostrar “—”.
- **Comparações**: usar “vs. novembro” (nome do mês anterior) em vez de “vs. anterior” quando o período for um mês; manter “vs. período anterior” para intervalos longos. A regra de base pequena fica na spec 007.
- **Insights e últimos lançamentos**: mover os insights para a trilha lateral no desktop; no mobile, manter abaixo dos KPIs. Últimos lançamentos vêm dos dados já carregados, sem consulta extra.
- **Empty state**: o dashboard sem contas ou sem lançamentos mostra um cartão de primeiros passos (criar conta → registrar ou importar → ver o painel), alinhado à spec 008.
- Remover os botões redundantes “Ver todos os lançamentos”/“Ver saldo das contas” do rodapé; os links ficam no cabeçalho e nos cards.
- Depende da spec 001 para a semântica de “Saldo hoje” e “Previsto” e da spec 003 para o shell, os alvos de toque e o popover acessível.

## Testing Decisions

- Bons testes verificam o modelo de apresentação: dada uma combinação de resumo, período e conta, a ordem dos KPIs, os rótulos, os hints e os links são os esperados.
- Testar a resolução do preset ativo e do rótulo do período: mês atual, 3/6/12 meses, ano até agora, intervalo personalizado e intervalo inválido.
- Testar o texto de “Quanto sobrou” com receita positiva, receita zero e resultado negativo.
- Testar que o drill-down de cada KPI aponta para a lista com os mesmos `from`, `to`, `accountId` e tipo.
- Testar a decisão de gráfico: um mês usa série diária acumulada; múltiplos meses usam série mensal.
- Prior art: testes puros de `analytics`/`summaries`. Para layout, verificação visual em 390, 768 e 1440, com medição de “topo do primeiro KPI” e “altura da barra de período”.
- Verificação manual: confirmar que o primeiro KPI aparece acima da dobra em 390×844 e 1440×900; confirmar que ocultar valores não quebra gráficos nem links; testar o popover só com teclado.

## Out of Scope

- Orçamento por categoria (spec 009).
- Personalização de quais KPIs aparecem.
- Comparação com metas.
- Novos cálculos de domínio além dos já existentes; esta spec reorganiza e rotula.
- Rebrand e tema (spec 003).

## Further Notes

- O card de período é o maior ganho de hierarquia: ele existe para uma ação usada uma vez por mês e ocupa o espaço de um KPI. A barra compacta libera a primeira tela sem remover funcionalidade.
- “Saldo acumulado” precisa mudar de nome junto com a correção da spec 001; manter o nome antigo reintroduz a ambiguidade entre acumulado, hoje e previsto.
- A trilha lateral no desktop só funciona se os insights forem curtos. Se um insight crescer, ele deve continuar legível em 320 px de largura.
