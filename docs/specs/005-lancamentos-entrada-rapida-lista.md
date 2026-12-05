---
title: "005 — Lançamentos: entrada rápida e lista mobile"
labels: [ready-for-agent, spec]
priority: next
depends_on: [003]
status: published
issue: 11
---

## Problem Statement

Registrar um gasto no celular é lento. O formulário começa pelo tipo, não pelo valor; não abre teclado numérico; a descrição é obrigatória e vazia; a categoria é um select longo; e, ao salvar, a pessoa sempre volta para `/transactions`, mesmo tendo começado no dashboard. Não existe “salvar e adicionar outro”, que é o caso comum de registrar vários gastos seguidos.

A lista é uma tabela de 936 px dentro de uma tela de 326 px. O valor e as ações ficam a três rolagens horizontais de distância. Não há resumo de entradas/saídas/saldo do recorte filtrado, só “96 lançamentos no total”. Os filtros ocupam a primeira tela e o primeiro lançamento começa em 1.045 px. Os ícones de editar/excluir têm 28 px. O sinal aparece como `- R$ 201,68`, com espaço.

## Solution

Duas mudanças conectadas:

- **Entrada rápida**: valor primeiro, com foco e teclado numérico; tipo como segmento (Despesa pré-selecionada); categoria em chips das mais usadas; descrição opcional com sugestões do histórico; conta padrão na última usada; “Salvar” e “Salvar e adicionar outro”; voltar para a tela de origem.
- **Lista mobile**: cartões agrupados por dia, com total do dia; valor visível sem scroll lateral; resumo do recorte no topo; filtros em uma folha com chips ativos; linha inteira clicável; ações em menu.

## User Stories

1. Como pessoa que registra um gasto na rua, quero que o campo de valor já esteja focado, para digitar sem tocar em nada.
2. Como pessoa que registra um gasto na rua, quero teclado numérico no valor, para não trocar de teclado.
3. Como pessoa que registra um gasto na rua, quero digitar `12,50`, `12.50` ou `1250` e obter o mesmo valor, para não brigar com a máscara.
4. Como pessoa que registra um gasto na rua, quero “Despesa” já selecionada, para não mudar o tipo no caso mais comum.
5. Como pessoa que registra um gasto na rua, quero trocar entre Despesa, Receita e Transferência com um toque, para registrar outros tipos sem procurar um select.
6. Como pessoa que registra um gasto na rua, quero ver as seis categorias mais usadas como chips, para categorizar em um toque.
7. Como pessoa que registra um gasto na rua, quero acessar todas as categorias quando precisar, para não ficar limitada às seis.
8. Como pessoa que registra um gasto na rua, quero que a conta padrão seja a última usada, para não escolher de novo.
9. Como pessoa que registra um gasto na rua, quero descrição opcional, para salvar primeiro e detalhar depois.
10. Como pessoa que registra um gasto na rua, quero sugestões de descrição do meu histórico (“Mercado”, “Uber”, “Aluguel”), para preencher com um toque.
11. Como pessoa que registra um gasto na rua, quero “Salvar e adicionar outro”, para lançar vários gastos sem voltar à lista.
12. Como pessoa que registra um gasto na rua, quero voltar para a tela de onde vim após salvar, para continuar o que estava fazendo.
13. Como pessoa que registra um gasto na rua, quero uma confirmação visível e anunciada ao salvar, para saber que funcionou.
14. Como pessoa que usa o desktop, quero um atalho “N” para abrir o novo lançamento, para registrar sem tirar a mão do teclado.
15. Como pessoa que usa o celular, quero o “+” da barra inferior abrindo o novo lançamento, para registrar de qualquer tela.
16. Como pessoa que consulta lançamentos no celular, quero cartões agrupados por dia, para ler descrição e valor sem rolar para o lado.
17. Como pessoa que consulta lançamentos no celular, quero o total do dia em cada grupo, para entender o dia de relance.
18. Como pessoa que consulta lançamentos, quero um resumo de entradas, saídas e resultado do recorte filtrado, para saber o saldo da lista.
19. Como pessoa que consulta lançamentos, quero filtros em uma folha no mobile, para a lista começar mais acima.
20. Como pessoa que consulta lançamentos, quero ver chips dos filtros ativos e “Limpar tudo”, para saber por que a lista está filtrada.
21. Como pessoa que consulta lançamentos, quero clicar na linha inteira para editar, para não mirar em um ícone de 28 px.
22. Como pessoa que consulta lançamentos, quero editar e excluir em um menu de contexto, para reduzir ruído visual.
23. Como pessoa que consulta lançamentos no desktop, quero manter a tabela com cabeçalho sticky, para comparar colunas.
24. Como pessoa que consulta lançamentos, quero carregar mais itens sem perder os filtros, para navegar em históricos longos.
25. Como pessoa que lê valores, quero o sinal sem espaço (`-R$ 201,68`), para seguir o padrão brasileiro.
26. Como pessoa que consulta lançamentos, quero ver o selo “Previsto” nos lançamentos futuros, para não confundir com realizado.
27. Como pessoa que consulta lançamentos, quero que a lista preserve o recorte de data ao vir de um drill-down, para conferir exatamente o número clicado.
28. Como pessoa que usa leitor de tela, quero que os cartões mobile mantenham a semântica de lista e os rótulos de valor, para navegar sem perder informação.

## Implementation Decisions

- **Seam principal**: um modelo de formulário de lançamento (valores default, ordem dos campos, sugestões e destino pós-salvar) e um modelo de lista (agrupamento por dia, totais e chips de filtro) como funções puras. A UI apenas renderiza. Isso permite testar a lógica de entrada e de agrupamento sem DOM.
- **Ordem do formulário**: valor, tipo (segmento), conta, categoria (chips + “Todas”), descrição (opcional, com sugestões), data. Data continua com default “hoje”, mas deixa de ser o primeiro campo.
- **Máscara de valor**: reutilizar o parser de dinheiro existente, aceitando vírgula, ponto e inteiro. O campo usa `inputMode="decimal"`, foco automático e formatação ao sair. Não introduzir float no estado persistido.
- **Tipo**: componente segmentado com três opções. Despesa é o default. Transferência revela a conta de destino e esconde categoria, mantendo as regras atuais.
- **Categorias**: chips das seis mais usadas, calculadas a partir do histórico (contagem), filtradas pelo tipo selecionado. Um popover “Todas” lista o restante. Se não houver histórico, usar as categorias padrão do tipo.
- **Descrição opcional**: relaxar a validação para permitir vazio; persistir string vazia. Na lista, exibir “Sem descrição”. Sugestões vêm das descrições mais frequentes do usuário, com no máximo cinco, e podem preencher categoria/conta sugeridas quando houver correspondência exata.
- **Conta padrão**: última conta usada pelo usuário, persistida localmente; se não existir, a primeira conta ativa. Transferência exige destino diferente.
- **Pós-salvar**: a ação aceita um destino interno validado (`returnTo`), limitado a rotas do app, com fallback para a lista. “Salvar e adicionar outro” mantém os defaults (tipo, conta, data) e limpa valor/descrição/categoria. Toast confirma.
- **Atalho “N”**: listener global que ignora inputs/textarea/select e modais abertos. No mobile, o “+” da barra inferior aponta para a mesma rota.
- **Lista mobile**: renderizar uma lista agrupada por data (mais recente primeiro), cada grupo com cabeçalho “hoje/ontem/data” e total do dia. Cada item mostra descrição, categoria e valor à direita, com a linha inteira como alvo de edição e um menu de ações. A tabela permanece no desktop.
- **Resumo do recorte**: calcular entradas, saídas e resultado sobre todo o conjunto filtrado, não só a página visível. Reutilizar o resumo de domínio. Exibir acima da lista, com os mesmos filtros do drill-down.
- **Filtros**: no mobile, um botão “Filtros” abre uma folha com período, conta, categoria, tipo e busca. Chips dos filtros ativos aparecem abaixo do resumo, com remoção individual e “Limpar tudo”. No desktop, manter o formulário inline, mais compacto.
- **Ações**: menu de contexto (editar, excluir) por item; confirmação de exclusão existente. Nada de dois ícones minúsculos.
- **Formatação**: criar um formatador de valor com sinal sem espaço e usá-lo em lista, detalhe e dashboard. Valores negativos usam o sinal tipográfico `−` apenas se o projeto já adotar; caso contrário, hífen simples.
- **Paginação**: manter o limite atual com “Carregar mais” no mobile e paginação/limite explícito no desktop; a URL preserva filtros.
- Depende da spec 003 para os alvos de 44 px, a barra inferior e o toast.

## Testing Decisions

- Bons testes verificam o comportamento observável: o parser de valor aceita os três formatos e rejeita inválidos; o agrupamento por dia produz totais corretos; os chips refletem as categorias mais usadas do tipo; o destino pós-salvar é validado.
- Testar o parser de máscara com `12,50`, `12.50`, `1250`, `0,01`, vazio, negativo e texto.
- Testar o agrupamento por dia com dias sem lançamento, múltiplos lançamentos no mesmo dia, ordenação e total do dia.
- Testar a seleção de categorias sugeridas: histórico vazio, empate de uso, tipo diferente e categoria arquivada.
- Testar a validação de `returnTo`: rota interna permitida, rota externa rejeitada, fallback.
- Testar o resumo do recorte com transferências (que não entram) e com lançamentos previstos (spec 001).
- Prior art: `money`, `summaries`, `transaction-rules` e `validation/transaction` já cobrem parser e regras. Reutilizar os casos e acrescentar os de UI-model.
- Verificação manual: registrar um gasto em 390 px contando toques; conferir que o primeiro lançamento aparece acima da dobra; conferir que a lista não tem scroll horizontal; testar “Salvar e adicionar outro” duas vezes; testar o atalho “N” fora de inputs.

## Out of Scope

- Anexos e comprovantes.
- Lançamentos divididos ou parcelados.
- Edição em massa de lançamentos.
- Regras automáticas de categorização além das sugestões por histórico (a importação tem spec própria).
- Alterar o modelo de transferência de uma linha.
- Busca global e filtros salvos (spec 011).

## Further Notes

- O maior ganho não é um formulário mais bonito, é remover toques: valor focado, tipo pré-selecionado, categoria em chip, conta padrão e “salvar e adicionar outro” reduzem o caso comum a poucos gestos.
- A lista mobile em cartões não é uma preferência estética: a tabela de 936 px em 326 px esconde justamente o valor. A tabela continua no desktop, onde funciona bem.
- Descrição opcional exige cuidado com a importação e com buscas por descrição; o fallback “Sem descrição” deve ser consistente em todas as telas.
- O resumo do recorte é o que transforma a lista de “histórico” em “resposta”: sem ele, a pessoa vê 96 linhas e não sabe o saldo do que está filtrando.
