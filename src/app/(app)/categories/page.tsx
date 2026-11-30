import type { Metadata } from "next";
import Link from "next/link";
import { Pencil, Plus } from "lucide-react";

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
import { CATEGORY_TYPES, type CategoryType } from "@/lib/domain/types";
import { listCategories } from "@/lib/repositories/categories";
import { listAllTransactions } from "@/lib/repositories/transactions";
import { CATEGORY_TYPE_LABELS } from "@/lib/validation/category";

import { deleteCategoryAction } from "./actions";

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
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const [categories, transactions] = await Promise.all([
    listCategories(user.id),
    listAllTransactions(user.id),
  ]);
  const usedCategoryIds = new Set(
    transactions
      .map((transaction) => transaction.categoryId)
      .filter((id): id is string => Boolean(id)),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Categorias"
        description="Organize receitas e despesas. Transferências não usam categoria."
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

      {categories.length === 0 ? (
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
        <div className="grid gap-6 lg:grid-cols-2">
          {CATEGORY_TYPES.map((type) => {
            const group = categories.filter(
              (category) => category.type === type,
            );

            return (
              <Card key={type}>
                <CardHeader>
                  <CardTitle>{CATEGORY_TYPE_LABELS[type]}</CardTitle>
                  <CardDescription>{GROUP_DESCRIPTIONS[type]}</CardDescription>
                </CardHeader>
                <CardContent>
                  {group.length === 0 ? (
                    <p className="text-muted-foreground py-4 text-sm">
                      Nenhuma categoria deste tipo.
                    </p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Categoria</TableHead>
                          <TableHead>Situação</TableHead>
                          <TableHead className="w-24" />
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {group.map((category) => (
                          <TableRow key={category.id}>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <span
                                  className="size-3 shrink-0 rounded-full"
                                  style={{ backgroundColor: category.color }}
                                />
                                <span className="font-medium">
                                  {category.name}
                                </span>
                                {category.isDefault ? (
                                  <Badge variant="outline">Padrão</Badge>
                                ) : null}
                              </div>
                            </TableCell>
                            <TableCell>
                              {usedCategoryIds.has(category.id) ? (
                                <Badge variant="secondary">Em uso</Badge>
                              ) : (
                                <span className="text-muted-foreground text-sm">
                                  Sem lançamentos
                                </span>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  render={
                                    <Link
                                      href={`/categories/${category.id}/edit`}
                                    />
                                  }
                                >
                                  <Pencil className="size-4" />
                                  <span className="sr-only">Editar</span>
                                </Button>
                                <ConfirmDeleteForm
                                  action={deleteCategoryAction}
                                  id={category.id}
                                  label={`Excluir ${category.name}`}
                                  confirmation={`Excluir a categoria "${category.name}"? Categorias com lançamentos não podem ser excluídas.`}
                                />
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
