-- MyFinance — ciclo de vida de contas e categorias
--
-- Arquivar substitui a exclusão destrutiva: a entidade sai das listas e
-- seletores, mas os lançamentos e o histórico continuam intactos. A exclusão
-- definitiva permanece apenas para entidades sem lançamentos.
--
-- As operações que combinam mover lançamentos e arquivar precisam ser atômicas;
-- por isso vivem em funções no banco e não em múltiplas chamadas do app.

-- ---------------------------------------------------------------------------
-- Schema
-- ---------------------------------------------------------------------------

alter table public.accounts
  add column archived_at timestamptz null;

alter table public.categories
  add column archived_at timestamptz null;

comment on column public.accounts.archived_at is
  'Quando preenchido, a conta está arquivada: fora das listas, seletores e do patrimônio atual, mas com todo o histórico preservado.';
comment on column public.categories.archived_at is
  'Quando preenchido, a categoria está arquivada: fora das listas e seletores, mas com todo o histórico preservado.';

create index accounts_user_id_active_idx
  on public.accounts (user_id)
  where archived_at is null;

create index categories_user_id_active_idx
  on public.categories (user_id)
  where archived_at is null;

-- ---------------------------------------------------------------------------
-- Paleta curada de categorias
--
-- O violeta é reservado ao saldo acumulado no sistema visual. Categorias
-- existentes são normalizadas para a paleta aceita pelo formulário.
-- ---------------------------------------------------------------------------

update public.categories
set color = case lower(color)
  when '#8b5cf6' then '#b45309' -- violeta -> marrom
  when '#eab308' then '#d97706' -- amarelo -> âmbar
  when '#ef4444' then '#dc2626' -- vermelho 500 -> vermelho 600
  when '#3b82f6' then '#2563eb' -- azul 500 -> azul 600
  when '#ec4899' then '#db2777' -- rosa 500 -> rosa 600
  when '#14b8a6' then '#0d9488' -- teal 500 -> teal 600
  when '#f97316' then '#ea580c' -- laranja 500 -> laranja 600
  when '#71717a' then '#0891b2' -- zinco -> ciano
  else '#64748b'
end
where lower(color) not in (
  '#0d9488', '#16a34a', '#2563eb', '#0891b2', '#d97706',
  '#ea580c', '#dc2626', '#db2777', '#b45309', '#64748b'
);

-- Novas categorias padrão também nascem dentro da paleta.
create or replace function public.seed_default_categories()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.categories (user_id, name, type, color, is_default)
  values
    (new.id, 'Salário', 'income', '#16a34a', true),
    (new.id, 'Freelance', 'income', '#0d9488', true),
    (new.id, 'Investimentos', 'income', '#2563eb', true),
    (new.id, 'Outras receitas', 'income', '#64748b', true),
    (new.id, 'Alimentação', 'expense', '#ea580c', true),
    (new.id, 'Moradia', 'expense', '#b45309', true),
    (new.id, 'Transporte', 'expense', '#d97706', true),
    (new.id, 'Saúde', 'expense', '#dc2626', true),
    (new.id, 'Educação', 'expense', '#2563eb', true),
    (new.id, 'Lazer', 'expense', '#db2777', true),
    (new.id, 'Compras', 'expense', '#0d9488', true),
    (new.id, 'Contas e serviços', 'expense', '#64748b', true),
    (new.id, 'Outras despesas', 'expense', '#0891b2', true)
  on conflict do nothing;

  return new;
end;
$$;

comment on function public.seed_default_categories() is
  'Cria o conjunto inicial de categorias ao inserir um usuário em auth.users.';

-- ---------------------------------------------------------------------------
-- Movimentação de lançamentos entre contas
-- ---------------------------------------------------------------------------

create or replace function public.move_account_transactions(
  p_source_account_id uuid,
  p_target_account_id uuid
)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_moved integer := 0;
begin
  if v_user_id is null then
    raise exception 'É necessário estar autenticado.'
      using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.accounts
    where id = p_source_account_id
      and user_id = v_user_id
  ) then
    raise exception 'Conta de origem não encontrada.'
      using errcode = 'P0002';
  end if;

  if p_target_account_id = p_source_account_id then
    raise exception 'Escolha uma conta de destino diferente da origem.'
      using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.accounts
    where id = p_target_account_id
      and user_id = v_user_id
      and archived_at is null
  ) then
    raise exception 'A conta de destino precisa estar ativa e pertencer ao usuário.'
      using errcode = '22023';
  end if;

  -- Mover um dos lados de uma transferência entre as próprias contas faria a
  -- transferência apontar para a mesma conta, o que o schema proíbe.
  if exists (
    select 1
    from public.transactions
    where user_id = v_user_id
      and type = 'transfer'
      and (
        (account_id = p_source_account_id and transfer_account_id = p_target_account_id)
        or (account_id = p_target_account_id and transfer_account_id = p_source_account_id)
      )
  ) then
    raise exception 'Há transferências entre as duas contas; mova esses lançamentos separadamente antes.'
      using errcode = '23514';
  end if;

  select count(*)
  into v_moved
  from public.transactions
  where user_id = v_user_id
    and (
      account_id = p_source_account_id
      or transfer_account_id = p_source_account_id
    );

  update public.transactions
  set account_id = p_target_account_id
  where user_id = v_user_id
    and account_id = p_source_account_id;

  update public.transactions
  set transfer_account_id = p_target_account_id
  where user_id = v_user_id
    and transfer_account_id = p_source_account_id;

  return v_moved;
end;
$$;

comment on function public.move_account_transactions(uuid, uuid) is
  'Move todos os lançamentos de uma conta para outra, preservando transferências e validando o destino.';

-- ---------------------------------------------------------------------------
-- Ciclo de vida das contas
-- ---------------------------------------------------------------------------

create or replace function public.archive_account(
  p_account_id uuid,
  p_move_to_account_id uuid default null
)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_moved integer := 0;
begin
  -- Arquivar é idempotente: repetir a operação não move lançamentos de novo.
  if exists (
    select 1
    from public.accounts
    where id = p_account_id
      and user_id = v_user_id
      and archived_at is not null
  ) then
    return 0;
  end if;

  if not exists (
    select 1
    from public.accounts
    where id = p_account_id
      and user_id = v_user_id
      and archived_at is null
  ) then
    raise exception 'Conta não encontrada.'
      using errcode = 'P0002';
  end if;

  if p_move_to_account_id is not null then
    v_moved := public.move_account_transactions(
      p_account_id,
      p_move_to_account_id
    );
  end if;

  update public.accounts
  set archived_at = now()
  where id = p_account_id
    and user_id = v_user_id;

  return v_moved;
end;
$$;

comment on function public.archive_account(uuid, uuid) is
  'Arquiva uma conta e, opcionalmente, move seus lançamentos para outra conta na mesma transação.';

create or replace function public.restore_account(p_account_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.accounts
  set archived_at = null
  where id = p_account_id
    and user_id = (select auth.uid())
    and archived_at is not null;

  if not found then
    raise exception 'Conta arquivada não encontrada.'
      using errcode = 'P0002';
  end if;
end;
$$;

comment on function public.restore_account(uuid) is
  'Reativa uma conta arquivada, devolvendo-a às listas e seletores.';

create or replace function public.delete_account_permanently(p_account_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
begin
  if not exists (
    select 1
    from public.accounts
    where id = p_account_id
      and user_id = v_user_id
  ) then
    raise exception 'Conta não encontrada.'
      using errcode = 'P0002';
  end if;

  if exists (
    select 1
    from public.transactions
    where user_id = v_user_id
      and (
        account_id = p_account_id
        or transfer_account_id = p_account_id
      )
  ) then
    raise exception 'Não é possível excluir uma conta com lançamentos. Arquive-a para preservar o histórico.'
      using errcode = '23503';
  end if;

  delete from public.accounts
  where id = p_account_id
    and user_id = v_user_id;
end;
$$;

comment on function public.delete_account_permanently(uuid) is
  'Exclui definitivamente uma conta apenas quando ela não possui lançamentos.';

-- ---------------------------------------------------------------------------
-- Movimentação e mesclagem de categorias
-- ---------------------------------------------------------------------------

create or replace function public.move_category_transactions(
  p_source_category_id uuid,
  p_target_category_id uuid
)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_source_type text;
  v_target_type text;
  v_moved integer := 0;
begin
  if v_user_id is null then
    raise exception 'É necessário estar autenticado.'
      using errcode = '42501';
  end if;

  select type
  into v_source_type
  from public.categories
  where id = p_source_category_id
    and user_id = v_user_id;

  if v_source_type is null then
    raise exception 'Categoria de origem não encontrada.'
      using errcode = 'P0002';
  end if;

  if p_target_category_id = p_source_category_id then
    raise exception 'Escolha uma categoria de destino diferente da origem.'
      using errcode = '22023';
  end if;

  select type
  into v_target_type
  from public.categories
  where id = p_target_category_id
    and user_id = v_user_id
    and archived_at is null;

  if v_target_type is null then
    raise exception 'A categoria de destino precisa estar ativa e pertencer ao usuário.'
      using errcode = '22023';
  end if;

  if v_target_type <> v_source_type then
    raise exception 'A categoria de destino precisa ter o mesmo tipo da origem.'
      using errcode = '23514';
  end if;

  select count(*)
  into v_moved
  from public.transactions
  where user_id = v_user_id
    and category_id = p_source_category_id;

  update public.transactions
  set category_id = p_target_category_id
  where user_id = v_user_id
    and category_id = p_source_category_id;

  return v_moved;
end;
$$;

comment on function public.move_category_transactions(uuid, uuid) is
  'Move os lançamentos de uma categoria para outra do mesmo tipo.';

create or replace function public.archive_category(
  p_category_id uuid,
  p_merge_into_category_id uuid default null
)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_moved integer := 0;
begin
  -- Mesclar/arquivar é idempotente: repetir não move lançamentos de novo.
  if exists (
    select 1
    from public.categories
    where id = p_category_id
      and user_id = v_user_id
      and archived_at is not null
  ) then
    return 0;
  end if;

  if not exists (
    select 1
    from public.categories
    where id = p_category_id
      and user_id = v_user_id
      and archived_at is null
  ) then
    raise exception 'Categoria não encontrada.'
      using errcode = 'P0002';
  end if;

  if p_merge_into_category_id is not null then
    v_moved := public.move_category_transactions(
      p_category_id,
      p_merge_into_category_id
    );
  end if;

  update public.categories
  set archived_at = now()
  where id = p_category_id
    and user_id = v_user_id;

  return v_moved;
end;
$$;

comment on function public.archive_category(uuid, uuid) is
  'Arquiva uma categoria e, opcionalmente, mescla seus lançamentos em outra categoria na mesma transação.';

create or replace function public.restore_category(p_category_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.categories
  set archived_at = null
  where id = p_category_id
    and user_id = (select auth.uid())
    and archived_at is not null;

  if not found then
    raise exception 'Categoria arquivada não encontrada.'
      using errcode = 'P0002';
  end if;
end;
$$;

comment on function public.restore_category(uuid) is
  'Reativa uma categoria arquivada, devolvendo-a às listas e seletores.';

create or replace function public.delete_category_permanently(p_category_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
begin
  if not exists (
    select 1
    from public.categories
    where id = p_category_id
      and user_id = v_user_id
  ) then
    raise exception 'Categoria não encontrada.'
      using errcode = 'P0002';
  end if;

  if exists (
    select 1
    from public.transactions
    where user_id = v_user_id
      and category_id = p_category_id
  ) then
    raise exception 'Não é possível excluir uma categoria com lançamentos. Arquive-a para preservar o histórico.'
      using errcode = '23503';
  end if;

  delete from public.categories
  where id = p_category_id
    and user_id = v_user_id;
end;
$$;

comment on function public.delete_category_permanently(uuid) is
  'Exclui definitivamente uma categoria apenas quando ela não possui lançamentos.';

-- ---------------------------------------------------------------------------
-- Permissões
-- ---------------------------------------------------------------------------

revoke all on function public.move_account_transactions(uuid, uuid) from public, anon;
revoke all on function public.archive_account(uuid, uuid) from public, anon;
revoke all on function public.restore_account(uuid) from public, anon;
revoke all on function public.delete_account_permanently(uuid) from public, anon;
revoke all on function public.move_category_transactions(uuid, uuid) from public, anon;
revoke all on function public.archive_category(uuid, uuid) from public, anon;
revoke all on function public.restore_category(uuid) from public, anon;
revoke all on function public.delete_category_permanently(uuid) from public, anon;

grant execute on function public.move_account_transactions(uuid, uuid) to authenticated;
grant execute on function public.archive_account(uuid, uuid) to authenticated;
grant execute on function public.restore_account(uuid) to authenticated;
grant execute on function public.delete_account_permanently(uuid) to authenticated;
grant execute on function public.move_category_transactions(uuid, uuid) to authenticated;
grant execute on function public.archive_category(uuid, uuid) to authenticated;
grant execute on function public.restore_category(uuid) to authenticated;
grant execute on function public.delete_category_permanently(uuid) to authenticated;
