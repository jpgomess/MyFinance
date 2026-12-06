import "server-only";

import type { Account, AccountType } from "@/lib/domain/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

type AccountRow = Tables<"accounts">;

export type ArchivedFilter = "active" | "archived" | "all";

function mapAccount(row: AccountRow): Account {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    type: row.type as AccountType,
    initialBalanceCents: row.initial_balance_cents,
    archivedAt: row.archived_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listAccounts(
  userId: string,
  options: { archived?: ArchivedFilter } = {},
): Promise<Account[]> {
  const supabase = await createSupabaseServerClient();
  let query = supabase.from("accounts").select("*").eq("user_id", userId);

  if ((options.archived ?? "active") === "active") {
    query = query.is("archived_at", null);
  } else if (options.archived === "archived") {
    query = query.not("archived_at", "is", null);
  }

  const { data, error } = await query.order("name", { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []).map(mapAccount);
}

export async function getAccount(
  userId: string,
  accountId: string,
): Promise<Account | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("accounts")
    .select("*")
    .eq("user_id", userId)
    .eq("id", accountId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapAccount(data) : null;
}

export async function countAccountTransactions(
  userId: string,
  accountId: string,
): Promise<number> {
  const supabase = await createSupabaseServerClient();
  const { count, error } = await supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .or(`account_id.eq.${accountId},transfer_account_id.eq.${accountId}`);

  if (error) {
    throw error;
  }

  return count ?? 0;
}

export async function createAccount(
  userId: string,
  input: {
    name: string;
    type: AccountType;
    initialBalanceCents: number;
  },
): Promise<Account> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("accounts")
    .insert({
      user_id: userId,
      name: input.name,
      type: input.type,
      initial_balance_cents: input.initialBalanceCents,
    })
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return mapAccount(data);
}

export async function updateAccount(
  userId: string,
  accountId: string,
  input: {
    name: string;
    type: AccountType;
    initialBalanceCents: number;
  },
): Promise<Account> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("accounts")
    .update({
      name: input.name,
      type: input.type,
      initial_balance_cents: input.initialBalanceCents,
    })
    .eq("user_id", userId)
    .eq("id", accountId)
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return mapAccount(data);
}

/**
 * Arquiva uma conta, opcionalmente movendo seus lançamentos para outra conta.
 * A RPC valida o destino e executa as duas escritas na mesma transação.
 */
export async function archiveAccount(
  accountId: string,
  moveToAccountId: string | null = null,
): Promise<number> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc(
    "archive_account",
    moveToAccountId
      ? { p_account_id: accountId, p_move_to_account_id: moveToAccountId }
      : { p_account_id: accountId },
  );

  if (error) {
    throw error;
  }

  return data ?? 0;
}

export async function restoreAccount(accountId: string): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("restore_account", {
    p_account_id: accountId,
  });

  if (error) {
    throw error;
  }
}

/** Exclui definitivamente uma conta sem lançamentos. */
export async function deleteAccount(accountId: string): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("delete_account_permanently", {
    p_account_id: accountId,
  });

  if (error) {
    throw error;
  }
}

export async function moveAccountTransactions(
  sourceAccountId: string,
  targetAccountId: string,
): Promise<number> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("move_account_transactions", {
    p_source_account_id: sourceAccountId,
    p_target_account_id: targetAccountId,
  });

  if (error) {
    throw error;
  }

  return data ?? 0;
}
