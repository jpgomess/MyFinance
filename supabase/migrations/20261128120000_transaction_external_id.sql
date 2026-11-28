-- Identificador da transação no extrato bancário (FITID do OFX).
-- Lançamentos manuais permanecem com external_id nulo.

alter table public.transactions
  add column external_id text;

comment on column public.transactions.external_id is
  'Identificador único da transação no extrato de origem (FITID do OFX). Nulo em lançamentos manuais.';

alter table public.transactions
  add constraint transactions_external_id_check check (
    external_id is null
    or char_length(btrim(external_id)) between 1 and 255
  );

-- No Postgres, vários NULLs não conflitam em um índice único. Assim, os
-- lançamentos manuais continuam livres e a mesma transação do banco não é
-- importada duas vezes para a mesma conta.
create unique index transactions_user_account_external_id_key
  on public.transactions (user_id, account_id, external_id);
