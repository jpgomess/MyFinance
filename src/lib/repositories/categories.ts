import "server-only";

import type { Category, CategoryType } from "@/lib/domain/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

import type { ArchivedFilter } from "./accounts";

type CategoryRow = Tables<"categories">;

function mapCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    type: row.type as CategoryType,
    color: row.color,
    isDefault: row.is_default,
    archivedAt: row.archived_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listCategories(
  userId: string,
  options: { archived?: ArchivedFilter } = {},
): Promise<Category[]> {
  const supabase = await createSupabaseServerClient();
  let query = supabase.from("categories").select("*").eq("user_id", userId);

  if ((options.archived ?? "active") === "active") {
    query = query.is("archived_at", null);
  } else if (options.archived === "archived") {
    query = query.not("archived_at", "is", null);
  }

  const { data, error } = await query
    .order("type", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []).map(mapCategory);
}

export async function getCategory(
  userId: string,
  categoryId: string,
): Promise<Category | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("user_id", userId)
    .eq("id", categoryId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapCategory(data) : null;
}

export async function countCategoryTransactions(
  userId: string,
  categoryId: string,
): Promise<number> {
  const supabase = await createSupabaseServerClient();
  const { count, error } = await supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("category_id", categoryId);

  if (error) {
    throw error;
  }

  return count ?? 0;
}

export async function categoryHasTransactions(
  userId: string,
  categoryId: string,
): Promise<boolean> {
  const count = await countCategoryTransactions(userId, categoryId);
  return count > 0;
}

export async function createCategory(
  userId: string,
  input: {
    name: string;
    type: CategoryType;
    color: string;
  },
): Promise<Category> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("categories")
    .insert({
      user_id: userId,
      name: input.name,
      type: input.type,
      color: input.color,
    })
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return mapCategory(data);
}

export async function updateCategory(
  userId: string,
  categoryId: string,
  input: {
    name: string;
    type: CategoryType;
    color: string;
  },
): Promise<Category> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("categories")
    .update({
      name: input.name,
      type: input.type,
      color: input.color,
    })
    .eq("user_id", userId)
    .eq("id", categoryId)
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return mapCategory(data);
}

/**
 * Arquiva uma categoria, opcionalmente mesclando seus lançamentos em outra
 * categoria do mesmo tipo. A RPC executa mover e arquivar na mesma transação.
 */
export async function archiveCategory(
  categoryId: string,
  mergeIntoCategoryId: string | null = null,
): Promise<number> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc(
    "archive_category",
    mergeIntoCategoryId
      ? {
          p_category_id: categoryId,
          p_merge_into_category_id: mergeIntoCategoryId,
        }
      : { p_category_id: categoryId },
  );

  if (error) {
    throw error;
  }

  return data ?? 0;
}

export async function restoreCategory(categoryId: string): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("restore_category", {
    p_category_id: categoryId,
  });

  if (error) {
    throw error;
  }
}

/** Exclui definitivamente uma categoria sem lançamentos. */
export async function deleteCategory(categoryId: string): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("delete_category_permanently", {
    p_category_id: categoryId,
  });

  if (error) {
    throw error;
  }
}

export async function moveCategoryTransactions(
  sourceCategoryId: string,
  targetCategoryId: string,
): Promise<number> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("move_category_transactions", {
    p_source_category_id: sourceCategoryId,
    p_target_category_id: targetCategoryId,
  });

  if (error) {
    throw error;
  }

  return data ?? 0;
}
