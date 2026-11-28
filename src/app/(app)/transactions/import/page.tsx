import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { listAccounts } from "@/lib/repositories/accounts";
import { listCategories } from "@/lib/repositories/categories";

import { ImportForm } from "./import-form";

export const metadata: Metadata = {
  title: "Importar extrato",
};

export default async function ImportPage() {
  const user = await requireUser();
  const [accounts, categories] = await Promise.all([
    listAccounts(user.id),
    listCategories(user.id),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Importar extrato"
        description="Leia um arquivo OFX, revise as transações e escolha a categoria de cada uma."
        action={
          <Button variant="outline" render={<Link href="/transactions" />}>
            Voltar
          </Button>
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
        <ImportForm
          accounts={accounts.map(({ id, name }) => ({ id, name }))}
          categories={categories.map(({ id, name, type, color }) => ({
            id,
            name,
            type,
            color,
          }))}
        />
      )}
    </div>
  );
}
