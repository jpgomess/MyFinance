-- MyFinance — schema inicial do MVP
-- Valores monetários são sempre inteiros em centavos (bigint).

-- ---------------------------------------------------------------------------
-- Funções auxiliares
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

comment on function public.set_updated_at() is
  'Atualiza updated_at a cada alteração da linha.';

-- Garante que a categoria usada no lançamento pertence ao usuário e tem o
-- mesmo tipo (receita/despesa). A FK composta já garante o dono.
create or replace function public.validate_transaction_category()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.category_id is not null then
    if not exists (
      select 1
      from public.categories c
      where c.id = new.category_id
        and c.user_id = new.user_id
        and c.type = new.type
    ) then
      raise exception
        'A categoria deve pertencer ao usuário e corresponder ao tipo do lançamento.'
        using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

comment on function public.validate_transaction_category() is
  'Impede categoria de outro usuário ou de tipo incompatível com o lançamento.';

-- ---------------------------------------------------------------------------
-- Contas
-- ---------------------------------------------------------------------------

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  type text not null,
  initial_balance_cents bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint accounts_name_not_blank check (char_length(btrim(name)) between 1 and 80),
  constraint accounts_type_check check (
    type in ('checking', 'savings', 'cash', 'credit_card', 'investment', 'other')
  ),
  constraint accounts_id_user_id_key unique (id, user_id)
);

comment on table public.accounts is
  'Contas financeiras do usuário. O saldo atual é calculado a partir do saldo inicial e dos lançamentos.';
comment on column public.accounts.initial_balance_cents is
  'Saldo inicial em centavos. Pode ser negativo (ex.: cartão de crédito).';

create index accounts_user_id_idx on public.accounts (user_id);

create trigger accounts_set_updated_at
before update on public.accounts
for each row execute function public.set_updated_at();

alter table public.accounts enable row level security;

create policy "accounts_select_own"
on public.accounts for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "accounts_insert_own"
on public.accounts for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "accounts_update_own"
on public.accounts for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "accounts_delete_own"
on public.accounts for delete
to authenticated
using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Categorias
-- ---------------------------------------------------------------------------

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  type text not null,
  color text not null default '#64748b',
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_name_not_blank check (char_length(btrim(name)) between 1 and 60),
  constraint categories_type_check check (type in ('income', 'expense')),
  constraint categories_color_check check (color ~ '^#[0-9a-fA-F]{6}$'),
  constraint categories_id_user_id_key unique (id, user_id)
);

comment on table public.categories is
  'Categorias de receita ou despesa do usuário. Transferências não usam categoria.';
comment on column public.categories.is_default is
  'Indica categoria criada automaticamente no cadastro. Pode ser editada ou excluída se não estiver em uso.';

create unique index categories_user_id_type_name_lower_idx
  on public.categories (user_id, type, lower(name));

create index categories_user_id_idx on public.categories (user_id);

create trigger categories_set_updated_at
before update on public.categories
for each row execute function public.set_updated_at();

alter table public.categories enable row level security;

create policy "categories_select_own"
on public.categories for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "categories_insert_own"
on public.categories for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "categories_update_own"
on public.categories for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "categories_delete_own"
on public.categories for delete
to authenticated
using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Lançamentos
-- ---------------------------------------------------------------------------

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  account_id uuid not null,
  transfer_account_id uuid,
  category_id uuid,
  type text not null,
  amount_cents bigint not null,
  description text not null,
  date date not null,
  source text not null default 'manual',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint transactions_amount_positive check (amount_cents > 0),
  constraint transactions_description_not_blank check (
    char_length(btrim(description)) between 1 and 200
  ),
  constraint transactions_type_check check (
    type in ('income', 'expense', 'transfer')
  ),
  constraint transactions_source_check check (source in ('manual', 'import')),
  constraint transactions_transfer_rules check (
    (
      type = 'transfer'
      and category_id is null
      and transfer_account_id is not null
      and transfer_account_id <> account_id
    )
    or
    (
      type in ('income', 'expense')
      and category_id is not null
      and transfer_account_id is null
    )
  ),
  constraint transactions_account_fk
    foreign key (account_id, user_id)
    references public.accounts (id, user_id)
    on delete restrict
    deferrable initially deferred,
  constraint transactions_transfer_account_fk
    foreign key (transfer_account_id, user_id)
    references public.accounts (id, user_id)
    on delete restrict
    deferrable initially deferred,
  constraint transactions_category_fk
    foreign key (category_id, user_id)
    references public.categories (id, user_id)
    on delete restrict
    deferrable initially deferred
);

comment on table public.transactions is
  'Lançamentos manuais ou importados. Transferência é uma única linha entre account_id (origem) e transfer_account_id (destino).';
comment on column public.transactions.source is
  'Origem do lançamento. Valores futuros de importação usam source = import.';
comment on column public.transactions.amount_cents is
  'Valor sempre positivo em centavos. O sinal é derivado do tipo.';

create index transactions_user_id_date_idx
  on public.transactions (user_id, date desc);
create index transactions_account_id_idx on public.transactions (account_id);
create index transactions_transfer_account_id_idx on public.transactions (transfer_account_id);
create index transactions_category_id_idx on public.transactions (category_id);

create trigger transactions_set_updated_at
before update on public.transactions
for each row execute function public.set_updated_at();

create trigger transactions_validate_category
before insert or update on public.transactions
for each row execute function public.validate_transaction_category();

-- O tipo de uma categoria só pode mudar enquanto ela não tiver lançamentos.
create or replace function public.prevent_category_type_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.type <> old.type and exists (
    select 1
    from public.transactions t
    where t.category_id = old.id
  ) then
    raise exception
      'O tipo da categoria não pode ser alterado enquanto houver lançamentos vinculados.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

comment on function public.prevent_category_type_change() is
  'Impede mudar o tipo de uma categoria em uso.';

create trigger categories_prevent_type_change
before update of type on public.categories
for each row execute function public.prevent_category_type_change();

alter table public.transactions enable row level security;

create policy "transactions_select_own"
on public.transactions for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "transactions_insert_own"
on public.transactions for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "transactions_update_own"
on public.transactions for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "transactions_delete_own"
on public.transactions for delete
to authenticated
using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Permissões
-- ---------------------------------------------------------------------------

-- O acesso é concedido apenas ao papel authenticated. O anon não precisa e não
-- deve alcançar estas tabelas; o RLS continua sendo a barreira final.
revoke all on table public.accounts from anon;
revoke all on table public.categories from anon;
revoke all on table public.transactions from anon;

grant select, insert, update, delete on table public.accounts to authenticated;
grant select, insert, update, delete on table public.categories to authenticated;
grant select, insert, update, delete on table public.transactions to authenticated;

-- ---------------------------------------------------------------------------
-- Categorias padrão no primeiro acesso
-- ---------------------------------------------------------------------------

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
    (new.id, 'Alimentação', 'expense', '#f97316', true),
    (new.id, 'Moradia', 'expense', '#8b5cf6', true),
    (new.id, 'Transporte', 'expense', '#eab308', true),
    (new.id, 'Saúde', 'expense', '#ef4444', true),
    (new.id, 'Educação', 'expense', '#3b82f6', true),
    (new.id, 'Lazer', 'expense', '#ec4899', true),
    (new.id, 'Compras', 'expense', '#14b8a6', true),
    (new.id, 'Contas e serviços', 'expense', '#64748b', true),
    (new.id, 'Outras despesas', 'expense', '#71717a', true)
  on conflict do nothing;

  return new;
end;
$$;

comment on function public.seed_default_categories() is
  'Cria o conjunto inicial de categorias ao inserir um usuário em auth.users.';

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.seed_default_categories();
