import "server-only";

import type { Account, AccountType } from "@/lib/domain/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

type AccountRow = Tables<"accounts">;

function mapAccount(row: AccountRow): Account {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    type: row.type as AccountType,
    initialBalanceCents: row.initial_balance_cents,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listAccounts(userId: string): Promise<Account[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("accounts")
    .select("*")
    .eq("user_id", userId)
    .order("name", { ascending: true });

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

export async function deleteAccount(
  userId: string,
  accountId: string,
): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("accounts")
    .delete()
    .eq("user_id", userId)
    .eq("id", accountId);

  if (error) {
    throw error;
  }
}
