import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { todayInBrazil } from "@/lib/domain/dates";
import { centsToInputValue } from "@/lib/domain/money";
import { isProjectedTransaction } from "@/lib/domain/period";
import { listAccounts } from "@/lib/repositories/accounts";
import { listCategories } from "@/lib/repositories/categories";
import { getTransaction } from "@/lib/repositories/transactions";
import {
  firstQueryParam,
  transactionFilterSchema,
} from "@/lib/validation/filters";
import { transactionIdSchema } from "@/lib/validation/transaction";

import { updateTransactionAction } from "../../actions";
import { TransactionForm } from "../../transaction-form";

export const metadata: Metadata = {
  title: "Editar lançamento",
};

export default async function EditTransactionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const parsedId = transactionIdSchema.safeParse(id);

  if (!parsedId.success) {
    notFound();
  }

  const paramsObj = await searchParams;
  const rawFilters = {
    from: firstQueryParam(paramsObj.from),
    to: firstQueryParam(paramsObj.to),
    accountId: firstQueryParam(paramsObj.accountId),
    categoryId: firstQueryParam(paramsObj.categoryId),
    description: firstQueryParam(paramsObj.description),
    type: firstQueryParam(paramsObj.type),
  };
  const parsedFilters = transactionFilterSchema.safeParse(rawFilters);
  const filters = parsedFilters.success ? parsedFilters.data : {};
  const returnParams = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) {
      returnParams.set(key, String(value));
    }
  }
  const returnQuery = returnParams.toString();
  const returnTo = returnQuery
    ? `/transactions?${returnQuery}`
    : "/transactions";

  const user = await requireUser();
  const [transaction, accounts, categories] = await Promise.all([
    getTransaction(user.id, id),
    listAccounts(user.id, { archived: "all" }),
    listCategories(user.id, { archived: "all" }),
  ]);

  if (!transaction) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Editar lançamento"
        description="Alterações afetam o saldo das contas e o dashboard."
      />

      <Card>
        <CardHeader>
          <CardTitle>{transaction.description}</CardTitle>
          <CardDescription>Atualize os dados do lançamento.</CardDescription>
        </CardHeader>
        <CardContent>
          <TransactionForm
            action={updateTransactionAction}
            accounts={accounts.map(({ id: accountId, name, archivedAt }) => ({
              id: accountId,
              name,
              archivedAt,
            }))}
            categories={categories.map(
              ({ id: categoryId, name, type, color, archivedAt }) => ({
                id: categoryId,
                name,
                type,
                color,
                archivedAt,
              }),
            )}
            defaultValues={{
              id: transaction.id,
              description: transaction.description,
              amount: centsToInputValue(transaction.amountCents),
              date: transaction.date,
              type: transaction.type,
              accountId: transaction.accountId,
              categoryId: transaction.categoryId,
              transferAccountId: transaction.transferAccountId,
              projected: isProjectedTransaction(transaction, todayInBrazil()),
            }}
            submitLabel="Salvar alterações"
            cancelHref={returnTo}
            returnTo={returnTo}
          />
        </CardContent>
      </Card>
    </div>
  );
}
