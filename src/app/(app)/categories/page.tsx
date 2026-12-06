import type { Metadata } from "next";
import Link from "next/link";
import { Archive, Plus, RotateCcw } from "lucide-react";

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
import { buildCategoryUsage } from "@/lib/domain/account-detail";
import { todayInBrazil } from "@/lib/domain/dates";
import { formatCentsBRL } from "@/lib/domain/money";
import { CATEGORY_TYPES, type CategoryType } from "@/lib/domain/types";
import { formatPercent } from "@/lib/format";
import { listCategories } from "@/lib/repositories/categories";
import { listTransactionsForAnalytics } from "@/lib/repositories/transactions";
import { CATEGORY_TYPE_LABELS } from "@/lib/validation/category";

import { deleteCategoryAction, restoreCategoryAction } from "./actions";
import { ArchiveCategoryButton } from "./archive-dialog";
import { EditCategoryModalButton } from "./edit-modal";

export const metadata: Metadata = {
  title: "Categorias",
};

const GROUP_DESCRIPTIONS: Record<CategoryType, string> = {
  income: "Usadas em receitas como salário, freelance e investimentos.",
  expense: "Usadas em despesas como alimentação, moradia e transporte.",
};

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const [activeCategories, archivedCategories, transactions] =
    await Promise.all([
      listCategories(user.id),
      listCategories(user.id, { archived: "archived" }),
      listTransactionsForAnalytics(user.id),
    ]);
  const today = todayInBrazil();
  const usage = buildCategoryUsage(transactions, today);
  const typeTotals = new Map<CategoryType, number>();

  for (const category of activeCategories) {
    const total = usage.get(category.id)?.totalCents ?? 0;
    typeTotals.set(category.type, (typeTotals.get(category.type) ?? 0) + total);
  }

  const transactionCounts = new Map<string, number>();

  for (const transaction of transactions) {
    if (!transaction.categoryId) {
      continue;
    }

    transactionCounts.set(
      transaction.categoryId,
      (transactionCounts.get(transaction.categoryId) ?? 0) + 1,
    );
  }

  const hasCategories =
    activeCategories.length > 0 || archivedCategories.length > 0;

  function usageFor(categoryId: string) {
    return usage.get(categoryId) ?? { count: 0, totalCents: 0 };
  }

  function transactionCountFor(categoryId: string) {
    return transactionCounts.get(categoryId) ?? 0;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Categorias"
        description="Organize receitas e despesas. Arquivar tira a categoria das listas sem apagar o histórico; mesclar consolida lançamentos duplicados."
        action={
          <Button render={<Link href="/categories/new" />}>
            <Plus />
            Nova categoria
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

      {!hasCategories ? (
        <EmptyState
          title="Nenhuma categoria cadastrada"
          description="Crie categorias para classificar receitas e despesas."
          action={
            <Button render={<Link href="/categories/new" />}>
              <Plus />
              Criar categoria
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            {CATEGORY_TYPES.map((type) => {
              const group = activeCategories.filter(
                (category) => category.type === type,
              );
              const typeTotal = typeTotals.get(type) ?? 0;

              return (
                <Card key={type}>
                  <CardHeader>
                    <CardTitle>{CATEGORY_TYPE_LABELS[type]}</CardTitle>
                    <CardDescription>
                      {GROUP_DESCRIPTIONS[type]}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {group.length === 0 ? (
                      <p className="text-muted-foreground py-4 text-sm">
                        Nenhuma categoria ativa deste tipo.
                      </p>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Categoria</TableHead>
                            <TableHead className="text-right">Uso</TableHead>
                            <TableHead className="text-right">Total</TableHead>
                            <TableHead className="text-right">
                              Participação
                            </TableHead>
                            <TableHead className="w-24" />
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {group.map((category) => {
                            const categoryUsage = usageFor(category.id);
                            const share =
                              typeTotal > 0
                                ? categoryUsage.totalCents / typeTotal
                                : null;

                            return (
                              <TableRow key={category.id}>
                                <TableCell>
                                  <span className="flex items-center gap-2">
                                    <span
                                      className="ring-foreground/10 size-3 shrink-0 rounded-full ring-1"
                                      style={{
                                        backgroundColor: category.color,
                                      }}
                                    />
                                    <span className="font-medium">
                                      {category.name}
                                    </span>
                                  </span>
                                </TableCell>
                                <TableCell className="text-right tabular-nums">
                                  {transactionCountFor(category.id)}
                                </TableCell>
                                <TableCell className="text-right tabular-nums">
                                  {categoryUsage.totalCents > 0
                                    ? formatCentsBRL(categoryUsage.totalCents)
                                    : "—"}
                                </TableCell>
                                <TableCell className="text-right tabular-nums">
                                  {share === null ? "—" : formatPercent(share)}
                                </TableCell>
                                <TableCell>
                                  <div className="flex items-center justify-end gap-1">
                                    <EditCategoryModalButton
                                      defaultValues={{
                                        id: category.id,
                                        name: category.name,
                                        type: category.type,
                                        color: category.color,
                                        isDefault: category.isDefault,
                                      }}
                                      lockType={
                                        transactionCountFor(category.id) > 0
                                      }
                                    />
                                    <ArchiveCategoryButton
                                      category={{
                                        id: category.id,
                                        name: category.name,
                                        type: category.type,
                                      }}
                                      targetOptions={activeCategories
                                        .filter(
                                          (target) =>
                                            target.id !== category.id &&
                                            target.type === category.type,
                                        )
                                        .map((target) => ({
                                          id: target.id,
                                          name: target.name,
                                        }))}
                                      usage={categoryUsage}
                                      transactionCount={transactionCountFor(
                                        category.id,
                                      )}
                                    />
                                    {transactionCountFor(category.id) === 0 ? (
                                      <ConfirmDeleteForm
                                        action={deleteCategoryAction}
                                        id={category.id}
                                        label={`Excluir ${category.name}`}
                                        confirmation={`Excluir definitivamente a categoria "${category.name}"? Ela não tem lançamentos.`}
                                      />
                                    ) : null}
                                  </div>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {archivedCategories.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Archive className="text-muted-foreground size-4" />
                  Categorias arquivadas
                </CardTitle>
                <CardDescription>
                  Fora das listas e seletores, com os lançamentos preservados.
                  Reative para voltar a usar.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Categoria</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead className="text-right">Uso</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="w-24" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {archivedCategories.map((category) => {
                      const categoryUsage = usageFor(category.id);

                      return (
                        <TableRow key={category.id}>
                          <TableCell>
                            <span className="flex items-center gap-2">
                              <span
                                className="ring-foreground/10 size-3 shrink-0 rounded-full ring-1"
                                style={{ backgroundColor: category.color }}
                              />
                              <span className="font-medium">
                                {category.name}
                              </span>
                            </span>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {CATEGORY_TYPE_LABELS[category.type]}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {transactionCountFor(category.id)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {categoryUsage.totalCents > 0
                              ? formatCentsBRL(categoryUsage.totalCents)
                              : "—"}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center justify-end gap-1">
                              <form action={restoreCategoryAction}>
                                <input
                                  type="hidden"
                                  name="id"
                                  value={category.id}
                                />
                                <Button
                                  type="submit"
                                  variant="ghost"
                                  size="sm"
                                  aria-label={`Reativar ${category.name}`}
                                >
                                  <RotateCcw className="size-4" />
                                  <span className="sr-only">Reativar</span>
                                </Button>
                              </form>
                              {transactionCountFor(category.id) === 0 ? (
                                <ConfirmDeleteForm
                                  action={deleteCategoryAction}
                                  id={category.id}
                                  label={`Excluir ${category.name}`}
                                  confirmation={`Excluir definitivamente a categoria arquivada "${category.name}"? Ela não tem lançamentos.`}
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
