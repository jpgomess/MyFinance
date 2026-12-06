import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CreditCard, RotateCcw } from "lucide-react";

import { AccountBalanceChart } from "@/components/account-balance-chart";
import { ConfirmDeleteForm } from "@/components/confirm-delete-form";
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
import {
  buildAccountBalanceEvolution,
  buildCreditCardInvoice,
  shareOfNetWorth,
} from "@/lib/domain/account-detail";
import { calculateAccountBalances } from "@/lib/domain/balances";
import {
  currentMonthRange,
  formatDateBR,
  todayInBrazil,
} from "@/lib/domain/dates";
import { centsToInputValue, formatCentsBRL } from "@/lib/domain/money";
import {
  isProjectedTransaction,
  splitTransactionsByRealized,
  totalBalance,
} from "@/lib/domain/period";
import { formatPercent } from "@/lib/format";
import { getAccount, listAccounts } from "@/lib/repositories/accounts";
import { listCategories } from "@/lib/repositories/categories";
import { listAllTransactions } from "@/lib/repositories/transactions";
import { accountIdSchema, ACCOUNT_TYPE_LABELS } from "@/lib/validation/account";
import { TRANSACTION_TYPE_LABELS } from "@/lib/validation/transaction";

import { deleteAccountAction, restoreAccountAction } from "../actions";
import { ArchiveAccountButton } from "../archive-dialog";
import { EditAccountModalButton } from "../edit-modal";

export const metadata: Metadata = {
  title: "Detalhe da conta",
};

function formatSignedCents(value: number): string {
  if (value === 0) {
    return "—";
  }

  return `${value > 0 ? "+" : "−"}${formatCentsBRL(Math.abs(value))}`;
}

export default async function AccountDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const parsedId = accountIdSchema.safeParse(id);

  if (!parsedId.success) {
    notFound();
  }

  const user = await requireUser();
  const [account, activeAccounts, categories, allTransactions] =
    await Promise.all([
      getAccount(user.id, id),
      listAccounts(user.id),
      listCategories(user.id, { archived: "all" }),
      listAllTransactions(user.id),
    ]);

  if (!account) {
    notFound();
  }

  const today = todayInBrazil();
  const accountTransactions = allTransactions.filter(
    (transaction) =>
      transaction.accountId === account.id ||
      transaction.transferAccountId === account.id,
  );
  const { realized, projected } = splitTransactionsByRealized(
    accountTransactions,
    today,
  );
  const allRealized = splitTransactionsByRealized(
    allTransactions,
    today,
  ).realized;
  const balances = calculateAccountBalances(activeAccounts, allRealized);
  const netWorthCents = totalBalance(balances);
  const balanceCents =
    calculateAccountBalances([account], realized).get(account.id) ?? 0;
  const projectedBalanceCents =
    calculateAccountBalances([account], accountTransactions).get(account.id) ??
    0;
  const projectedDeltaCents = projectedBalanceCents - balanceCents;
  const hasProjected = projected.length > 0;
  const lastProjectedDate = projected.reduce(
    (latest, transaction) =>
      transaction.date > latest ? transaction.date : latest,
    "",
  );
  const share = shareOfNetWorth(balanceCents, netWorthCents);
  const evolution = buildAccountBalanceEvolution(
    account,
    accountTransactions,
    today,
  );
  const categoryMap = new Map(
    categories.map((category) => [category.id, category]),
  );
  const creditCardInvoice =
    account.type === "credit_card"
      ? buildCreditCardInvoice(
          accountTransactions,
          account.id,
          currentMonthRange(),
          today,
        )
      : null;
  const transactionCount = accountTransactions.length;
  const conflictAccountIds = activeAccounts
    .filter(
      (other) =>
        other.id !== account.id &&
        accountTransactions.some(
          (transaction) =>
            transaction.type === "transfer" &&
            ((transaction.accountId === account.id &&
              transaction.transferAccountId === other.id) ||
              (transaction.accountId === other.id &&
                transaction.transferAccountId === account.id)),
        ),
    )
    .map((other) => other.id);
  const recentTransactions = accountTransactions.slice(0, 8);

  return (
    <div className="space-y-6">
      <PageHeader
        title={account.name}
        description={`${ACCOUNT_TYPE_LABELS[account.type]} · ${
          account.archivedAt ? "arquivada" : "ativa"
        }`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" render={<Link href="/accounts" />}>
              <ArrowLeft />
              Contas
            </Button>
            <EditAccountModalButton
              defaultValues={{
                id: account.id,
                name: account.name,
                type: account.type,
                initialBalance: centsToInputValue(account.initialBalanceCents),
              }}
            />
            {account.archivedAt ? (
              <form action={restoreAccountAction}>
                <input type="hidden" name="id" value={account.id} />
                <Button type="submit" variant="outline">
                  <RotateCcw />
                  Reativar
                </Button>
              </form>
            ) : (
              <ArchiveAccountButton
                account={{ id: account.id, name: account.name }}
                targetOptions={activeAccounts
                  .filter((target) => target.id !== account.id)
                  .map((target) => ({
                    id: target.id,
                    name: target.name,
                  }))}
                conflictAccountIds={conflictAccountIds}
                transactionCount={transactionCount}
              />
            )}
            {transactionCount === 0 ? (
              <ConfirmDeleteForm
                action={deleteAccountAction}
                id={account.id}
                label={`Excluir ${account.name}`}
                confirmation={`Excluir definitivamente a conta "${account.name}"? Ela não tem lançamentos.`}
              />
            ) : null}
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Saldo hoje</CardDescription>
            <CardTitle
              className={`text-2xl tabular-nums ${
                balanceCents < 0 ? "text-destructive" : ""
              }`}
            >
              {formatCentsBRL(balanceCents)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-xs">
              Saldo inicial mais o que já aconteceu até hoje.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Previsto</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {hasProjected ? formatSignedCents(projectedDeltaCents) : "—"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-xs">
              {hasProjected
                ? `Projeção até ${formatDateBR(lastProjectedDate)}. Não entra no saldo hoje.`
                : "Nenhum lançamento futuro nesta conta."}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Participação no patrimônio</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {account.archivedAt || share === null
                ? "—"
                : formatPercent(share)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-xs">
              {account.archivedAt
                ? "Contas arquivadas ficam fora do patrimônio atual."
                : "Do patrimônio líquido realizado de todas as contas ativas."}
            </p>
          </CardContent>
        </Card>

        {creditCardInvoice ? (
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1.5">
                <CreditCard className="size-3.5" />
                Fatura atual
              </CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {formatCentsBRL(creditCardInvoice.totalCents)}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-xs">
                {creditCardInvoice.count} compra
                {creditCardInvoice.count === 1 ? "" : "s"} realizada
                {creditCardInvoice.count === 1 ? "" : "s"} neste mês. O saldo da
                conta continua separado.
              </p>
            </CardContent>
          </Card>
        ) : null}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Evolução do saldo</CardTitle>
          <CardDescription>
            Saldo realizado ao fim de cada mês, nos últimos 12 meses.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {accountTransactions.length === 0 ? (
            <p className="text-muted-foreground py-8 text-center text-sm">
              Sem lançamentos para desenhar a evolução desta conta.
            </p>
          ) : (
            <AccountBalanceChart data={evolution} />
          )}
        </CardContent>
      </Card>

      {creditCardInvoice ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="size-4" />
              Compras da fatura atual
            </CardTitle>
            <CardDescription>
              Despesas realizadas em{" "}
              {formatDateBR(creditCardInvoice.range.from)} a{" "}
              {formatDateBR(today)}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {creditCardInvoice.transactions.length === 0 ? (
              <p className="text-muted-foreground py-4 text-sm">
                Nenhuma compra realizada neste mês.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Descrição</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {creditCardInvoice.transactions.map((purchase) => {
                    const category = purchase.categoryId
                      ? categoryMap.get(purchase.categoryId)
                      : undefined;

                    return (
                      <TableRow key={purchase.id}>
                        <TableCell className="whitespace-nowrap tabular-nums">
                          {formatDateBR(purchase.date)}
                        </TableCell>
                        <TableCell className="font-medium">
                          {purchase.description}
                        </TableCell>
                        <TableCell>
                          {category ? (
                            <span className="flex items-center gap-2 whitespace-nowrap">
                              <span
                                className="size-2.5 rounded-full"
                                style={{ backgroundColor: category.color }}
                              />
                              {category.name}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-medium whitespace-nowrap tabular-nums">
                          {formatCentsBRL(purchase.amountCents)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Lançamentos da conta</CardTitle>
              <CardDescription>
                {transactionCount} lançamento
                {transactionCount === 1 ? "" : "s"} no histórico, incluindo
                transferências.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              render={<Link href={`/transactions?accountId=${account.id}`} />}
            >
              Ver todos
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {recentTransactions.length === 0 ? (
            <p className="text-muted-foreground py-4 text-sm">
              Nenhum lançamento nesta conta ainda.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentTransactions.map((transaction) => {
                  const category = transaction.categoryId
                    ? categoryMap.get(transaction.categoryId)
                    : undefined;
                  const projected = isProjectedTransaction(transaction, today);

                  return (
                    <TableRow key={transaction.id}>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {formatDateBR(transaction.date)}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">
                            {transaction.description}
                          </span>
                          {projected ? (
                            <Badge
                              variant="outline"
                              className="border-amber-600/30 bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200"
                            >
                              Previsto
                            </Badge>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {TRANSACTION_TYPE_LABELS[transaction.type]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {category ? (
                          <span className="flex items-center gap-2 whitespace-nowrap">
                            <span
                              className="size-2.5 rounded-full"
                              style={{ backgroundColor: category.color }}
                            />
                            {category.name}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-medium whitespace-nowrap tabular-nums">
                        {formatCentsBRL(transaction.amountCents)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
