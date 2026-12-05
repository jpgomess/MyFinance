---
title: "006 — Importação OFX assistida"
labels: [ready-for-agent, spec]
priority: next
depends_on: [005]
status: published
issue: 12
---

## Problem Statement

Importar um extrato OFX é o fluxo mais valioso do produto e o de maior atrito. A revisão exige categorizar linha a linha, mesmo quando várias linhas têm a mesma descrição (“UBER”, “MERCADO”, “TARIFA”). Não há sugestão de categoria, não há “aplicar a todos com a mesma descrição” e não há um resumo do que será importado antes de confirmar. A pessoa precisa lembrar a categoria de cada transação e repetir a escolha dezenas de vezes.

O link de importação também só aparece dentro de “Novo lançamento”, então quem está na lista de lançamentos não descobre o recurso.

## Solution

Transformar a revisão em um fluxo assistido:

- Sugerir categoria por histórico e por palavra-chave da descrição, já selecionada.
- Oferecer “aplicar a todos com a mesma descrição” e uma ação em massa para as linhas selecionadas.
- Mostrar um resumo antes de confirmar: quantidade, entradas, saídas, período, linhas sem categoria e linhas já importadas.
- Destacar as linhas que precisam de atenção, em vez de tratar todas igualmente.
- Expor “Importar extrato” também na tela de Lançamentos.

## User Stories

1. Como pessoa que importa um extrato, quero ver uma categoria sugerida em cada linha, para não escolher todas do zero.
2. Como pessoa que importa um extrato, quero que a sugestão venha do meu histórico, para que “UBER” continue sendo Transporte como nas outras vezes.
3. Como pessoa que importa um extrato pela primeira vez, quero sugestões por palavra-chave, para não começar sem nenhuma ajuda.
4. Como pessoa que importa um extrato, quero ver quando a sugestão é incerta, para revisar só o que precisa.
5. Como pessoa que importa um extrato, quero aplicar uma categoria a todas as linhas com a mesma descrição, para resolver “TARIFA” de uma vez.
6. Como pessoa que importa um extrato, quero aplicar uma categoria às linhas selecionadas, para agrupar transações parecidas.
7. Como pessoa que importa um extrato, quero desfazer uma aplicação em massa, para corrigir um erro sem recomeçar.
8. Como pessoa que importa um extrato, quero ver quantas linhas ainda estão sem categoria, para saber se posso confirmar.
9. Como pessoa que importa um extrato, quero um resumo de entradas, saídas e período antes de confirmar, para conferir o lote.
10. Como pessoa que importa um extrato, quero ver quantas linhas já foram importadas, para não reimportar sem saber.
11. Como pessoa que importa um extrato, quero ignorar linhas específicas, para deixar de fora o que não é meu.
12. Como pessoa que importa um extrato, quero selecionar e desmarcar todas as linhas, para acelerar a revisão.
13. Como pessoa que importa um extrato, quero continuar usando a seleção por arrasto, para marcar várias linhas rápido.
14. Como pessoa que importa um extrato, quero que a importação continue idempotente, para reimportar o mesmo arquivo sem duplicar.
15. Como pessoa que importa um extrato, quero uma confirmação clara com o número de linhas gravadas, para saber o resultado.
16. Como pessoa que importa um extrato, quero um link “Importar extrato” na lista de lançamentos, para encontrar o recurso sem passar por “Novo lançamento”.
17. Como pessoa que importa um extrato, quero que erros de parsing apareçam em linguagem clara, para corrigir o arquivo.
18. Como pessoa que importa um extrato, quero que o resumo apareça mesmo quando todas as linhas já foram importadas, para entender por que nada será gravado.
19. Como pessoa que usa leitor de tela, quero que as sugestões e os estados “sem categoria” sejam anunciados, para revisar sem depender de cor.
20. Como pessoa que importa um extrato, quero manter o vínculo entre a linha importada e o arquivo original, para auditoria e deduplicação.

## Implementation Decisions

- **Seam principal**: um motor puro de sugestão que recebe descrição, tipo, categorias disponíveis e histórico de lançamentos, e devolve categoria sugerida, confiança e origem da sugestão (histórico, palavra-chave ou nenhuma). A UI não conhece heurística.
- **Normalização**: caixa alta, remoção de acentos, remoção de números longos e pontuação, colapso de espaços. A comparação é por tokens normalizados, não por substring ingênua.
- **Histórico**: para cada descrição normalizada, usar a categoria mais frequente entre lançamentos do mesmo tipo. Empate resolve pela mais recente. Ignorar categorias arquivadas.
- **Palavras-chave**: um mapa inicial derivado de termos comuns de extratos brasileiros (ex.: “UBER”, “99”, “MERCADO”, “FARMACIA”, “TARIFA”, “PIX”), associado a nomes de categorias existentes. O mapa é dado de domínio, não hardcode na UI, e pode ser estendido.
- **Confiança**: alta quando o histórico tem maioria clara; média quando só há palavra-chave; baixa/nenhuma quando não há sinal. A UI usa isso para destacar linhas que precisam de revisão.
- **Revisão**: cada linha começa com a sugestão aplicada (quando existir), mas o estado de inclusão continua explícito. Linhas sem categoria válida bloqueiam a confirmação ou são explicitamente ignoradas.
- **Ações em massa**: “aplicar a todas com a mesma descrição” usa um agrupamento por descrição normalizada; “aplicar às selecionadas” usa a seleção existente. Ambas são reversíveis antes de confirmar.
- **Resumo**: calcular no cliente a partir da prévia: total de linhas, selecionadas, ignoradas, já importadas, entradas, saídas, período mínimo/máximo e linhas sem categoria. Confirmar só depois de mostrar o resumo.
- **Entradas**: adicionar o link “Importar extrato” na lista de lançamentos e manter o acesso em “Novo lançamento”. A rota de importação continua a mesma.
- **Deduplicação**: manter `external_id` e o índice único; a prévia continua marcando linhas já importadas.
- **Parsing**: manter o parser atual; mensagens de erro passam a distinguir arquivo inválido, encoding e ausência de transações.

## Testing Decisions

- Bons testes verificam o resultado do motor de sugestão para descrições reais de extrato, não a implementação da normalização.
- Testar: histórico com maioria clara, empate, histórico vazio, palavra-chave conhecida, descrição desconhecida, tipo incompatível, categoria arquivada e descrição com acentos/números.
- Testar o agrupamento “mesma descrição” com variações de caixa, acento e espaços.
- Testar o resumo do lote: contagens, somas de entrada/saída, período, linhas já importadas e sem categoria.
- Testar que a aplicação em massa não altera linhas ignoradas nem linhas já importadas.
- Prior art: `ofx/parse.test.ts` já usa fixture anonimizada; `validation/import.test.ts` cobre o payload. Acrescentar testes do motor com um pequeno histórico fixo, no mesmo estilo de funções puras.
- Verificação manual: importar a fixture duas vezes e confirmar idempotência; conferir que “aplicar a todos” reduz uma revisão de 46 linhas a poucos toques; conferir leitura por teclado da tabela de revisão.

## Out of Scope

- Importação CSV.
- Classificação de transferências dentro do extrato.
- Aprendizado de máquina ou modelo externo.
- Conciliação automática com lançamentos manuais existentes.
- Sugestão de conta a partir do arquivo (a conta é escolhida antes).

## Further Notes

- O motor de sugestão é o mesmo tipo de heurística determinística já usado nos insights: regras explícitas, sem caixa-preta. Isso mantém a confiança e permite testar.
- A maior parte do ganho vem de “aplicar a todos com a mesma descrição”, que resolve o padrão real de extratos: muitas linhas repetidas e poucas descrições distintas.
- A spec 005 define a lista de lançamentos e o link de entrada; esta spec depende dela apenas para o ponto de descoberta, não para o motor.
