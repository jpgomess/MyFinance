import type { Metadata } from "next";
import Link from "next/link";
import { Archive, Plus, RotateCcw } from "lucide-react";

import { AccountTypeIcon } from "@/components/account-type-icon";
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
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireUser } from "@/lib/auth";
import { calculateAccountBalances } from "@/lib/domain/balances";
import { todayInBrazil } from "@/lib/domain/dates";
import { centsToInputValue, formatCentsBRL } from "@/lib/domain/money";
import { splitTransactionsByRealized, totalBalance } from "@/lib/domain/period";
import type { Account, Transaction } from "@/lib/domain/types";
import { listAccounts } from "@/lib/repositories/accounts";
import { listAllTransactions } from "@/lib/repositories/transactions";
import { ACCOUNT_TYPE_LABELS } from "@/lib/validation/account";

import { deleteAccountAction, restoreAccountAction } from "./actions";
import { ArchiveAccountButton } from "./archive-dialog";
import { EditAccountModalButton } from "./edit-modal";

export const metadata: Metadata = {
  title: "Contas",
};

function formatSignedCents(value: number): string {
  if (value === 0) {
    return "—";
  }

  return `${value > 0 ? "+" : "−"}${formatCentsBRL(Math.abs(value))}`;
}

function countTransactions(
  transactions: readonly Transaction[],
  accountId: string,
): number {
  return transactions.filter(
    (transaction) =>
      transaction.accountId === accountId ||
      transaction.transferAccountId === accountId,
  ).length;
}

function transferConflictIds(
  transactions: readonly Transaction[],
  account: Account,
  accounts: readonly Account[],
): string[] {
  return accounts
    .filter(
      (other) =>
        other.id !== account.id &&
        transactions.some(
          (transaction) =>
            transaction.type === "transfer" &&
            ((transaction.accountId === account.id &&
              transaction.transferAccountId === other.id) ||
              (transaction.accountId === other.id &&
                transaction.transferAccountId === account.id)),
        ),
    )
    .map((other) => other.id);
}

export default async function AccountsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const [activeAccounts, archivedAccounts, transactions] = await Promise.all([
    listAccounts(user.id),
    listAccounts(user.id, { archived: "archived" }),
    listAllTransactions(user.id),
  ]);
  const accounts = [...activeAccounts, ...archivedAccounts];
  const today = todayInBrazil();
  const { realized, projected } = splitTransactionsByRealized(
    transactions,
    today,
  );
  const balances = calculateAccountBalances(accounts, realized);
  const projectedBalances = calculateAccountBalances(accounts, transactions);
  const projectedDeltas = new Map(
    accounts.map((account) => [
      account.id,
      (projectedBalances.get(account.id) ?? 0) -
        (balances.get(account.id) ?? 0),
    ]),
  );
  const activeBalances = new Map(
    activeAccounts.map((account) => [
      account.id,
      balances.get(account.id) ?? 0,
    ]),
  );
  const totalTodayCents = totalBalance(activeBalances);
  const totalProjectedDeltaCents = activeAccounts.reduce(
    (total, account) => total + (projectedDeltas.get(account.id) ?? 0),
    0,
  );
  const activeAccountIds = new Set(activeAccounts.map((account) => account.id));
  const projectedCount = projected.filter(
    (transaction) =>
      activeAccountIds.has(transaction.accountId) ||
      (transaction.transferAccountId
        ? activeAccountIds.has(transaction.transferAccountId)
        : false),
  ).length;
  const hasProjected = projectedCount > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contas"
        description="Contas correntes, cartões, carteiras e investimentos. Arquivar preserva o histórico e tira a conta das listas e do patrimônio atual."
        action={
          <Button render={<Link href="/accounts/new" />}>
            <Plus />
            Nova conta
          </Button>
        }
      />

      {params.error ? (
        <p
          className="bg-destructive/10 text-destructive rounded-lg px-4 py-3 text-sm"
          role="alert"
        >
          {params.error}
        </p>
      ) : null}

      {params.notice ? (
        <p
          className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
          role="status"
        >
          {params.notice}
        </p>
      ) : null}

      {accounts.length === 0 ? (
        <EmptyState
          title="Nenhuma conta cadastrada"
          description="Crie sua primeira conta para começar a registrar receitas, despesas e transferências."
          action={
            <Button render={<Link href="/accounts/new" />}>
              <Plus />
              Criar conta
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Patrimônio líquido hoje</CardDescription>
                <CardTitle
                  className={`text-2xl tabular-nums ${
                    totalTodayCents < 0 ? "text-destructive" : ""
                  }`}
                >
                  {formatCentsBRL(totalTodayCents)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-xs">
                  Soma das {activeAccounts.length} conta
                  {activeAccounts.length === 1 ? "" : "s"} ativa
                  {activeAccounts.length === 1 ? "" : "s"}, só com lançamentos
                  realizados.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Previsto</CardDescription>
                <CardTitle className="text-2xl tabular-nums">
                  {hasProjected
                    ? formatSignedCents(totalProjectedDeltaCents)
                    : "—"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-xs">
                  {hasProjected
                    ? `${projectedCount} lançamento${
                        projectedCount === 1 ? "" : "s"
                      } futuro${projectedCount === 1 ? "" : "s"} não entra${
                        projectedCount === 1 ? "" : "m"
                      } no saldo hoje.`
                    : "Nenhum lançamento previsto nas contas ativas."}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Contas arquivadas</CardDescription>
                <CardTitle className="text-2xl tabular-nums">
                  {archivedAccounts.length}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-xs">
                  Fora do patrimônio e dos seletores, com o histórico intacto.
                </p>
              </CardContent>
            </Card>
          </div>

          {activeAccounts.length === 0 ? (
            <EmptyState
              title="Nenhuma conta ativa"
              description="Reative uma conta arquivada ou crie uma nova para voltar a registrar lançamentos."
              action={
                <Button render={<Link href="/accounts/new" />}>
                  <Plus />
                  Nova conta
                </Button>
              }
            />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Contas ativas</CardTitle>
                <CardDescription>
                  {activeAccounts.length} conta
                  {activeAccounts.length === 1 ? "" : "s"} · saldo hoje
                  calculado com lançamentos até hoje
                  {hasProjected
                    ? ` · ${projectedCount} lançamento${
                        projectedCount === 1 ? "" : "s"
                      } previsto${projectedCount === 1 ? "" : "s"} não entra${
                        projectedCount === 1 ? "" : "m"
                      } no saldo hoje`
                    : ""}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Conta</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead className="text-right">
                        Saldo inicial
                      </TableHead>
                      <TableHead className="text-right">Saldo hoje</TableHead>
                      {hasProjected ? (
                        <TableHead className="text-right">Previsto</TableHead>
                      ) : null}
                      <TableHead className="w-36" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {activeAccounts.map((account) => {
                      const balance = balances.get(account.id) ?? 0;
                      const projectedDelta =
                        projectedDeltas.get(account.id) ?? 0;
                      const transactionCount = countTransactions(
                        transactions,
                        account.id,
                      );

                      return (
                        <TableRow key={account.id}>
                          <TableCell className="font-medium">
                            <Link
                              href={`/accounts/${account.id}`}
                              className="hover:text-primary inline-flex items-center gap-2"
                            >
                              <AccountTypeIcon
                                type={account.type}
                                className="text-muted-foreground"
                              />
                              {account.name}
                            </Link>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">
                              {ACCOUNT_TYPE_LABELS[account.type]}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatCentsBRL(account.initialBalanceCents)}
                          </TableCell>
                          <TableCell
                            className={`text-right font-medium tabular-nums ${
                              balance < 0 ? "text-destructive" : ""
                            }`}
                          >
                            {formatCentsBRL(balance)}
                          </TableCell>
                          {hasProjected ? (
                            <TableCell className="text-right tabular-nums">
                              {formatSignedCents(projectedDelta)}
                            </TableCell>
                          ) : null}
                          <TableCell>
                            <div className="flex items-center justify-end gap-1">
                              <EditAccountModalButton
                                defaultValues={{
                                  id: account.id,
                                  name: account.name,
                                  type: account.type,
                                  initialBalance: centsToInputValue(
                                    account.initialBalanceCents,
                                  ),
                                }}
                              />
                              <ArchiveAccountButton
                                account={{ id: account.id, name: account.name }}
                                targetOptions={activeAccounts
                                  .filter((target) => target.id !== account.id)
                                  .map((target) => ({
                                    id: target.id,
                                    name: target.name,
                                  }))}
                                conflictAccountIds={transferConflictIds(
                                  transactions,
                                  account,
                                  activeAccounts,
                                )}
                                transactionCount={transactionCount}
                              />
                              {transactionCount === 0 ? (
                                <ConfirmDeleteForm
                                  action={deleteAccountAction}
                                  id={account.id}
                                  label={`Excluir ${account.name}`}
                                  confirmation={`Excluir definitivamente a conta "${account.name}"? Ela não tem lançamentos.`}
                                />
                              ) : null}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                  <TableFooter>
                    <TableRow>
                      <TableCell colSpan={3}>Patrimônio líquido hoje</TableCell>
                      <TableCell
                        className={`text-right font-medium tabular-nums ${
                          totalTodayCents < 0 ? "text-destructive" : ""
                        }`}
                      >
                        {formatCentsBRL(totalTodayCents)}
                      </TableCell>
                      {hasProjected ? (
                        <TableCell className="text-right font-medium tabular-nums">
                          {formatSignedCents(totalProjectedDeltaCents)}
                        </TableCell>
                      ) : null}
                      <TableCell />
                    </TableRow>
                  </TableFooter>
                </Table>
              </CardContent>
            </Card>
          )}

          {archivedAccounts.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Archive className="text-muted-foreground size-4" />
                  Contas arquivadas
                </CardTitle>
                <CardDescription>
                  Fora do patrimônio atual e dos seletores. Reative para voltar
                  a usar sem recriar o histórico.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Conta</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead className="text-right">Saldo hoje</TableHead>
                      <TableHead className="text-right">Lançamentos</TableHead>
                      <TableHead className="w-28" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {archivedAccounts.map((account) => {
                      const balance = balances.get(account.id) ?? 0;
                      const transactionCount = countTransactions(
                        transactions,
                        account.id,
                      );

                      return (
                        <TableRow key={account.id}>
                          <TableCell className="font-medium">
                            <Link
                              href={`/accounts/${account.id}`}
                              className="hover:text-primary inline-flex items-center gap-2"
                            >
                              <AccountTypeIcon
                                type={account.type}
                                className="text-muted-foreground"
                              />
                              {account.name}
                            </Link>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {ACCOUNT_TYPE_LABELS[account.type]}
                            </Badge>
                          </TableCell>
                          <TableCell
                            className={`text-right tabular-nums ${
                              balance < 0 ? "text-destructive" : ""
                            }`}
                          >
                            {formatCentsBRL(balance)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {transactionCount}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center justify-end gap-1">
                              <form action={restoreAccountAction}>
                                <input
                                  type="hidden"
                                  name="id"
                                  value={account.id}
                                />
                                <Button
                                  type="submit"
                                  variant="ghost"
                                  size="sm"
                                  aria-label={`Reativar ${account.name}`}
                                >
                                  <RotateCcw className="size-4" />
                                  <span className="sr-only">Reativar</span>
                                </Button>
                              </form>
                              {transactionCount === 0 ? (
                                <ConfirmDeleteForm
                                  action={deleteAccountAction}
                                  id={account.id}
                                  label={`Excluir ${account.name}`}
                                  confirmation={`Excluir definitivamente a conta arquivada "${account.name}"? Ela não tem lançamentos.`}
                                />
                              ) : null}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}
