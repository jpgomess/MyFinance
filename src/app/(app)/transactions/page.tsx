import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";

import { ConfirmDeleteForm } from "@/components/confirm-delete-form";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireUser } from "@/lib/auth";
import { formatDateBR, todayInBrazil } from "@/lib/domain/dates";
import { centsToInputValue, formatCentsBRL } from "@/lib/domain/money";
import { isProjectedTransaction } from "@/lib/domain/period";
import type { TransactionType } from "@/lib/domain/types";
import { listAccounts } from "@/lib/repositories/accounts";
import { listCategories } from "@/lib/repositories/categories";
import {
  countTransactions,
  listTransactions,
} from "@/lib/repositories/transactions";
import {
  firstQueryParam,
  transactionFilterSchema,
} from "@/lib/validation/filters";
import { TRANSACTION_TYPE_LABELS } from "@/lib/validation/transaction";

import { deleteTransactionAction } from "./actions";
import { EditTransactionModalButton } from "./edit-modal";
import { PageSizeControl } from "./page-size-control";

export const metadata: Metadata = {
  title: "Lançamentos",
};

const TYPE_STYLES: Record<TransactionType, string> = {
  income:
    "border-emerald-600/30 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  expense:
    "border-red-600/30 bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200",
  transfer: "border-border bg-muted text-muted-foreground",
};

const selectClassName =
  "border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-lg border px-3 text-sm outline-none focus-visible:ring-3";

function buildFilterQuery(filters: Record<string, string | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) {
      params.set(key, value);
    }
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

function buildPageUrl(
  baseFilters: Record<string, string | undefined>,
  pageSize: number,
  page: number,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(baseFilters)) {
    if (value) {
      params.set(key, value);
    }
  }
  params.set("pageSize", String(pageSize));
  params.set("page", String(page));
  return `/transactions?${params.toString()}`;
}

function buildSortUrl(
  baseFilters: Record<string, string | undefined>,
  pageSize: number,
  column: string,
  currentSortBy: string,
  currentSortDir: string,
): string {
  const nextDir =
    currentSortBy === column
      ? currentSortDir === "asc"
        ? "desc"
        : "asc"
      : column === "date" || column === "amount"
        ? "desc"
        : "asc";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(baseFilters)) {
    if (value && key !== "sortBy" && key !== "sortDir") {
      params.set(key, value);
    }
  }
  params.set("sortBy", column);
  params.set("sortDir", nextDir);
  params.set("pageSize", String(pageSize));
  params.set("page", "1");
  return `/transactions?${params.toString()}`;
}

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const today = todayInBrazil();
  const rawFilters = {
    from: firstQueryParam(params.from),
    to: firstQueryParam(params.to),
    accountId: firstQueryParam(params.accountId),
    categoryId: firstQueryParam(params.categoryId),
    description: firstQueryParam(params.description),
    type: firstQueryParam(params.type),
    page: firstQueryParam(params.page),
    pageSize: firstQueryParam(params.pageSize),
    limit: firstQueryParam(params.limit),
    sortBy: firstQueryParam(params.sortBy),
    sortDir: firstQueryParam(params.sortDir),
    sort: firstQueryParam(params.sort),
    dir: firstQueryParam(params.dir),
    orderBy: firstQueryParam(params.orderBy),
    orderDir: firstQueryParam(params.orderDir),
  };
  const parsedFilters = transactionFilterSchema.safeParse(rawFilters);
  const filters = (
    parsedFilters.success ? parsedFilters.data : {}
  ) as (typeof transactionFilterSchema)["_output"];
  const pageSize = filters.pageSize ?? filters.limit ?? 25;
  const currentPage = filters.page ?? 1;
  const sortBy = filters.sortBy ?? filters.sort ?? filters.orderBy ?? "date";
  const sortDir = (filters.sortDir ??
    filters.dir ??
    filters.orderDir ??
    "desc") as "asc" | "desc";
  const errorMessage = params.error
    ? firstQueryParam(params.error)
    : !parsedFilters.success
      ? "Filtros inválidos. Ajuste as datas ou os identificadores."
      : undefined;
  const importedParam = firstQueryParam(params.imported);
  const importedCount =
    importedParam && /^\d+$/.test(importedParam) ? Number(importedParam) : null;

  const baseFilters = {
    from: filters.from,
    to: filters.to,
    accountId: filters.accountId,
    categoryId: filters.categoryId,
    description: filters.description,
    type: filters.type,
    sortBy,
    sortDir,
  };
  // Arquivadas continuam disponíveis para edição e nomes históricos. Nos
  // filtros, só aparecem quando já estão selecionadas por um link histórico.
  const [accounts, categories, transactions, totalCount] = await Promise.all([
    listAccounts(user.id, { archived: "all" }),
    listCategories(user.id, { archived: "all" }),
    listTransactions(user.id, { ...baseFilters, page: currentPage, pageSize }),
    countTransactions(user.id, baseFilters),
  ]);
  const filterAccounts = accounts.filter(
    (account) => !account.archivedAt || account.id === filters.accountId,
  );
  const filterCategories = categories.filter(
    (category) => !category.archivedAt || category.id === filters.categoryId,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lançamentos"
        description="Receitas, despesas e transferências, com filtros por período, conta e categoria."
        action={
          <Button render={<Link href="/transactions/new" />}>
            <Plus />
            Novo lançamento
          </Button>
        }
      />

      {errorMessage ? (
        <p
          className="bg-destructive/10 text-destructive rounded-lg px-4 py-3 text-sm"
          role="alert"
        >
          {errorMessage}
        </p>
      ) : null}

      {importedCount !== null ? (
        <p
          className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
          role="status"
        >
          {importedCount === 0
            ? "Nenhum lançamento novo foi importado (todos já existiam)."
            : `${importedCount} lançamento${
                importedCount === 1 ? "" : "s"
              } importado${importedCount === 1 ? "" : "s"} com sucesso.`}
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
          <CardDescription>
            Combine período, conta e categoria para encontrar um lançamento.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            method="get"
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div className="space-y-1">
              <label htmlFor="from" className="text-sm font-medium">
                De
              </label>
              <input
                id="from"
                name="from"
                type="date"
                defaultValue={rawFilters.from ?? ""}
                className={selectClassName}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="to" className="text-sm font-medium">
                Até
              </label>
              <input
                id="to"
                name="to"
                type="date"
                defaultValue={rawFilters.to ?? ""}
                className={selectClassName}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="accountId" className="text-sm font-medium">
                Conta
              </label>
              <select
                id="accountId"
                name="accountId"
                defaultValue={rawFilters.accountId ?? ""}
                className={selectClassName}
              >
                <option value="">Todas</option>
                {filterAccounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                    {account.archivedAt ? " (arquivada)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="categoryId" className="text-sm font-medium">
                Categoria
              </label>
              <select
                id="categoryId"
                name="categoryId"
                defaultValue={rawFilters.categoryId ?? ""}
                className={selectClassName}
              >
                <option value="">Todas</option>
                {filterCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                    {category.archivedAt ? " (arquivada)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="description" className="text-sm font-medium">
                Descrição
              </label>
              <input
                id="description"
                name="description"
                type="text"
                defaultValue={rawFilters.description ?? ""}
                placeholder="Buscar na descrição"
                className={selectClassName}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="type" className="text-sm font-medium">
                Tipo
              </label>
              <select
                id="type"
                name="type"
                defaultValue={rawFilters.type ?? ""}
                className={selectClassName}
              >
                <option value="">Todos</option>
                {Object.entries(TRANSACTION_TYPE_LABELS).map(
                  ([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ),
                )}
              </select>
            </div>

            <input type="hidden" name="page" value="1" />

            <div className="flex items-end gap-2">
              <Button type="submit">Filtrar</Button>
              <Button
                type="button"
                variant="outline"
                render={<Link href="/transactions" />}
              >
                Limpar
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {transactions.length === 0 ? (
        <EmptyState
          title="Nenhum lançamento encontrado"
          description={
            Object.values(baseFilters).some(Boolean)
              ? "Nenhum lançamento corresponde aos filtros. Ajuste o período ou limpe os filtros."
              : "Registre sua primeira receita ou despesa para começar."
          }
          action={
            <Button render={<Link href="/transactions/new" />}>
              <Plus />
              Novo lançamento
            </Button>
          }
        />
      ) : (
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Resultados</CardTitle>
                <CardDescription>
                  {totalCount} lançamento{totalCount === 1 ? "" : "s"} no total
                  · página {currentPage} de{" "}
                  {Math.max(1, Math.ceil(totalCount / pageSize))} · {pageSize}{" "}
                  por página
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <PageSizeControl value={pageSize} />
                {currentPage > 1 ? (
                  <Button
                    variant="outline"
                    size="sm"
                    render={
                      <Link
                        href={buildPageUrl(
                          Object.fromEntries(
                            Object.entries(baseFilters).map(([k, v]) => [
                              k,
                              v ?? undefined,
                            ]),
                          ),
                          pageSize,
                          currentPage - 1,
                        )}
                      />
                    }
                  >
                    {"<"}
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" disabled>
                    {"<"}
                  </Button>
                )}
                {currentPage < Math.ceil(totalCount / pageSize) ? (
                  <Button
                    variant="outline"
                    size="sm"
                    render={
                      <Link
                        href={buildPageUrl(
                          Object.fromEntries(
                            Object.entries(baseFilters).map(([k, v]) => [
                              k,
                              v ?? undefined,
                            ]),
                          ),
                          pageSize,
                          currentPage + 1,
                        )}
                      />
                    }
                  >
                    {">"}
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" disabled>
                    {">"}
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="">
                    <Link
                      href={buildSortUrl(
                        baseFilters,
                        pageSize,
                        "date",
                        sortBy,
                        sortDir,
                      )}
                      className="hover:text-foreground inline-flex items-center gap-1"
                    >
                      Data
                      {sortBy === "date"
                        ? sortDir === "asc"
                          ? " ↑"
                          : " ↓"
                        : ""}
                    </Link>
                  </TableHead>
                  <TableHead>
                    <Link
                      href={buildSortUrl(
                        baseFilters,
                        pageSize,
                        "description",
                        sortBy,
                        sortDir,
                      )}
                      className="hover:text-foreground inline-flex items-center gap-1"
                    >
                      Descrição
                      {sortBy === "description"
                        ? sortDir === "asc"
                          ? " ↑"
                          : " ↓"
                        : ""}
                    </Link>
                  </TableHead>
                  <TableHead>
                    <Link
                      href={buildSortUrl(
                        baseFilters,
                        pageSize,
                        "type",
                        sortBy,
                        sortDir,
                      )}
                      className="hover:text-foreground inline-flex items-center gap-1"
                    >
                      Tipo
                      {sortBy === "type"
                        ? sortDir === "asc"
                          ? " ↑"
                          : " ↓"
                        : ""}
                    </Link>
                  </TableHead>
                  <TableHead>
                    <Link
                      href={buildSortUrl(
                        baseFilters,
                        pageSize,
                        "account",
                        sortBy,
                        sortDir,
                      )}
                      className="hover:text-foreground inline-flex items-center gap-1"
                    >
                      Conta
                      {sortBy === "account"
                        ? sortDir === "asc"
                          ? " ↑"
                          : " ↓"
                        : ""}
                    </Link>
                  </TableHead>
                  <TableHead>
                    <Link
                      href={buildSortUrl(
                        baseFilters,
                        pageSize,
                        "category",
                        sortBy,
                        sortDir,
                      )}
                      className="hover:text-foreground inline-flex items-center gap-1"
                    >
                      Categoria
                      {sortBy === "category"
                        ? sortDir === "asc"
                          ? " ↑"
                          : " ↓"
                        : ""}
                    </Link>
                  </TableHead>
                  <TableHead className="text-right">
                    <Link
                      href={buildSortUrl(
                        baseFilters,
                        pageSize,
                        "amount",
                        sortBy,
                        sortDir,
                      )}
                      className="hover:text-foreground inline-flex items-center justify-end gap-1"
                    >
                      Valor
                      {sortBy === "amount"
                        ? sortDir === "asc"
                          ? " ↑"
                          : " ↓"
                        : ""}
                    </Link>
                  </TableHead>
                  <TableHead className="w-24" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((transaction) => {
                  const amount = formatCentsBRL(transaction.amountCents);
                  const projected = isProjectedTransaction(transaction, today);
                  const signedAmount =
                    transaction.type === "income"
                      ? `+ ${amount}`
                      : transaction.type === "expense"
                        ? `- ${amount}`
                        : `↔ ${amount}`;

                  return (
                    <TableRow key={transaction.id}>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {formatDateBR(transaction.date)}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <span className="font-medium">
                            {transaction.description}
                          </span>
                          {projected || transaction.source === "import" ? (
                            <span className="flex flex-wrap items-center gap-1">
                              {projected ? (
                                <Badge
                                  variant="outline"
                                  className="border-amber-600/30 bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200"
                                >
                                  Previsto
                                </Badge>
                              ) : null}
                              {transaction.source === "import" ? (
                                <span className="text-muted-foreground text-xs">
                                  Importado
                                </span>
                              ) : null}
                            </span>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={TYPE_STYLES[transaction.type]}
                        >
                          {TRANSACTION_TYPE_LABELS[transaction.type]}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {transaction.type === "transfer" &&
                        transaction.transferAccount
                          ? `${transaction.account.name} → ${transaction.transferAccount.name}`
                          : transaction.account.name}
                      </TableCell>
                      <TableCell>
                        {transaction.category ? (
                          <span className="flex items-center gap-2 whitespace-nowrap">
                            <span
                              className="size-2.5 rounded-full"
                              style={{
                                backgroundColor: transaction.category.color,
                              }}
                            />
                            {transaction.category.name}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell
                        className={`text-right font-medium whitespace-nowrap tabular-nums ${
                          transaction.type === "income"
                            ? "text-emerald-700 dark:text-emerald-400"
                            : transaction.type === "expense"
                              ? "text-destructive"
                              : "text-muted-foreground"
                        }`}
                      >
                        {signedAmount}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <EditTransactionModalButton
                            defaultValues={{
                              id: transaction.id,
                              description: transaction.description,
                              amount: centsToInputValue(
                                transaction.amountCents,
                              ),
                              date: transaction.date,
                              type: transaction.type,
                              accountId: transaction.accountId,
                              categoryId: transaction.categoryId,
                              transferAccountId: transaction.transferAccountId,
                              projected,
                            }}
                            accounts={accounts.map(
                              ({ id: accountId, name, archivedAt }) => ({
                                id: accountId,
                                name,
                                archivedAt,
                              }),
                            )}
                            categories={categories.map(
                              ({
                                id: categoryId,
                                name,
                                type,
                                color,
                                archivedAt,
                              }) => ({
                                id: categoryId,
                                name,
                                type,
                                color,
                                archivedAt,
                              }),
                            )}
                          />
                          <ConfirmDeleteForm
                            action={deleteTransactionAction}
                            id={transaction.id}
                            label={`Excluir ${transaction.description}`}
                            confirmation={`Excluir o lançamento "${transaction.description}"?`}
                            returnTo={`/transactions${buildFilterQuery(rawFilters)}`}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            <p className="text-muted-foreground mt-4 text-sm">
              Exibindo {Math.min((currentPage - 1) * pageSize + 1, totalCount)}–
              {Math.min(currentPage * pageSize, totalCount)} de {totalCount}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
