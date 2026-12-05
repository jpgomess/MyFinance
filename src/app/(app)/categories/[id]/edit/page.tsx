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
import {
  categoryHasTransactions,
  getCategory,
} from "@/lib/repositories/categories";
import { categoryIdSchema } from "@/lib/validation/category";

import { CategoryForm } from "../../category-form";
import { updateCategoryAction } from "../../actions";

export const metadata: Metadata = {
  title: "Editar categoria",
};

export default async function EditCategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const parsedId = categoryIdSchema.safeParse(id);

  if (!parsedId.success) {
    notFound();
  }

  const user = await requireUser();
  const [category, hasTransactions] = await Promise.all([
    getCategory(user.id, id),
    categoryHasTransactions(user.id, id),
  ]);

  if (!category) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader
        title="Editar categoria"
        description="Ajuste o nome e a cor usados nos lançamentos."
      />

      <Card>
        <CardHeader>
          <CardTitle>{category.name}</CardTitle>
          <CardDescription>Atualize os dados da categoria.</CardDescription>
        </CardHeader>
        <CardContent>
          <CategoryForm
            action={updateCategoryAction}
            submitLabel="Salvar alterações"
            lockType={hasTransactions}
            defaultValues={{
              id: category.id,
              name: category.name,
              type: category.type,
              color: category.color,
              isDefault: category.isDefault,
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
