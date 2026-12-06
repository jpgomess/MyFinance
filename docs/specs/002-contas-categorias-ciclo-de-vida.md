---
title: "002 — Contas e categorias: ciclo de vida seguro e detalhe"
labels: [ready-for-agent, spec]
priority: now
depends_on: []
status: implementada
issue: 8
---

## Problem Statement

Excluir uma conta apaga todos os lançamentos dela. O `PRODUCT.md` diz que contas com lançamentos não podem ser excluídas e o `BACKLOG.md` registra a decisão de bloquear a exclusão para evitar perda silenciosa de histórico, mas a ação chama a remoção dos lançamentos antes de remover a conta. A confirmação avisa, mas um clique ainda destrói meses de histórico.

Além disso, a tela de Contas é uma tabela sem detalhe: não há patrimônio líquido, ícone por tipo, evolução do saldo nem visão de fatura do cartão. Categorias também são só uma lista: não mostram uso, não podem ser mescladas e nascem com uma paleta que inclui violeta, cor que o `DESIGN.md` reserva para saldo acumulado.

## Solution

Tratar contas e categorias como entidades com ciclo de vida, não como linhas de tabela:

- Excluir vira **arquivar**. Arquivar preserva o histórico e remove a entidade das listas e seletores.
- Exclusão definitiva só é oferecida quando não há lançamentos, com confirmação explícita.
- Se a pessoa quiser remover uma conta/categoria com histórico, ela pode **mover os lançamentos** para outra conta/categoria antes de arquivar.
- Contas ganham uma página de detalhe com saldo hoje, evolução mensal, lançamentos filtrados e participação no patrimônio.
- O topo de Contas mostra o patrimônio líquido realizado.
- Cartão de crédito mostra “Fatura atual” (compras do mês) separada do saldo.
- Categorias mostram uso e total, permitem mesclar e usam uma paleta curada, sem violeta.

## User Stories

1. Como pessoa que gerencia finanças, quero arquivar uma conta em vez de excluí-la, para parar de usá-la sem perder o histórico.
2. Como pessoa que gerencia finanças, quero que arquivar uma conta preserve todos os lançamentos, para que saldos e relatórios antigos continuem corretos.
3. Como pessoa que gerencia finanças, quero ver contas arquivadas em uma seção separada, para consultar o histórico quando precisar.
4. Como pessoa que gerencia finanças, quero reativar uma conta arquivada, para voltar a usá-la sem recriar tudo.
5. Como pessoa que gerencia finanças, quero excluir definitivamente uma conta vazia, para limpar contas criadas por engano.
6. Como pessoa que gerencia finanças, quero ser impedida de excluir definitivamente uma conta com lançamentos, para não perder histórico por acidente.
7. Como pessoa que gerencia finanças, quero mover os lançamentos de uma conta para outra antes de arquivá-la, para consolidar contas sem perder dados.
8. Como pessoa que gerencia finanças, quero ver o patrimônio líquido no topo de Contas, para saber quanto tenho somando todas as contas.
9. Como pessoa que gerencia finanças, quero ver o patrimônio realizado separado do previsto, para não confundir saldo de hoje com projeção.
10. Como pessoa que gerencia finanças, quero abrir o detalhe de uma conta, para ver saldo, evolução mensal e lançamentos daquela conta.
11. Como pessoa que gerencia finanças, quero ver a participação de cada conta no patrimônio, para entender onde meu dinheiro está.
12. Como pessoa que gerencia finanças, quero um ícone por tipo de conta, para reconhecer conta corrente, poupança, cartão e investimento de relance.
13. Como pessoa que gerencia finanças, quero ver a fatura atual do cartão separada do saldo, para saber quanto devo no ciclo atual.
14. Como pessoa que gerencia finanças, quero ver as compras que compõem a fatura atual, para conferir a cobrança.
15. Como pessoa que gerencia finanças, quero arquivar uma categoria, para parar de usá-la sem quebrar lançamentos antigos.
16. Como pessoa que gerencia finanças, quero mesclar duas categorias, para corrigir duplicidades e consolidar relatórios.
17. Como pessoa que gerencia finanças, quero ver quantos lançamentos e qual total cada categoria tem, para decidir o que manter.
18. Como pessoa que gerencia finanças, quero que a paleta de categorias seja segura para daltonismo e coerente com o sistema visual, para ler os gráficos sem confundir cores.
19. Como pessoa que gerencia finanças, quero que o selo “Padrão” apareça só na edição, para não poluir a lista.
20. Como pessoa que gerencia finanças, quero que mover lançamentos valide conta/categoria de destino, para não criar transferências inválidas.
21. Como pessoa que gerencia finanças, quero uma confirmação clara com a contagem de lançamentos afetados ao mover ou arquivar, para saber o impacto antes de confirmar.
22. Como pessoa que gerencia finanças, quero que o saldo de ambas as contas seja recalculado após mover, para que os totais continuem corretos.

## Implementation Decisions

- **Seam principal**: o repositório de contas/categorias ganha operações explícitas `archive`, `restore`, `hardDelete` e `moveTransactions`, com validação pura antes da escrita. A UI não monta updates diretamente; chama essas operações. A atomicidade de “mover e arquivar” fica em uma função de banco (RPC) ou em uma transação equivalente, para não deixar estado parcial.
- **Schema**: adicionar `archived_at timestamptz null` em contas e categorias. Consultas padrão filtram `archived_at is null`; a seção “Arquivadas” consulta o complemento. Nenhuma linha é apagada ao arquivar.
- **Exclusão definitiva**: só permitida quando não existe lançamento referenciando a conta/categoria (como conta de origem ou destino de transferência). A FK `restrict` continua sendo a última barreira. A ação atual que apaga lançamentos é removida.
- **Mover lançamentos**: escolher origem e destino do mesmo tipo (conta para conta, categoria para categoria do mesmo tipo). Atualizar `account_id` e, quando houver transferência, `transfer_account_id`. Rejeitar destino que crie transferência para a mesma conta. Atualizar categoria só em lançamentos compatíveis com o tipo.
- **Detalhe da conta**: rota própria com cabeçalho (nome, tipo, saldo hoje, previsto), evolução mensal do saldo, lista dos lançamentos da conta com link para a lista filtrada e um card de participação no patrimônio.
- **Patrimônio**: soma dos saldos realizados de todas as contas ativas, no mesmo recorte de “hoje” da spec 001. Contas arquivadas ficam fora do patrimônio atual e aparecem no histórico.
- **Cartão**: “Fatura atual” é a soma das despesas realizadas da conta no mês corrente; “Saldo” continua sendo o saldo calculado. Fechamento e vencimento configuráveis ficam fora desta spec. A fatura é uma leitura derivada, não uma entidade nova.
- **Categorias**: a lista mostra uso (contagem), total realizado, participação e tipo. “Mesclar” escolhe uma categoria destino, move os lançamentos e arquiva a origem; a operação é idempotente e mostra o número de lançamentos movidos.
- **Paleta**: categorias passam a escolher cores de uma paleta curada (tokens nomeados), sem violeta e com contraste adequado nos temas claro e escuro. O formulário de categoria oferece a paleta, não um seletor livre. O violeta continua reservado ao saldo acumulado, se esse papel for mantido.
- **Selo “Padrão”**: removido da listagem; aparece apenas no formulário de edição, como informação.
- **Contagens e totais**: usar as agregações existentes sempre que possível; a tela não deve carregar todos os lançamentos só para contar uso.

## Testing Decisions

- Bons testes verificam o efeito observável: arquivar preserva lançamentos, excluir definitivamente é bloqueado com histórico, mover recalcula saldos e mesclar consolida totais.
- Testar a validação pura de mover/mesclar: mesmo destino, tipo incompatível, conta de origem igual à de destino em transferência, categoria de tipo diferente.
- Testar a invariante “nenhum lançamento desaparece ao arquivar ou mover”: a contagem total de lançamentos permanece igual, apenas o vínculo muda.
- Testar que o patrimônio líquido ignora contas arquivadas e usa o recorte realizado da spec 001.
- Testar que a fatura atual soma apenas despesas realizadas da conta no mês, sem transferências.
- Testar a paleta: todas as cores permitidas têm contraste mínimo nos dois temas e não colidem com o papel semântico de receita/despesa.
- Prior art: `transaction-rules` e `balances` já testam regras puras com cenários de transferência. Seguir o mesmo formato. A parte de banco (arquivar, mover) deve ser exercitada manualmente no Supabase local/remoto, como já foi feito em sessões anteriores com RLS.
- Verificação manual: arquivar uma conta da conta de demonstração, confirmar que os 96 lançamentos continuam existindo, que o dashboard não muda e que a conta some dos seletores.

## Out of Scope

- Sincronização bancária e conciliação automática.
- Ciclo de fatura com data de fechamento/vencimento e parcelamento.
- Transferir lançamentos entre usuários.
- Arquivamento automático por inatividade.
- Mudança no modelo de transferência de uma linha.

## Further Notes

- A spec 001 define o recorte de “saldo hoje”. Esta spec depende dessa semântica para o patrimônio e a fatura; se 001 ainda não estiver implementada, usar o mesmo helper em vez de duplicar a regra.
- O `BACKLOG.md` já registra a decisão de bloquear exclusão com histórico. A implementação atual divergiu; esta spec alinha o código à decisão, em vez de criar uma decisão nova.
- A exclusão definitiva de uma conta vazia continua sendo necessária para limpar erros de cadastro. O que não pode existir é o caminho que apaga histórico.

## Notas de implementação (2026-12-05)

- Migration `supabase/migrations/20261205090000_account_category_lifecycle.sql` adiciona `archived_at`, índices parciais, normaliza as cores existentes para a paleta curada e cria as RPCs `archive_account`, `restore_account`, `delete_account_permanently`, `move_account_transactions`, `archive_category`, `restore_category`, `delete_category_permanently` e `move_category_transactions`.
- Regras puras de mover/mesclar e de exclusão definitiva ficam em `src/lib/domain/lifecycle.ts`; evolução de saldo, fatura e uso por categoria em `src/lib/domain/account-detail.ts`; ambas com testes Vitest.
- O caminho antigo que apagava lançamentos antes da conta (`deleteTransactionsByAccount`) foi removido.
- A migration ainda precisa ser aplicada no projeto Supabase (`npx supabase db push`) e os tipos regenerados; até lá, as telas que chamam as RPCs dependem dessa aplicação para funcionar em produção.
- A paleta curada está em `src/lib/domain/category-palette.ts` e também é validada pelo schema Zod da categoria. O violeta `#8b5cf6` é convertido para marrom `#92400e` na migration e não é aceito em novos cadastros.
