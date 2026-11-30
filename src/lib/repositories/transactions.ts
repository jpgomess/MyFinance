import "server-only";

import type { AnalyticsTransaction } from "@/lib/domain/analytics";
import type { ImportRowType } from "@/lib/domain/import";
import type {
  Account,
  Category,
  Transaction,
  TransactionSource,
  TransactionType,
  TransactionWithRelations,
} from "@/lib/domain/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

import { listAccounts } from "./accounts";
import { listCategories } from "./categories";

type TransactionRow = Tables<"transactions">;

export type TransactionFilters = {
  from?: string;
  to?: string;
  accountId?: string;
  categoryId?: string;
  description?: string;
  type?: string;
  page?: number;
  pageSize?: number;
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortDir?: "asc" | "desc";
};

const DEFAULT_LIMIT = 200;

function mapTransaction(row: TransactionRow): Transaction {
  return {
    id: row.id,
    userId: row.user_id,
    accountId: row.account_id,
    transferAccountId: row.transfer_account_id,
    categoryId: row.category_id,
    type: row.type as TransactionType,
    amountCents: row.amount_cents,
    description: row.description,
    date: row.date,
    source: row.source as TransactionSource,
    externalId: row.external_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function enrichTransaction(
  transaction: Transaction,
  accounts: Map<string, Account>,
  categories: Map<string, Category>,
): TransactionWithRelations {
  const account = accounts.get(transaction.accountId);
  const transferAccount = transaction.transferAccountId
    ? accounts.get(transaction.transferAccountId)
    : null;
  const category = transaction.categoryId
    ? categories.get(transaction.categoryId)
    : null;

  return {
    ...transaction,
    account: {
      id: transaction.accountId,
      name: account?.name ?? "Conta",
    },
    transferAccount: transferAccount
      ? { id: transferAccount.id, name: transferAccount.name }
      : null,
    category: category
      ? {
          id: category.id,
          name: category.name,
          color: category.color,
          type: category.type,
        }
      : null,
  };
}

/**
 * Busca todos os lançamentos do período em páginas de 1.000 (limite do
 * PostgREST) para cálculos de saldo e dashboard sem truncar dados.
 */
export async function listAllTransactions(
  userId: string,
  filters: Pick<TransactionFilters, "from" | "to"> = {},
): Promise<Transaction[]> {
  const supabase = await createSupabaseServerClient();
  const pageSize = 1000;
  const rows: TransactionRow[] = [];

  for (let offset = 0; ; offset += pageSize) {
    let pageQuery = supabase
      .from("transactions")
      .select("*")
      .eq("user_id", userId)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (filters.from) {
      pageQuery = pageQuery.gte("date", filters.from);
    }

    if (filters.to) {
      pageQuery = pageQuery.lte("date", filters.to);
    }

    const { data, error } = await pageQuery;

    if (error) {
      throw error;
    }

    if (!data || data.length === 0) {
      break;
    }

    rows.push(...data);

    if (data.length < pageSize) {
      break;
    }
  }

  return rows.map(mapTransaction);
}

/**
 * Leitura enxuta para as análises do dashboard: apenas as colunas necessárias,
 * paginadas em blocos de 1.000. Transferências são retornadas (para que a
 * página possa ignorá-las explicitamente), mas nunca entram nos totais.
 */
export async function listTransactionsForAnalytics(
  userId: string,
  filters: { from?: string; to?: string; accountId?: string } = {},
): Promise<AnalyticsTransaction[]> {
  const supabase = await createSupabaseServerClient();
  const pageSize = 1000;
  const rows: AnalyticsTransaction[] = [];

  for (let offset = 0; ; offset += pageSize) {
    let pageQuery = supabase
      .from("transactions")
      .select("id,date,type,amount_cents,category_id,account_id,description")
      .eq("user_id", userId)
      .order("date", { ascending: true })
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (filters.from) {
      pageQuery = pageQuery.gte("date", filters.from);
    }

    if (filters.to) {
      pageQuery = pageQuery.lte("date", filters.to);
    }

    if (filters.accountId) {
      pageQuery = pageQuery.eq("account_id", filters.accountId);
    }

    const { data, error } = await pageQuery;

    if (error) {
      throw error;
    }

    if (!data || data.length === 0) {
      break;
    }

    rows.push(
      ...data.map((row) => ({
        id: row.id,
        date: row.date,
        type: row.type as TransactionType,
        amountCents: row.amount_cents,
        categoryId: row.category_id,
        accountId: row.account_id,
        description: row.description,
      })),
    );

    if (data.length < pageSize) {
      break;
    }
  }

  return rows;
}

export async function listTransactions(
  userId: string,
  filters: TransactionFilters = {},
): Promise<TransactionWithRelations[]> {
  const supabase = await createSupabaseServerClient();
  let query = supabase.from("transactions").select("*").eq("user_id", userId);

  if (filters.from) {
    query = query.gte("date", filters.from);
  }

  if (filters.to) {
    query = query.lte("date", filters.to);
  }

  if (filters.accountId) {
    query = query.or(
      `account_id.eq.${filters.accountId},transfer_account_id.eq.${filters.accountId}`,
    );
  }

  if (filters.categoryId) {
    query = query.eq("category_id", filters.categoryId);
  }

  if (filters.description) {
    query = query.ilike("description", `%${filters.description}%`);
  }

  if (filters.type) {
    query = query.eq("type", filters.type);
  }

  const pageSize = Math.min(
    Math.max(filters.pageSize ?? filters.limit ?? DEFAULT_LIMIT, 1),
    MAX_PAGE_SIZE,
  );
  const page =
    filters.page && filters.page > 0
      ? filters.page
      : filters.offset
        ? Math.floor(filters.offset / pageSize) + 1
        : 1;
  const offset = (page - 1) * pageSize;

  const sortBy = filters.sortBy ?? "date";
  const sortDir = filters.sortDir ?? "desc";
  const ascending = sortDir === "asc";

  const [accounts, categories] = await Promise.all([
    listAccounts(userId),
    listCategories(userId),
  ]);
  const accountMap = new Map(accounts.map((account) => [account.id, account]));
  const categoryMap = new Map(
    categories.map((category) => [category.id, category]),
  );

  // Related (account/category name) sorting is done in memory to avoid
  // relying on PostgREST embedded ordering.
  if (sortBy === "account" || sortBy === "category") {
    const { data, error } = await query
      .order("date", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id", { ascending: true });

    if (error) {
      throw error;
    }

    const enriched = (data ?? []).map((row) =>
      enrichTransaction(mapTransaction(row), accountMap, categoryMap),
    );

    enriched.sort((a, b) => {
      const left =
        sortBy === "account" ? a.account.name : (a.category?.name ?? "");
      const right =
        sortBy === "account" ? b.account.name : (b.category?.name ?? "");
      const cmp = left.localeCompare(right, "pt-BR", { sensitivity: "base" });
      return ascending ? cmp : -cmp;
    });

    return enriched.slice(offset, offset + pageSize);
  }

  // Direct column sorting in the database.
  let orderedQuery = query;
  if (sortBy === "description") {
    orderedQuery = orderedQuery.order("description", { ascending });
  } else if (sortBy === "type") {
    orderedQuery = orderedQuery.order("type", { ascending });
  } else if (sortBy === "amount") {
    orderedQuery = orderedQuery.order("amount_cents", { ascending });
  } else {
    orderedQuery = orderedQuery.order("date", { ascending });
  }
  // Stable tie-breakers.
  orderedQuery = orderedQuery
    .order("created_at", { ascending: false })
    .order("id", { ascending: true });

  const { data, error } = await orderedQuery.range(
    offset,
    offset + pageSize - 1,
  );

  if (error) {
    throw error;
  }

  return (data ?? []).map((row) =>
    enrichTransaction(mapTransaction(row), accountMap, categoryMap),
  );
}

const MAX_PAGE_SIZE = 200;

export async function countTransactions(
  userId: string,
  filters: Omit<
    TransactionFilters,
    "page" | "pageSize" | "limit" | "offset"
  > = {},
): Promise<number> {
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);

  if (filters.from) {
    query = query.gte("date", filters.from);
  }

  if (filters.to) {
    query = query.lte("date", filters.to);
  }

  if (filters.accountId) {
    query = query.or(
      `account_id.eq.${filters.accountId},transfer_account_id.eq.${filters.accountId}`,
    );
  }

  if (filters.categoryId) {
    query = query.eq("category_id", filters.categoryId);
  }

  if (filters.description) {
    query = query.ilike("description", `%${filters.description}%`);
  }

  if (filters.type) {
    query = query.eq("type", filters.type);
  }

  const { count, error } = await query;

  if (error) {
    throw error;
  }

  return count ?? 0;
}

export async function getTransaction(
  userId: string,
  transactionId: string,
): Promise<Transaction | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("transactions")
    .select("*")
    .eq("user_id", userId)
    .eq("id", transactionId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapTransaction(data) : null;
}

export async function createTransaction(
  userId: string,
  input: {
    description: string;
    amountCents: number;
    date: string;
    type: TransactionType;
    accountId: string;
    categoryId: string | null;
    transferAccountId: string | null;
  },
): Promise<Transaction> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("transactions")
    .insert({
      user_id: userId,
      description: input.description,
      amount_cents: input.amountCents,
      date: input.date,
      type: input.type,
      account_id: input.accountId,
      category_id: input.categoryId,
      transfer_account_id: input.transferAccountId,
      source: "manual",
    })
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return mapTransaction(data);
}

export async function updateTransaction(
  userId: string,
  transactionId: string,
  input: {
    description: string;
    amountCents: number;
    date: string;
    type: TransactionType;
    accountId: string;
    categoryId: string | null;
    transferAccountId: string | null;
  },
): Promise<Transaction> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("transactions")
    .update({
      description: input.description,
      amount_cents: input.amountCents,
      date: input.date,
      type: input.type,
      account_id: input.accountId,
      category_id: input.categoryId,
      transfer_account_id: input.transferAccountId,
    })
    .eq("user_id", userId)
    .eq("id", transactionId)
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return mapTransaction(data);
}

/** Identificadores já usados na conta, para evitar reimportar o mesmo extrato. */
export async function listImportedExternalIds(
  userId: string,
  accountId: string,
): Promise<Set<string>> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("transactions")
    .select("external_id")
    .eq("user_id", userId)
    .eq("account_id", accountId)
    .not("external_id", "is", null);

  if (error) {
    throw error;
  }

  return new Set(
    (data ?? [])
      .map((row) => row.external_id)
      .filter((externalId): externalId is string => Boolean(externalId)),
  );
}

export type ImportedTransactionInput = {
  externalId: string;
  date: string;
  description: string;
  type: ImportRowType;
  amountCents: number;
  categoryId: string;
};

/**
 * Grava as linhas revisadas em uma única instrução. O índice único
 * (user_id, account_id, external_id) garante idempotência: linhas repetidas
 * são ignoradas sem interromper o restante da importação.
 *
 * Retorna quantas linhas foram realmente inseridas.
 */
export async function createImportedTransactions(
  userId: string,
  accountId: string,
  rows: ImportedTransactionInput[],
): Promise<number> {
  if (rows.length === 0) {
    return 0;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("transactions")
    .upsert(
      rows.map((row) => ({
        user_id: userId,
        account_id: accountId,
        category_id: row.categoryId,
        type: row.type,
        amount_cents: row.amountCents,
        description: row.description,
        date: row.date,
        source: "import",
        external_id: row.externalId,
      })),
      {
        onConflict: "user_id,account_id,external_id",
        ignoreDuplicates: true,
      },
    )
    .select("id");

  if (error) {
    throw error;
  }

  return data?.length ?? 0;
}

export async function deleteTransactionsByAccount(
  userId: string,
  accountId: string,
): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("user_id", userId)
    .or(`account_id.eq.${accountId},transfer_account_id.eq.${accountId}`);

  if (error) {
    throw error;
  }
}

export async function deleteTransaction(
  userId: string,
  transactionId: string,
): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("user_id", userId)
    .eq("id", transactionId);

  if (error) {
    throw error;
  }
}
