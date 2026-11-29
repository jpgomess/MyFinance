import type { Metadata } from "next";
import Link from "next/link";
import { FileUp, Plus } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { headers } from "next/headers";

import { requireUser } from "@/lib/auth";
import { todayInBrazil } from "@/lib/domain/dates";
import { listAccounts } from "@/lib/repositories/accounts";
import { listCategories } from "@/lib/repositories/categories";

import { createTransactionAction } from "../actions";
import { TransactionForm } from "../transaction-form";

export const metadata: Metadata = {
  title: "Novo lançamento",
};

export default async function NewTransactionPage() {
  const user = await requireUser();
  const [accounts, categories] = await Promise.all([
    listAccounts(user.id),
    listCategories(user.id),
  ]);

  const headerList = await headers();
  const referer = headerList.get("referer") ?? "";
  const cancelHref = referer.includes("/dashboard")
    ? "/dashboard"
    : "/transactions";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Novo lançamento"
        description="Registre uma receita, despesa ou transferência entre suas contas."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" render={<Link href="/transactions/import" />}>
              <FileUp />
              Importar extrato
            </Button>
          </div>
        }
      />

      {accounts.length === 0 ? (
        <EmptyState
          title="Crie uma conta primeiro"
          description="Todo lançamento precisa estar vinculado a uma conta."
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
            <CardTitle>Dados do lançamento</CardTitle>
            <CardDescription>
              O valor é sempre positivo; o tipo define se entra ou sai.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TransactionForm
              action={createTransactionAction}
              accounts={accounts.map(({ id, name }) => ({ id, name }))}
              categories={categories.map(({ id, name, type, color }) => ({
                id,
                name,
                type,
                color,
              }))}
              defaultValues={{
                date: todayInBrazil(),
                type: "expense",
              }}
              submitLabel="Registrar lançamento"
              cancelHref={cancelHref}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
