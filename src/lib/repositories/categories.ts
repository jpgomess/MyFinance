import "server-only";

import type { Category, CategoryType } from "@/lib/domain/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

type CategoryRow = Tables<"categories">;

function mapCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    type: row.type as CategoryType,
    color: row.color,
    isDefault: row.is_default,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listCategories(userId: string): Promise<Category[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("user_id", userId)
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

export async function categoryHasTransactions(
  userId: string,
  categoryId: string,
): Promise<boolean> {
  const supabase = await createSupabaseServerClient();
  const { count, error } = await supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("category_id", categoryId);

  if (error) {
    throw error;
  }

  return (count ?? 0) > 0;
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

export async function deleteCategory(
  userId: string,
  categoryId: string,
): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("categories")
    .delete()
    .eq("user_id", userId)
    .eq("id", categoryId);

  if (error) {
    throw error;
  }
}
