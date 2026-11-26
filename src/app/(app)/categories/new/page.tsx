import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { CategoryForm } from "../category-form";
import { createCategoryAction } from "../actions";

export const metadata: Metadata = {
  title: "Nova categoria",
};

export default function NewCategoryPage() {
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader
        title="Nova categoria"
        description="Defina se a categoria é de receita ou de despesa."
      />

      <Card>
        <CardHeader>
          <CardTitle>Dados da categoria</CardTitle>
          <CardDescription>
            O tipo não poderá ser alterado depois que a categoria tiver
            lançamentos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CategoryForm
            action={createCategoryAction}
            submitLabel="Criar categoria"
          />
        </CardContent>
      </Card>
    </div>
  );
}
