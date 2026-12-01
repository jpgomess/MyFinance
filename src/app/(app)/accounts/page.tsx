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
import { calculateAccountBalances } from "@/lib/domain/balances";
import { centsToInputValue, formatCentsBRL } from "@/lib/domain/money";
import { listAccounts } from "@/lib/repositories/accounts";
import { listAllTransactions } from "@/lib/repositories/transactions";
import { ACCOUNT_TYPE_LABELS } from "@/lib/validation/account";

import { deleteAccountAction } from "./actions";
import { EditAccountModalButton } from "./edit-modal";

export const metadata: Metadata = {
  title: "Contas",
};

export default async function AccountsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const [accounts, transactions] = await Promise.all([
    listAccounts(user.id),
    listAllTransactions(user.id),
  ]);
  const balances = calculateAccountBalances(accounts, transactions);
  const accountIdsWithTransactions = new Set(
    transactions.flatMap((transaction) => [
      transaction.accountId,
      transaction.transferAccountId,
    ]),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contas"
        description="Contas correntes, cartões, carteiras e investimentos. O saldo é calculado a partir do saldo inicial e dos lançamentos."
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
        <Card>
          <CardHeader>
            <CardTitle>Suas contas</CardTitle>
            <CardDescription>
              {accounts.length} conta{accounts.length === 1 ? "" : "s"} · saldo
              calculado com todos os lançamentos
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Conta</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead className="text-right">Saldo inicial</TableHead>
                  <TableHead className="text-right">Saldo atual</TableHead>
                  <TableHead className="w-24" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {accounts.map((account) => {
                  const balance = balances.get(account.id) ?? 0;

                  return (
                    <TableRow key={account.id}>
                      <TableCell className="font-medium">
                        {account.name}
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
                          <ConfirmDeleteForm
                            action={deleteAccountAction}
                            id={account.id}
                            label={`Excluir ${account.name}`}
                            confirmation={
                              accountIdsWithTransactions.has(account.id)
                                ? `Excluir a conta "${account.name}" e todos os seus lançamentos? Esta ação não pode ser desfeita.`
                                : `Excluir a conta "${account.name}"?`
                            }
                            confirmationText={
                              accountIdsWithTransactions.has(account.id)
                                ? `excluir-${account.name}`
                                : undefined
                            }
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
