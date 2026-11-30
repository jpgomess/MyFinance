export type TransactionsQuery = {
  from?: string;
  to?: string;
  accountId?: string;
  categoryId?: string;
  description?: string;
  type?: string;
  sortBy?: string;
  sortDir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
};

/**
 * Monta a URL de `/transactions` com apenas os filtros informados. Usado para
 * transformar números do dashboard em listas já filtradas.
 */
export function buildTransactionsHref(query: TransactionsQuery = {}): string {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") {
      params.set(key, String(value));
    }
  }

  const search = params.toString();

  return search ? `/transactions?${search}` : "/transactions";
}
