---
title: "003 — Fundação mobile, acessibilidade e sistema visual"
labels: [ready-for-agent, spec]
priority: now
depends_on: []
status: published
issue: 9
---

## Problem Statement

No celular, o app não se comporta como um app de finanças. O primeiro card de KPI começa em 819 px de uma tela de 844 px: a pessoa abre o app e não vê nenhum valor. A navegação é uma faixa horizontal cortada, com “Categorias” parcialmente fora da tela e sem indicação de que dá para arrastar. Todos os botões medidos têm 28 ou 32 px de altura, e os links da nav têm 36 px, abaixo do mínimo confortável de 44 px para toque.

Os modais de edição são `div role="dialog"` sem focus trap, sem fechar com Esc, sem retorno de foco e sem scroll lock. Não há skip link, o estado ativo da navegação e dos presets é só visual, e o tema escuro é prometido no `DESIGN.md` mas não existe na interface.

Visualmente, o app lê como um template shadcn: carteira Lucide em quadrado arredondado, teal padrão, cards iguais. Falta uma marca própria, um elemento assinatura e uma escala tipográfica que destaque os números.

## Solution

Uma fundação de interface única para desktop e mobile:

- No mobile, barra inferior fixa com Início, Lançamentos, ação central “+”, Contas e Mais. A navegação superior fica só com marca e sair.
- Alvos de toque de no mínimo 44 px no mobile, mantendo a densidade do desktop.
- Skip link, `aria-current="page"` e diálogos acessíveis de verdade (Base UI/shadcn Dialog).
- Tema claro/escuro com alternância, respeitando a preferência do sistema.
- Marca própria (wordmark + símbolo) e escala tipográfica com KPIs em 30–32 px.
- Um primitivo de toast/`aria-live` para confirmar ações.

## User Stories

1. Como pessoa que usa o app no celular, quero uma barra inferior fixa, para alcançar as áreas principais com o polegar.
2. Como pessoa que usa o app no celular, quero uma ação central “+” sempre visível, para registrar um lançamento de qualquer tela.
3. Como pessoa que usa o app no celular, quero ver “Mais” com Categorias, Configurações e tema, para não depender de uma faixa cortada.
4. Como pessoa que usa o app no celular, quero que a navegação mostre claramente onde estou, para não me perder.
5. Como pessoa que usa o app no celular, quero botões e campos com pelo menos 44 px, para não errar o toque.
6. Como pessoa que usa o app no celular, quero que nenhuma tela tenha rolagem horizontal de página, para não “perder” conteúdo fora da tela.
7. Como pessoa que navega por teclado, quero um skip link para o conteúdo, para não atravessar a navegação em todas as telas.
8. Como pessoa que navega por teclado, quero que o link ativo tenha `aria-current`, para saber onde estou sem depender de cor.
9. Como pessoa que usa leitor de tela, quero que os modais prendam o foco, fechem com Esc e devolvam o foco ao botão de origem, para não ficar presa em uma camada invisível.
10. Como pessoa que usa leitor de tela, quero que o fundo não role enquanto um modal está aberto, para manter o contexto.
11. Como pessoa que prefere tema escuro, quero alternar entre claro e escuro, para conforto visual.
12. Como pessoa que prefere tema escuro, quero que o app respeite a preferência do sistema no primeiro acesso, para não começar no tema errado.
13. Como pessoa que usa o app, quero que a escolha de tema persista, para não reconfigurar a cada visita.
14. Como pessoa que usa o app, quero uma marca própria e reconhecível, para sentir que estou em um produto, não em um template.
15. Como pessoa que usa o app, quero números financeiros em destaque tipográfico, para ler valores de relance.
16. Como pessoa que usa o app, quero confirmações visíveis e anunciadas ao salvar, para saber que a ação funcionou.
17. Como pessoa que usa o app no desktop, quero manter a navegação superior e a densidade atual, para não perder eficiência.
18. Como pessoa que usa o app em tela pequena, quero que a barra inferior respeite a área segura do aparelho, para não ficar atrás do gesto do sistema.
19. Como pessoa que usa o app, quero que as animações respeitem `prefers-reduced-motion`, para não sofrer com movimento.
20. Como pessoa que usa o app, quero que o foco visível seja consistente em botões, links, inputs e cards clicáveis, para navegar sem adivinhar.

## Implementation Decisions

- **Seam principal**: uma configuração única de navegação (itens, rótulos, ícones, destinos e visibilidade mobile) consumida pelo cabeçalho desktop, pela barra inferior e pela folha “Mais”. A resolução do item ativo vira função pura testável. Nenhuma tela deve declarar sua própria lista de links.
- **Shell**: o layout privado passa a renderizar um shell com cabeçalho, conteúdo (`main#main-content`) e barra inferior mobile. A barra tem cinco posições: Início, Lançamentos, “+”, Contas, Mais. O “+” abre o fluxo de novo lançamento (rota nesta spec; folha após a spec 005).
- **Desktop**: mantém a nav superior; a barra inferior desaparece a partir do breakpoint `md`. O cabeçalho mobile mostra wordmark e sair, sem empilhar links.
- **Alvos de toque**: definir uma regra de interação que garanta 44 px de altura mínima para botões, links de navegação, inputs e selects no mobile, sem inflar o desktop. A regra deve cobrir também ícones de editar/excluir e chips.
- **Acessibilidade estrutural**: skip link como primeiro elemento focável; `aria-current="page"` na nav e nos presets de período; foco visível com o token de ring; `main` com id e `tabIndex={-1}` para o skip funcionar.
- **Diálogos**: substituir os `div role="dialog"` por um diálogo do Base UI/shadcn com focus trap, Esc, retorno de foco, scroll lock e rótulo acessível. Os formulários de edição de conta, categoria e lançamento passam a usar o mesmo primitivo.
- **Tema**: um provedor pequeno de tema lê cookie/localStorage, cai para `prefers-color-scheme` e aplica a classe `dark` no elemento raiz. Um script inline evita flash de tema. A alternância fica em “Mais” no mobile e no menu de conta no desktop. A preferência “sistema” é uma opção explícita.
- **Marca e tipografia**: criar wordmark e símbolo próprios (fluxo do dinheiro), substituindo o ícone de carteira. Definir uma escala de números para KPIs (30–32 px, tabular) e valores secundários menores. O símbolo aparece no cabeçalho, no login e nos estados vazios.
- **Toasts**: um primitivo de notificação com `role="status"`/`aria-live="polite"`, usado por salvar/editar/excluir. Não substitui validação inline; complementa.
- **Movimento**: transições curtas e desativadas sob `prefers-reduced-motion`.
- **Breakpoints**: validar 320, 390, 768, 1024 e 1440 px. Nenhuma tela pode ter `document.scrollWidth > innerWidth`.
- A spec não muda regras de negócio nem schema.

## Testing Decisions

- Bons testes verificam comportamento observável, não classes CSS: o item ativo é resolvido corretamente para cada rota, a preferência de tema resolve para claro/escuro/sistema, e a lista de navegação é a mesma em todos os pontos de entrada.
- Testar a função pura de resolução de navegação: rota exata, subrota (`/transactions/new` ativa “Lançamentos”), rota desconhecida e item “Mais”.
- Testar a resolução de tema: cookie válido, cookie ausente com preferência do sistema clara/escura, e fallback.
- Testar que a configuração de navegação cobre todas as áreas e que não há href duplicado.
- Prior art: testes de domínio com Vitest. Para o shell, a verificação é manual e visual, com matriz de viewports e navegação só por teclado.
- Verificação manual obrigatória: 320/390/768/1440; abrir e fechar cada modal com teclado; conferir foco devolvido; rodar Lighthouse de acessibilidade; conferir que a barra inferior não cobre o último item do conteúdo.
- Medir novamente os alvos de toque e o `scrollWidth` da tabela de lançamentos antes/depois.

## Out of Scope

- Rebrand completo com logotipo vetorial definitivo e manual de marca.
- Aplicativo nativo.
- Animações elaboradas ou transições entre rotas.
- Configurações de acessibilidade além de tema e movimento reduzido (ex.: alto contraste).
- Reestruturação do conteúdo das telas; isso fica nas specs 004, 005 e 007.

## Further Notes

- Esta spec é pré-requisito de 004, 005 e 007 porque define o shell, os alvos de toque e os primitivos de diálogo/tema que as outras telas reutilizam.
- A barra inferior é a mudança de maior impacto percebido no mobile; deve ser feita junto com a correção dos 44 px para não criar uma nav acessível em cima de botões inacessíveis.
- O `DESIGN.md` já declara suporte a tema escuro; implementar a alternância é alinhar produto e design, não expandir escopo.
- Evitar trocar o sistema visual inteiro de uma vez: a marca e a escala tipográfica entram aqui, mas a paleta de dados e os gráficos ficam na spec 007.
