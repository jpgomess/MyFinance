---
title: "011 — Configurações, portabilidade e descoberta"
labels: [ready-for-agent, spec]
priority: later
depends_on: [002, 003, 008]
status: published
issue: 17
---

## Problem Statement

O app não tem um lugar para a pessoa gerenciar a própria conta e os próprios dados. Não há exportação de lançamentos, não há exclusão de conta, não há “sair de todos os dispositivos” e não há páginas de configurações. Para um produto de finanças, isso é ao mesmo tempo uma questão de confiança e de conformidade com a LGPD: a pessoa precisa conseguir levar e apagar os próprios dados.

Também falta descoberta. Com anos de histórico, a única forma de achar um lançamento é combinar filtros manualmente; não há busca por texto nem filtros salvos para os recortes usados com frequência (“meus gastos de alimentação”, “contas do mês”).

## Solution

- Central de Configurações com perfil, aparência, dados, privacidade e sessões.
- Exportação de lançamentos em CSV e OFX, respeitando filtros.
- Exclusão de conta com confirmação forte, resumo do que será apagado e recomendação de exportar antes.
- “Sair de todos os dispositivos”.
- Busca por texto na lista de lançamentos, cobrindo descrição, conta e categoria.
- Filtros salvos, com nome, aplicação em um toque e remoção.

## User Stories

1. Como pessoa que usa o app, quero uma central de configurações, para encontrar tudo em um lugar.
2. Como pessoa que usa o app, quero ver e atualizar meu e-mail, para manter meus dados corretos.
3. Como pessoa que usa o app, quero escolher o tema nas configurações, para não depender da folha “Mais”.
4. Como pessoa que usa o app, quero exportar meus lançamentos em CSV, para abrir no Excel ou guardar.
5. Como pessoa que usa o app, quero exportar em OFX, para levar para outro aplicativo financeiro.
6. Como pessoa que usa o app, quero exportar apenas o que está filtrado, para gerar um recorte específico.
7. Como pessoa que usa o app, quero saber o que o arquivo contém antes de baixar, para não exportar dados errados.
8. Como pessoa que usa o app, quero excluir minha conta, para exercer meu direito de remoção.
9. Como pessoa que vai excluir a conta, quero ver um resumo do que será apagado, para decidir com informação.
10. Como pessoa que vai excluir a conta, quero ser incentivada a exportar antes, para não perder o histórico.
11. Como pessoa que vai excluir a conta, quero uma confirmação digitada, para não apagar por engano.
12. Como pessoa que usa o app, quero sair de todos os dispositivos, para encerrar sessões antigas.
13. Como pessoa que usa o app, quero ver as sessões ativas, para identificar acessos inesperados.
14. Como pessoa que usa o app, quero buscar lançamentos por texto, para achar uma compra pelo nome.
15. Como pessoa que usa o app, quero que a busca cubra conta e categoria, para encontrar por contexto.
16. Como pessoa que usa o app, quero combinar busca com filtros, para refinar o resultado.
17. Como pessoa que usa o app, quero salvar um conjunto de filtros com um nome, para reutilizar o recorte.
18. Como pessoa que usa o app, quero aplicar um filtro salvo em um toque, para não remontar tudo.
19. Como pessoa que usa o app, quero renomear e remover filtros salvos, para manter a lista útil.
20. Como pessoa que usa o app, quero que filtros salvos não guardem dados de outra pessoa, para manter o isolamento.
21. Como pessoa que usa leitor de tela, quero que a exclusão e a exportação tenham instruções e estados anunciados, para concluir com segurança.
22. Como pessoa que usa o app, quero que a exclusão seja definitiva e explique o que não pode ser desfeito, para não criar expectativa errada.

## Implementation Decisions

- **Seam principal**: um módulo de “dados do usuário” que centraliza exportação, exclusão e sessões, chamado tanto pelas configurações quanto por uma eventual API. A UI não monta queries de exportação nem chama o Supabase Auth diretamente.
- **Configurações**: rota própria com seções âncora (Perfil, Aparência, Dados, Privacidade, Sessões). No mobile, entrada pela folha “Mais”; no desktop, pelo menu de conta. Reutiliza o tema da spec 003 e as páginas legais da spec 008.
- **Exportação CSV**: gerar no servidor, com cabeçalho em pt-BR, valores em reais (não centavos), data ISO e colunas de conta/categoria/tipo/descrição/valor. Respeitar os filtros ativos (período, conta, categoria, tipo, busca).
- **Exportação OFX**: gerar um OFX válido com as transações do recorte, mantendo `FITID` quando existir e um identificador estável quando não existir. Transferências precisam de tratamento explícito: exportar como débito/crédito ou documentar a limitação.
- **Download**: resposta como arquivo com nome previsível (`myfinance-2026-12.csv`), sem abrir nova aba; informar quantidade de linhas antes de gerar.
- **Exclusão de conta**: tela dedicada com resumo (contas, lançamentos, categorias, orçamentos, recorrências), recomendação de exportar, confirmação digitada e ação de servidor que apaga os dados do usuário e a conta de autenticação. A ordem e a atomicidade precisam ser definidas em uma função de banco; nenhuma linha de outro usuário pode ser afetada.
- **Sessões**: listar sessões quando a API do Supabase permitir; caso contrário, oferecer “Sair de todos os dispositivos” via sign-out global e documentar a limitação. A lista de sessões não é obrigatória para a primeira entrega.
- **Busca**: campo na lista que consulta descrição, nome da conta e nome da categoria. Usar `ilike` com escape de curingas para o volume atual; migrar para full-text/trigram se a spec 012 indicar necessidade. A busca preserva os demais filtros.
- **Filtros salvos**: tabela com `user_id`, `name`, `query` (string de parâmetros validada) e timestamps. Aplicar apenas parâmetros conhecidos do schema de filtros; rejeitar URLs externas. Limite razoável por usuário (ex.: 20) e nome único por usuário.
- **Privacidade**: a página de privacidade aponta para exportação e exclusão; a exclusão não exige contato com suporte.
- Depende da spec 002 para o modelo de arquivamento (a exclusão definitiva precisa conviver com contas arquivadas), da spec 003 para a navegação e da spec 008 para as páginas legais.

## Testing Decisions

- Bons testes verificam o conteúdo exportado: mesmas linhas do recorte, valores em reais, cabeçalho correto, escape de CSV e OFX válido.
- Testar exportação com filtros combinados, com transferências, com lançamentos previstos e com recorte vazio.
- Testar a validação de filtros salvos: parâmetros desconhecidos, query malformada, nome duplicado, limite por usuário.
- Testar a busca: descrição, conta, categoria, caixa/acentos, curingas (`%`, `_`) e resultado vazio.
- Testar o resumo de exclusão: contagens corretas e nenhuma referência a outro usuário.
- Prior art: `validation/filters` e `ofx/parse` já têm testes; a exportação OFX pode reutilizar o conhecimento do parser. A exclusão é verificada no banco com dois usuários, como já foi feito com RLS.
- Verificação manual: exportar um recorte, abrir o CSV e reimportar o OFX em uma conta de teste; criar e aplicar um filtro salvo; executar a exclusão em uma conta descartável e confirmar que o login deixa de existir.

## Out of Scope

- API pública ou integrações de terceiros.
- Exportação em PDF.
- Backup automático ou restauração.
- Compartilhamento de dados com outro usuário.
- Lista completa de sessões se a API do Supabase não expuser os dados necessários.
- Busca global em contas/categorias fora do contexto de lançamentos.

## Further Notes

- Exportar e apagar são obrigações de confiança, não “features extras”. Sem elas, o discurso de “seus dados são seus” não se sustenta.
- A exclusão precisa ser realmente definitiva e explicar isso; um período de carência pode ser considerado, mas deve ser explícito e não silencioso.
- Filtros salvos são a forma mais barata de dar poder a quem já usa o app há meses, sem construir um sistema de relatórios.
