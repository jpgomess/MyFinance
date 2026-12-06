# ADR-0001 — Arquivar em vez de excluir contas e categorias

- **Status:** aceito
- **Data:** 2026-12-05
- **Contexto:** ciclo de vida de contas e categorias (spec 002 / Issue #8)

## Contexto

A ação de excluir uma conta apagava todos os lançamentos dela antes de remover a
conta. Um clique destruía meses de histórico, e o mesmo risco existia para
categorias. Ao mesmo tempo, a FK `on delete restrict` já impedia apagar uma
conta ou categoria referenciada por lançamentos — ou seja, o banco protegia o
histórico, mas a aplicação contornava essa proteção apagando os lançamentos
primeiro.

## Decisão

1. **Arquivar substitui excluir** para entidades com histórico. Contas e
   categorias ganham `archived_at timestamptz null`; as consultas padrão filtram
   `archived_at is null` e a seção “Arquivadas” consulta o complemento.
2. **Nada é apagado ao arquivar.** Lançamentos continuam apontando para a conta
   ou categoria arquivada; saldos, relatórios e nomes históricos permanecem
   corretos.
3. **Exclusão definitiva só sem lançamentos.** A UI oferece a ação apenas quando
   a contagem é zero e a RPC repete a checagem. A FK `restrict` continua como
   última barreira.
4. **Mover e arquivar é atômico.** As operações `archive_account` e
   `archive_category` recebem um destino opcional e executam mover os
   lançamentos + arquivar na mesma transação do Postgres, via RPC. O mesmo vale
   para mesclar categorias.
5. **Mover valida o destino no banco.** Conta de destino precisa estar ativa,
   ser diferente da origem e não criar transferência para a mesma conta.
   Categoria de destino precisa estar ativa e ter o mesmo tipo da origem.

## Consequências

- A aplicação deixa de ter o caminho que apagava lançamentos ao excluir conta.
- O histórico fica recuperável: reativar devolve a entidade às listas e
  seletores sem recriar nada.
- Operações de escrita exigem migration com RPCs; não são apenas updates do
  cliente Supabase.
- Contagens e totais precisam considerar entidades arquivadas ao exibir nomes
  históricos, mas ignorá-las em seletores, patrimônio atual e agregações de
  entidades ativas.
